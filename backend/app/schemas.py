from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from .models import VersionStatus


class ProcessCreate(BaseModel):
    code: str = Field(min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=200)
    domain: str
    owner: str
    description: str = ""


class SnapshotUpdate(BaseModel):
    snapshot: dict[str, Any]
    change_summary: str = ""


class ProcessSummary(BaseModel):
    id: int
    code: str
    name: str
    domain: str
    owner: str
    description: str
    latest_version: int
    latest_status: VersionStatus
    field_count: int
    rule_count: int


class VersionView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: int
    status: VersionStatus
    change_summary: str
    snapshot: dict[str, Any]
    created_by: str
    submitted_by: str | None
    approved_by: str | None
    created_at: Any
    submitted_at: Any
    approved_at: Any


class ProcessDetail(BaseModel):
    id: int
    code: str
    name: str
    domain: str
    owner: str
    description: str
    versions: list[VersionView]
