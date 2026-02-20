# 自动发卡销售系统（React + Express + MySQL）vibe coding

## 1. 数据库
执行 `/Users/zhemu/Desktop/Project/shop2/database/schema.sql` 初始化表结构。

如你是已有库升级，请执行：
```bash
mysql -u shop -p -D 你的数据库名 < /Users/zhemu/Desktop/Project/shop2/database/migration.add-product-sort.sql
```

## 2. 后端启动
先更改backend 目录下的.env文件配置
```bash
cd /Users/zhemu/Desktop/Project/shop2/backend
npm run dev
```

### 关键接口
- `GET /api/catalog`：分类 + 商品 + 实时库存
- `POST /api/orders`：创建订单（限流）
- `GET /api/orders/:outTradeNo/status`：订单状态/卡密
- `GET /api/orders/query?outTradeNo=xxx&contact=xxx`：按联系方式或订单号查单
- `POST /api/payments/notify`：支付异步回调（验签 + 事务发卡）
- `GET|POST /api/payments/return`：支付回跳通知（验签 + 事务发卡 + 重定向结果页）

### 卡密加密
- 字段：`cards.card_ciphertext`
- 算法：AES-256-CBC（Node `crypto`）
- 示例：
```bash
cd /Users/hello/Desktop/Project/shop2/backend
node src/scripts/encrypt-card.js "TEST-CARD-001"
```
将输出密文写入 `cards.card_ciphertext`。

## 3. 前端启动
```bash
cd /Users/zhemu/Desktop/Project/shop2/frontend
npm run dev
```

配置后端地址（可选）：
```bash
# /Users/zhemu/Desktop/Project/shop2/frontend/.env
VITE_API_BASE_URL=http://localhost:3000/api
```

## 4. 支付回调发卡流程
1. 网关回调 `notify`。
2. 严格验签（ASCII 排序 + `&key=` + MD5）。
3. 事务开启 `START TRANSACTION`。
4. `SELECT ... FOR UPDATE` 锁定订单和待售卡密。
5. 卡密足够：批量更新 `cards` 已售 + 更新 `orders` 已完成 + 扣减 `products.stock`。
6. 任一步失败回滚，避免超卖/重复发卡。

## 5. 导入测试数据
```bash
# 先确保你已经执行建表 SQL
mysql -u shop -p -D 你的数据库名 < /Users/zhemu/Desktop/Project/shop2/database/seed.test-data.sql
```

> 测试数据密文使用固定密钥生成，请在后端 `.env` 中设置：
```bash
CARD_AES_SECRET=test_card_secret_2026
```
