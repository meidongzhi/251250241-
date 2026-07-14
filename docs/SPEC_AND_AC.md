# 核心流程 Spec 与验收条件 (AC)

## 1. 用户认证流程

### Spec
用户通过邮箱和密码注册/登录，系统颁发 JWT token 用于后续请求认证。

### AC
| # | 条件 | 验证方式 | 状态 |
|---|------|----------|:--:|
| AC-A1 | 注册需提供用户名(2-20字符)、邮箱、密码(8-50字符,含大小写+数字) | 后端 Zod 验证 + 测试 | ✅ |
| AC-A2 | 重复邮箱/用户名返回 409 Conflict | `auth.service.test.ts` | ✅ |
| AC-A3 | 登录成功返回 JWT token（含 userId + role） | `api.test.ts` Auth API | ✅ |
| AC-A4 | 无 token 访问受保护接口返回 401 | `api.test.ts:46` | ✅ |
| AC-A5 | Token 过期或伪造返回 401 | `api.test.ts:50` | ✅ |
| AC-A6 | 管理员降级后旧 token 不保留 admin 权限 | `auth.ts` requireAdmin 实时查 DB | ✅ |
| AC-A7 | 15分钟内超过30次登录请求返回 429 | express-rate-limit 中间件 | ✅ |

---

## 2. 商品管理流程

### Spec
用户可发布、浏览、搜索、编辑和下架商品。商品包含标题、描述、价格、分类、成色等信息。

### AC
| # | 条件 | 验证方式 | 状态 |
|---|------|----------|:--:|
| AC-P1 | 发布商品需验证标题(2-100字)、描述(10-2000字)、价格(>0) | `product.service.ts` Zod schema | ✅ |
| AC-P2 | 商品列表支持关键词搜索 | `product.service.test.ts:75` | ✅ |
| AC-P3 | 商品列表支持分类筛选 | `product.service.test.ts:64` | ✅ |
| AC-P4 | 商品列表支持价格范围筛选 | queryProductsSchema minPrice/maxPrice | ✅ |
| AC-P5 | 商品列表支持分页（page/size） | `product.service.ts` 分页逻辑 | ✅ |
| AC-P6 | 只能修改自己的商品，他人修改返回 403 | `product.service.test.ts:92` | ✅ |
| AC-P7 | 已售出商品不可修改 | `product.service.ts:144` | ✅ |
| AC-P8 | 下架前检查无进行中的订单 | `product.service.ts` deleteProduct | ✅ |
| AC-P9 | 图片字段存储为 JSON 字符串，API 返回解析后的数组 | `product.service.ts` parseImages() | ✅ |

---

## 3. 交易流程（核心状态机）

### Spec
```
买方下单 → PENDING → 卖方确认 → CONFIRMED → 卖方发货 → SHIPPED
→ 买方收货 → RECEIVED → 买方评价 → COMPLETED
任意非终态可取消 → CANCELLED（恢复商品为在售）
```

### AC
| # | 条件 | 验证方式 | 状态 |
|---|------|----------|:--:|
| AC-O1 | 下单时商品必须为 ACTIVE 状态 | `order.service.ts:36` | ✅ |
| AC-O2 | 不能购买自己的商品 (400 SELF_PURCHASE) | `order.service.test.ts:37` | ✅ |
| AC-O3 | 已售/下架商品不可下单 (409 PRODUCT_UNAVAILABLE) | `order.service.test.ts:42` | ✅ |
| AC-O4 | 同一买家同一商品不可重复下单 | `order.service.ts:44-53` + unique约束 | ✅ |
| AC-O5 | 下单后商品立即标记为 SOLD（事务内原子操作） | `order.service.ts:72-75` | ✅ |
| AC-O6 | 状态流转必须按序：PENDING→CONFIRMED→SHIPPED→RECEIVED→COMPLETED | `order.service.ts:7-14` | ✅ |
| AC-O7 | 跳过中间状态的非法跃迁被拒绝 (400 INVALID_TRANSITION) | `order.service.test.ts:113` | ✅ |
| AC-O8 | 只有卖家可以 CONFIRM/SHIP，只有买家可以 RECEIVE | `order.service.ts:104-118` | ✅ |
| AC-O9 | 任意非终态可由买家或卖家取消 | `order.service.ts:115-118` | ✅ |
| AC-O10 | 取消后商品恢复为 ACTIVE | `order.service.ts:119-123` | ✅ |
| AC-O11 | 并发下单同一商品仅一人成功 | `concurrency/order.test.ts:34` | ✅ |
| AC-O12 | 并发状态更新安全（原子条件更新防 TOCTOU） | `order.service.ts` updateMany + 事务 | ✅ |

---

## 4. 评价流程

### Spec
买家在 RECEIVED 或 COMPLETED 状态后可评价，评价后订单自动完成。

### AC
| # | 条件 | 验证方式 | 状态 |
|---|------|----------|:--:|
| AC-R1 | 只有买家可以评价 (403) | `review.service.ts:24` | ✅ |
| AC-R2 | 只能评价 RECEIVED/COMPLETED 的订单 | `review.service.ts:27` | ✅ |
| AC-R3 | 同一订单不可重复评价 (409) | `review.service.ts:32-37` + unique约束 | ✅ |
| AC-R4 | 评分范围 1-5 | `review.service.ts` Zod schema | ✅ |
| AC-R5 | 评价后订单状态自动更新为 COMPLETED | `review.service.ts:55-58` | ✅ |
| AC-R6 | 并发评价同一订单仅一条入库 | `concurrency/order.test.ts:95` | ✅ |

---

## 5. 后台管理流程

### Spec
管理员可查看数据统计、管理用户角色、管理商品状态。

### AC
| # | 条件 | 验证方式 | 状态 |
|---|------|----------|:--:|
| AC-AD1 | 非管理员访问管理接口返回 403 | `api.test.ts:156` | ✅ |
| AC-AD2 | 管理角色校验实时查询数据库 | `auth.ts` requireAdmin | ✅ |
| AC-AD3 | 仪表盘返回用户/商品/订单/状态分布统计 | `admin.service.ts` | ✅ |
| AC-AD4 | 可修改用户角色 (USER↔ADMIN) | `api.test.ts:149` | ✅ |

---

## 6. 并发约束

| # | 约束 | 机制 | 测试 |
|---|------|------|:--:|
| CC-1 | 同一商品不可被多人同时购买 | Prisma $transaction + SOLD 标记 | `concurrency/order.test.ts:46` |
| CC-2 | 订单状态不可被并发修改跳过状态 | 原子条件更新 (updateMany where status) | `concurrency/order.test.ts:68` |
| CC-3 | 同一订单不可被重复评价 | Review.orderId unique + 事务检查 | `concurrency/order.test.ts:95` |
| CC-4 | SQLite 并发事务冲突优雅处理 | maxWait:5000, timeout:10000 | 事务配置 |
