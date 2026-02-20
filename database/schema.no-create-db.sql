-- 使用前先手动选择已有数据库（例如在客户端先执行: USE your_db;）

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  category_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  tag VARCHAR(50) DEFAULT NULL COMMENT '商品标签，如热卖/新品',
  image_url VARCHAR(512) DEFAULT NULL COMMENT '商品展示图 URL',
  description TEXT,
  sort INT NOT NULL DEFAULT 0 COMMENT '排序权重，越大越靠前',
  price DECIMAL(10,2) NOT NULL,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  status TINYINT NOT NULL DEFAULT 1 COMMENT '0-下架,1-上架',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
  INDEX idx_products_category_id (category_id),
  INDEX idx_products_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  out_trade_no VARCHAR(64) PRIMARY KEY,
  third_party_trade_no VARCHAR(64) DEFAULT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  buy_quantity INT UNSIGNED NOT NULL,
  contact VARCHAR(120) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status TINYINT NOT NULL DEFAULT 0 COMMENT '0-待支付,1-已完成,2-已关闭',
  pay_method VARCHAR(32) NOT NULL,
  paid_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_product FOREIGN KEY (product_id) REFERENCES products(id),
  INDEX idx_orders_contact (contact),
  INDEX idx_orders_status (status),
  INDEX idx_orders_created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cards (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  product_id BIGINT UNSIGNED NOT NULL,
  card_ciphertext TEXT NOT NULL COMMENT 'AES-256 加密后的卡密',
  status TINYINT NOT NULL DEFAULT 0 COMMENT '0-未售,1-已售',
  out_trade_no VARCHAR(64) DEFAULT NULL,
  sold_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cards_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT fk_cards_order FOREIGN KEY (out_trade_no) REFERENCES orders(out_trade_no),
  INDEX idx_cards_product_status (product_id, status),
  INDEX idx_cards_out_trade_no (out_trade_no)
) ENGINE=InnoDB;
