# 🏫 Campus Trade - 校园二手交易与闲置物品流转平台

一个面向大学校园的二手商品交易平台，串联商品管理、用户行为与后台治理全流程。不接入真实支付和物流系统。

## ✨ 功能特性

### 核心流程
- **商品管理**: 发布、编辑、下架、搜索、分类筛选、价格排序
- **交易流程**: 下单 → 卖家确认 → 发货 → 收货 → 评价（完整状态机）
- **用户系统**: JWT 认证、个人主页、信用评价
- **后台治理**: 管理仪表盘、用户管理、商品审核
- **WorkBuddy AI 助手**: 智能搜索、价格建议、商品推荐

### 技术亮点
- 乐观锁防重复下单（Prisma Transaction）
- 订单状态机 + 严格状态流转校验
- 并发安全：事务内原子操作
- OpenAPI 3.0 契约先行
- 66 个测试用例覆盖 Service/API/Concurrency/Frontend

## 🛠 技术栈

| 层次 | 技术 |
|------|------|
| 前端 | React 19 + TypeScript + Vite + TailwindCSS 3 + React Router 7 |
| 后端 | Express 5 + TypeScript + Prisma ORM + Zod 验证 |
| 数据库 | SQLite（开发）/ PostgreSQL（生产） |
| Agent | Node.js + OpenAI SDK（可选，支持规则回退） |
| 测试 | Vitest + Supertest + Testing Library |
| 部署 | Docker Compose + Nginx |

## 🚀 快速开始

### 前置要求
- Node.js >= 18
- npm >= 9

### 本地开发

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env

# 3. 初始化数据库
npm run db:migrate

# 4. 填充演示数据
npm run db:seed

# 5. 启动开发服务器（后端 + 前端）
npm run dev
```

访问:
- 前端: http://localhost:5173
- 后端 API: http://localhost:3000/api
- Agent: http://localhost:3001

### 测试账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@campus.com | Password123 |
| 用户1 | alice@campus.com | Password123 |
| 用户2 | bob@campus.com | Password123 |
| 用户3 | carol@campus.com | Password123 |
| 用户4 | dave@campus.com | Password123 |

### Docker 一键部署

```bash
docker compose up -d
```

访问 http://localhost 即可使用。

### 运行测试

```bash
# 全部检查（类型 + 测试）
npm run check

# 仅后端测试
npm run test:backend

# 仅前端测试
npm run test:frontend
```

## 📁 项目结构

```
campus-trade/
├── frontend/                  # React 前端 (Vite + TailwindCSS)
│   └── src/
│       ├── components/        # 通用组件 (ProductCard, ChatBox, etc.)
│       ├── pages/             # 页面 (Home, ProductDetail, Orders, Admin)
│       ├── hooks/             # 自定义 Hooks (useAuth, useProducts)
│       ├── services/          # API 封装 (Axios)
│       └── types/             # TypeScript 类型
├── backend/                   # Express 后端 API
│   ├── prisma/
│   │   ├── schema.prisma      # 数据模型
│   │   └── seed.ts            # 种子数据
│   └── src/
│       ├── routes/            # API 路由
│       ├── services/          # 业务逻辑
│       ├── middleware/        # 中间件 (auth, validation, error)
│       └── __tests__/         # 测试
├── agent/                     # WorkBuddy AI Agent
│   └── src/
│       ├── agent.ts           # Agent 核心（AI + 规则回退）
│       ├── tools.ts           # 工具集
│       ├── server.ts          # HTTP API 服务
│       └── index.ts           # CLI 入口
├── contracts/
│   └── openapi.yaml           # OpenAPI 3.0 契约
├── docker/                    # Docker 构建文件
├── docker-compose.yml         # Docker 编排
└── .env.example               # 环境变量模板
```

## 📊 数据模型

### User
- id, username, email, passwordHash, avatar, role (USER/ADMIN), createdAt

### Product
- id, title, description, price, originalPrice, category, condition, images, status (ACTIVE/SOLD/HIDDEN), sellerId, createdAt, updatedAt

### Order
- id, buyerId, sellerId, productId, status (PENDING→CONFIRMED→SHIPPED→RECEIVED→COMPLETED/CANCELLED), amount, createdAt, updatedAt

### Review
- id, orderId, reviewerId, targetId, productId, rating (1-5), content, createdAt

## 🔄 交易状态机

```
PENDING ──→ CONFIRMED ──→ SHIPPED ──→ RECEIVED ──→ COMPLETED
   │            │            │            │
   └────────────┴────────────┴────────────┘
                     ↓
                 CANCELLED
```

## 🔒 并发约束

- **防重复下单**: 使用 Prisma `$transaction` 确保原子性，下单时检查商品状态并立即标记为 SOLD
- **状态流转校验**: 严格的状态机检查，拒绝非法跃迁
- **权限控制**: 卖家/买家各自只能操作自己权限范围内的状态变更
- **唯一约束**: 订单 `(buyerId, productId)` 唯一，评价 `orderId` 唯一

## 🤖 WorkBuddy Agent

支持两种模式:
- **AI 模式**: 配置 `OPENAI_API_KEY` 后使用 GPT 模型的 function calling
- **规则回退**: 不配置 API Key 时使用内置规则引擎

```bash
# CLI 模式
npx tsx agent/src/index.ts chat "搜索笔记本电脑"

# HTTP API 模式
curl -X POST http://localhost:3001/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"推荐商品"}'
```

## 📝 额外实现功能

1. **WorkBuddy AI Agent** - 智能助手，支持商品搜索、价格建议、流程指导
2. **完整测试覆盖** - 66 个测试用例，含并发一致性测试
3. **种子数据** - 预置 5 个用户、12 个商品、4 个不同状态的订单
4. **响应式设计** - TailwindCSS 适配移动端
5. **健康检查** - 所有服务包含 `/health` 端点
