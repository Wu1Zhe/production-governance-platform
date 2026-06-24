import unittest

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.database import Base
from app.main import approve, new_version, require_admin, require_write, submit_review
from app.models import Process, ProcessVersion, Role, VersionStatus


class VersionWorkflowTest(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        process = Process(
            code="TEST-001",
            name="测试流程",
            domain="测试",
            owner="负责人",
            description="",
            created_by="工程师",
        )
        self.db.add(process)
        self.db.flush()
        self.process_id = process.id
        self.db.add(
            ProcessVersion(
                process_id=process.id,
                number=1,
                status=VersionStatus.published,
                snapshot={"fields": [], "pages": [], "rules": [], "flow": {"nodes": [], "edges": []}},
                created_by="工程师",
                approved_by="管理员",
            )
        )
        self.db.commit()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def test_full_version_workflow(self):
        new_version(self.process_id, (Role.engineer, "工程师"), self.db)
        versions = list(
            self.db.scalars(
                select(ProcessVersion)
                .where(ProcessVersion.process_id == self.process_id)
                .order_by(ProcessVersion.number)
            )
        )
        self.assertEqual([v.status for v in versions], [VersionStatus.published, VersionStatus.draft])

        submit_review(self.process_id, (Role.engineer, "工程师"), self.db)
        self.assertEqual(versions[1].status, VersionStatus.review)

        approve(self.process_id, (Role.admin, "管理员"), self.db)
        self.db.refresh(versions[0])
        self.db.refresh(versions[1])
        self.assertEqual(versions[0].status, VersionStatus.disabled)
        self.assertEqual(versions[1].status, VersionStatus.published)

    def test_role_guards(self):
        with self.assertRaises(HTTPException) as guest_error:
            require_write((Role.guest, "游客"))
        self.assertEqual(guest_error.exception.status_code, 403)

        with self.assertRaises(HTTPException) as engineer_error:
            require_admin((Role.engineer, "工程师"))
        self.assertEqual(engineer_error.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()
