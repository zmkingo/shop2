-- 为已有数据库补充商品排序权重字段
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS sort INT NOT NULL DEFAULT 0 COMMENT '排序权重，越大越靠前' AFTER description;
