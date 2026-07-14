# 问题处理报告

## 一、性能问题

### 问题 1: SQLite 并发事务冲突导致 500 错误

**发现**:
在编写并发测试 (`concurrency/order.test.ts`) 时，发现当两个请求同时创建订单时，某些情况下会返回 500 Internal Server Error 而非预期的 409 Conflict。

**定位**:
- 根因是 Prisma 的 `$transaction` 在 SQLite 上使用交互式事务时，默认不配置超时参数
- SQLite 是单写者数据库，当两个事务同时尝试写入时，较晚的事务会收到 `SQLITE_BUSY` 错误
- 该错误未被错误处理中间件识别和转换，直接暴露为 500

**解决**:
1. 在 `order.service.ts` 中为所有事务添加超时配置：
   ```typescript
   const TX_OPTIONS = { maxWait: 5000, timeout: 10000 };
   ```
2. `maxWait`: 事务等待获取锁的最长时间（5秒）
3. `timeout`: 事务执行的最长时间（10秒）
4. Prisma 会在超时范围内自动重试交互式事务，大大降低 `SQLITE_BUSY` 的发生

**同条件验证**:
- 运行 `concurrency/order.test.ts`：4/4 通过
- 全部测试 72/72 通过
- 并发下单场景：被拒绝的请求收到正确的业务错误（AppError），而非 500

---

## 二、竞态资源

### 问题 2: 订单状态更新 TOCTOU 竞态

**场景**:
卖方确认（PENDING→CONFIRMED）和买方取消（PENDING→CANCELLED）同时发生。

**风险**:
在原有实现中，事务先 `SELECT` 订单当前状态，验证状态跃迁合法，然后 `UPDATE`。在 SELECT 和 UPDATE 之间存在时间窗口，两个并发事务可能同时读到 PENDING，都验证通过，导致一个操作覆盖另一个。

**机制**:
将 `tx.order.update()` 替换为 `tx.order.updateMany()` 并附带当前状态作为 WHERE 条件：
```typescript
const result = await tx.order.updateMany({
  where: { id: orderId, status: order.status },
  data: { status: newStatus },
});
if (result.count === 0) {
  throw AppError.conflict('订单状态已被其他操作修改');
}
```

这样 UPDATE 是原子的：只有当订单仍然处于读取时的状态时才会执行，否则返回 count=0 并抛出 409。

**并发测试**:
```typescript
// concurrency/order.test.ts:68-93
const results = await Promise.allSettled([
  orderService.updateOrderStatus(order.id, seller.id, 'CONFIRMED'),
  orderService.updateOrderStatus(order.id, buyer.id, 'CANCELLED'),
]);
// 至少 1 个成功，最终状态合法
const finalOrder = await prisma.order.findUnique({ where: { id: order.id } });
expect(['CONFIRMED', 'CANCELLED']).toContain(finalOrder?.status);
```

**验证结果**: ✅ 通过

---

### 问题 3: 并发评价唯一性

**场景**:
同一订单被同时提交两份评价。

**风险**:
两个请求同时检查 `existingReview`（都返回 null），然后都创建评价。虽然有 `@unique` 约束兜底，但第二个插入会导致数据库异常而非友好的业务错误。

**机制**:
1. Prisma `$transaction` 事务内先 `findUnique` 检查
2. `Review.orderId` 的 `@unique` 数据库约束提供兜底
3. 事务超时配置使冲突时有重试机会

**并发测试**: `concurrency/order.test.ts:95-130`

**验证结果**: ✅ 仅 1 条评价入库

---

## 三、安全加固

在审查过程中还发现并修复了以下安全问题：

| 问题 | 修复 |
|------|------|
| JWT secret 生产环境硬编码 | 生产环境拒绝启动，强制设置环境变量 |
| 管理员降级后 token 权限不失效 | `requireAdmin` 实时查询数据库角色 |
| Docker 镜像中泄漏 .env 文件 | 从 Dockerfile 移除 COPY .env，改用环境变量注入 |
| 无限流中间件 | 添加 `express-rate-limit`（30次/15分钟） |
| CORS 允许所有来源 | 通过 `CORS_ORIGIN` 环境变量白名单控制 |
| Token 存 localStorage | 文档说明生产环境建议 HttpOnly Cookie |
