================================================================================
  Campus Trade - 校园二手交易与闲置物品流转平台
  提交说明
================================================================================

1. 仓库地址
   GitHub: [请填写你的 GitHub 仓库地址]
   如为私有仓库，请确保已邀请 sunshinezxf@hotmail.com 为协作者

2. Web 服务公网访问地址
   [如有 Docker 部署的公网地址请填写，如无则填"无"]

3. 镜像启动方式
   前置条件: 安装 Docker + Docker Compose
   # 构建并启动
   docker compose up -d

   # 访问
   前端: http://localhost
   后端: http://localhost:3000/api/health
   Agent: http://localhost:3001/health

   # 停止
   docker compose down

   如需构建 linux/amd64 镜像:
   docker build -f docker/Dockerfile.backend --platform linux/amd64 -t campus-trade-backend .
   docker build -f docker/Dockerfile.frontend --platform linux/amd64 -t campus-trade-frontend .
   docker build -f docker/Dockerfile.agent --platform linux/amd64 -t campus-trade-agent .

4. 测试账号
   管理员: admin@campus.com / Password123
   用户1:  alice@campus.com / Password123
   用户2:  bob@campus.com / Password123
   用户3:  carol@campus.com / Password123
   用户4:  dave@campus.com / Password123

5. 课程改进建议（可选）
   - 增加"真实支付模拟"环节，可使用 mock 支付回调体验完整交易闭环
   - 引入 WebSocket 实现订单状态实时推送，减少轮询
   - 增加图片上传功能（对接 OSS/本地存储）
   - 引入 ElasticSearch 提升商品搜索体验
   - 课程可增加"安全审计"环节，让学生互审代码中的安全漏洞

6. 课程印象最深内容
   - Prisma 事务在 SQLite 上的并发行为与 PostgreSQL 的差异
   - 状态机 + 原子条件更新的组合模式（防 TOCTOU）
   - Express 5 异步错误处理的变化（不再需要 express-async-errors）
   - 前后端分离项目中的 OpenAPI 契约先行设计方法

================================================================================
  项目文件清单
================================================================================

根目录:
  package.json          - monorepo 配置
  package-lock.json     - 依赖锁定文件
  docker-compose.yml    - Docker 编排
  .env.example          - 环境变量模板
  README.md             - 项目文档

contracts/
  openapi.yaml          - OpenAPI 3.0 API 契约

docs/
  SPEC_AND_AC.md        - 核心流程 Spec 与验收条件
  TEST_EVIDENCE.md      - 测试证据与 AC 对照
  ISSUE_REPORT.md       - 问题处理报告（性能+竞态）

frontend/               - React 19 前端 (33 源文件)
backend/                - Express 5 后端 (28 源文件)
agent/                  - WorkBuddy AI Agent (6 源文件)
docker/                 - Docker 构建文件
  Dockerfile.backend
  Dockerfile.frontend
  Dockerfile.agent
  nginx.conf
  entrypoint.sh

================================================================================
