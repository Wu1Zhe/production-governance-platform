# 生产签核业务记录平台

面向制造企业的生产签核业务资产记录与治理平台。它不执行真实签核，也不产生待办；它用于统一记录业务流程涉及的单据字段、页面截图、页面/字段规则、签核流程图，以及流程节点与连线规则，并通过版本评审保证资料可追溯。

## 技术栈

- 前端：React、TypeScript、Vite
- 后端：Python、FastAPI、SQLAlchemy
- 数据库：MySQL 8
- 部署：Docker Compose

## 快速启动

```bash
docker compose up --build
```

启动后访问：

- Web：http://localhost:8080
- API 文档：http://localhost:8000/docs

演示身份可在页面右上角切换：

- 管理员：新建、编辑、提交、审批发布
- 工程师：新建、编辑、提交评审
- 游客：只读查看

## 本地开发

前端：

```bash
cd frontend
pnpm install
pnpm dev
```

后端：

```bash
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt
.venv/Scripts/uvicorn app.main:app --reload
```

未配置 `DATABASE_URL` 时，后端自动使用 SQLite，便于本地验证。Docker 环境使用 MySQL。

## 核心约束

1. 业务流程档案是顶层容器。
2. 字段、页面截图、规则和流程图随版本一起生成完整快照。
3. 版本生命周期为：草稿 → 评审中 → 已发布；新版发布后旧版自动停用。
4. 只有管理员可审批发布，工程师只能提交评审。
5. 发布版本和停用版本只读。
6. 节点与连线规则只做结构化说明，不参与运行时计算。

详细设计见 [docs/PRODUCT_AND_ARCHITECTURE.md](docs/PRODUCT_AND_ARCHITECTURE.md)。
