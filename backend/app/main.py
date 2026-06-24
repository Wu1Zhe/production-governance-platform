import copy
import os
from datetime import datetime
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, SessionLocal, engine, get_db
from .models import AuditLog, Process, ProcessVersion, Role, VersionStatus
from .schemas import ProcessCreate, ProcessDetail, ProcessSummary, SnapshotUpdate
from .seed import DEMO_SNAPSHOT


app = FastAPI(title="生产签核业务记录平台 API", version="0.1.0")
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def actor(
    x_role: Annotated[str, Header()] = "admin",
    x_user: Annotated[str, Header()] = "演示管理员",
) -> tuple[Role, str]:
    try:
        return Role(x_role), x_user
    except ValueError as exc:
        raise HTTPException(400, "无效角色") from exc


def require_write(identity: tuple[Role, str] = Depends(actor)):
    if identity[0] == Role.guest:
        raise HTTPException(403, "游客仅可查看")
    return identity


def require_admin(identity: tuple[Role, str] = Depends(actor)):
    if identity[0] != Role.admin:
        raise HTTPException(403, "只有管理员可以审批发布")
    return identity


def audit(db: Session, process_id: int, version_id: int | None, action: str, actor_name: str, detail: str = ""):
    db.add(AuditLog(process_id=process_id, version_id=version_id, action=action, actor=actor_name, detail=detail))


def seed():
    with SessionLocal() as db:
        if db.scalar(select(func.count(Process.id))) > 0:
            return
        process = Process(
            code="PROC-2026-001",
            name="生产异常处置签核",
            domain="生产质量",
            owner="王敏",
            description="用于演示生产签核业务资产如何被结构化记录和治理。",
            created_by="系统",
        )
        db.add(process)
        db.flush()
        version = ProcessVersion(
            process_id=process.id,
            number=3,
            status=VersionStatus.published,
            change_summary="补充高风险签核路径和页面校验规则",
            snapshot=copy.deepcopy(DEMO_SNAPSHOT),
            created_by="陈工",
            submitted_by="陈工",
            approved_by="王敏",
            submitted_at=datetime.utcnow(),
            approved_at=datetime.utcnow(),
        )
        db.add(version)
        db.commit()


@app.on_event("startup")
def startup():
    Base.metadata.create_all(engine)
    seed()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/processes", response_model=list[ProcessSummary])
def list_processes(
    q: str = Query(default=""),
    domain: str = Query(default=""),
    db: Session = Depends(get_db),
):
    stmt = select(Process).options(selectinload(Process.versions)).order_by(Process.updated_at.desc())
    if q:
        stmt = stmt.where(Process.name.contains(q) | Process.code.contains(q))
    if domain:
        stmt = stmt.where(Process.domain == domain)
    items = []
    for process in db.scalars(stmt).unique():
        latest = process.versions[0]
        items.append(
            ProcessSummary(
                id=process.id,
                code=process.code,
                name=process.name,
                domain=process.domain,
                owner=process.owner,
                description=process.description,
                latest_version=latest.number,
                latest_status=latest.status,
                field_count=len(latest.snapshot.get("fields", [])),
                rule_count=len(latest.snapshot.get("rules", [])),
            )
        )
    return items


@app.get("/api/processes/{process_id}", response_model=ProcessDetail)
def get_process(process_id: int, db: Session = Depends(get_db)):
    process = db.scalar(
        select(Process).where(Process.id == process_id).options(selectinload(Process.versions))
    )
    if not process:
        raise HTTPException(404, "流程不存在")
    return ProcessDetail(
        id=process.id,
        code=process.code,
        name=process.name,
        domain=process.domain,
        owner=process.owner,
        description=process.description,
        versions=process.versions,
    )


@app.post("/api/processes", response_model=ProcessDetail)
def create_process(
    data: ProcessCreate,
    identity: tuple[Role, str] = Depends(require_write),
    db: Session = Depends(get_db),
):
    if db.scalar(select(Process).where(Process.code == data.code)):
        raise HTTPException(409, "流程编号已存在")
    process = Process(**data.model_dump(), created_by=identity[1])
    db.add(process)
    db.flush()
    version = ProcessVersion(
        process_id=process.id,
        number=1,
        status=VersionStatus.draft,
        snapshot={"tags": [], "fields": [], "pages": [], "rules": [], "flow": {"nodes": [], "edges": []}},
        created_by=identity[1],
    )
    db.add(version)
    audit(db, process.id, version.id, "CREATE", identity[1], "创建流程档案与 V1 草稿")
    db.commit()
    return get_process(process.id, db)


def editable_version(db: Session, process_id: int) -> ProcessVersion:
    version = db.scalar(
        select(ProcessVersion).where(
            ProcessVersion.process_id == process_id,
            ProcessVersion.status == VersionStatus.draft,
        )
    )
    if not version:
        raise HTTPException(409, "当前没有可编辑草稿")
    return version


@app.put("/api/processes/{process_id}/draft")
def update_draft(
    process_id: int,
    data: SnapshotUpdate,
    identity: tuple[Role, str] = Depends(require_write),
    db: Session = Depends(get_db),
):
    version = editable_version(db, process_id)
    version.snapshot = data.snapshot
    version.change_summary = data.change_summary
    audit(db, process_id, version.id, "UPDATE", identity[1], "更新版本快照")
    db.commit()
    return {"message": "草稿已保存", "version_id": version.id}


@app.post("/api/processes/{process_id}/new-version")
def new_version(
    process_id: int,
    identity: tuple[Role, str] = Depends(require_write),
    db: Session = Depends(get_db),
):
    active = db.scalar(
        select(ProcessVersion).where(
            ProcessVersion.process_id == process_id,
            ProcessVersion.status.in_([VersionStatus.draft, VersionStatus.review]),
        )
    )
    if active:
        raise HTTPException(409, "已有草稿或评审中版本")
    latest = db.scalar(
        select(ProcessVersion)
        .where(ProcessVersion.process_id == process_id)
        .order_by(ProcessVersion.number.desc())
    )
    if not latest:
        raise HTTPException(404, "流程不存在")
    version = ProcessVersion(
        process_id=process_id,
        number=latest.number + 1,
        status=VersionStatus.draft,
        snapshot=copy.deepcopy(latest.snapshot),
        created_by=identity[1],
    )
    db.add(version)
    db.flush()
    audit(db, process_id, version.id, "NEW_VERSION", identity[1], f"创建 V{version.number} 草稿")
    db.commit()
    return {"message": "新版本草稿已创建", "version_id": version.id}


@app.post("/api/processes/{process_id}/submit")
def submit_review(
    process_id: int,
    identity: tuple[Role, str] = Depends(require_write),
    db: Session = Depends(get_db),
):
    version = editable_version(db, process_id)
    version.status = VersionStatus.review
    version.submitted_by = identity[1]
    version.submitted_at = datetime.utcnow()
    audit(db, process_id, version.id, "SUBMIT", identity[1], "提交负责人评审")
    db.commit()
    return {"message": "已提交评审"}


@app.post("/api/processes/{process_id}/approve")
def approve(
    process_id: int,
    identity: tuple[Role, str] = Depends(require_admin),
    db: Session = Depends(get_db),
):
    version = db.scalar(
        select(ProcessVersion).where(
            ProcessVersion.process_id == process_id,
            ProcessVersion.status == VersionStatus.review,
        )
    )
    if not version:
        raise HTTPException(409, "没有待审批版本")
    previous = db.scalar(
        select(ProcessVersion).where(
            ProcessVersion.process_id == process_id,
            ProcessVersion.status == VersionStatus.published,
        )
    )
    if previous:
        previous.status = VersionStatus.disabled
    version.status = VersionStatus.published
    version.approved_by = identity[1]
    version.approved_at = datetime.utcnow()
    audit(db, process_id, version.id, "APPROVE", identity[1], f"批准发布 V{version.number}")
    db.commit()
    return {"message": "版本已发布，旧版本已停用"}


@app.post("/api/processes/{process_id}/reject")
def reject(
    process_id: int,
    identity: tuple[Role, str] = Depends(require_admin),
    db: Session = Depends(get_db),
):
    version = db.scalar(
        select(ProcessVersion).where(
            ProcessVersion.process_id == process_id,
            ProcessVersion.status == VersionStatus.review,
        )
    )
    if not version:
        raise HTTPException(409, "没有待审批版本")
    version.status = VersionStatus.draft
    audit(db, process_id, version.id, "REJECT", identity[1], "退回修改")
    db.commit()
    return {"message": "已退回草稿"}
