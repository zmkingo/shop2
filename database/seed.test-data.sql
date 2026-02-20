-- 测试数据（可重复执行）
-- 重要：本文件中的 cards.card_ciphertext 是用 CARD_AES_SECRET=test_card_secret_2026 生成的。
-- 若要在后端接口里正确解密显示卡密，请将 /backend/.env 设置：
-- CARD_AES_SECRET=test_card_secret_2026

SET FOREIGN_KEY_CHECKS = 0;
DELETE FROM cards;
DELETE FROM orders;
DELETE FROM products;
DELETE FROM categories;
SET FOREIGN_KEY_CHECKS = 1;

INSERT INTO categories (id, name, sort) VALUES
(1, '游戏点卡', 10),
(2, '视频会员', 20),
(3, 'AI工具', 30);

INSERT INTO products (id, category_id, name, tag, image_url, description, price, stock, status) VALUES
(1, 1, 'Steam 100元充值卡', '热卖', 'https://images.unsplash.com/photo-1560419015-7c427e8ae5ba?auto=format&fit=crop&w=900&q=80', '自动发货，支持国区账号充值', 100.00, 10, 1),
(2, 2, 'Netflix 月卡', '推荐', 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?auto=format&fit=crop&w=900&q=80', '国际流媒体会员，购买后自动发卡', 39.90, 8, 1),
(3, 3, 'OpenAI API 体验卡', '新品', 'https://images.unsplash.com/photo-1677442135136-760c813028c0?auto=format&fit=crop&w=900&q=80', '可用于开发测试，到账快', 10.00, 5, 1);

-- 已支付订单（用于测试查单、结果页）
INSERT INTO orders (
  out_trade_no, third_party_trade_no, product_id, buy_quantity, contact, total_amount, status, pay_method, paid_at
) VALUES
('TEST202602190001', 'TP202602190001', 1, 2, 'demo@example.com', 200.00, 1, 'alipay', NOW()),
('TEST202602190002', NULL, 2, 1, '13800000000', 39.90, 0, 'wxpay', NULL);

INSERT INTO cards (id, product_id, card_ciphertext, status, out_trade_no, sold_at) VALUES
(1, 1, 'ac93cd314e4aff2862119daada64cc15:cb6c96af351a08b6385f2d9986cd25ea', 1, 'TEST202602190001', NOW()),
(2, 1, 'c8e0a65904b9c6e7b5598b81f90782ba:def36ff35676e54514fb3bf6e9ec7ce6', 1, 'TEST202602190001', NOW()),
(3, 1, '8947d59d0daa7410d973f2b2cdb2d17a:538e3f5444890a525b24602b1c66fd11', 0, NULL, NULL),
(4, 1, 'bf5e9d2d13739282c2f3f214f68fe569:dbec82f69fabdaf7e8326bb1d1e08e7d', 0, NULL, NULL),
(5, 1, 'ac1cdf89553783062f2e4c110edef421:94cdb2eaa6042501135f525c6a7b2330', 0, NULL, NULL),
(6, 1, 'a69b328c6ee0f9bbb9524d075a7d955c:61b04c038b8a3f90a6b7247ca697ac2b', 0, NULL, NULL),
(7, 1, '4ea2616183351d5ef0af02e99ce03ea8:13ea4d8bf35396da92f35e5251d708af', 0, NULL, NULL),
(8, 1, '58d6d04d233e5c5eca5e455b4bcdc7ea:14c2c68236a8fedfe4cc5a166b2e37f2', 0, NULL, NULL),
(9, 1, '3b8fabe9bc956cb06881dbda399b5867:2355bab052786b90da3fe5c4152c52dc', 0, NULL, NULL),
(10, 1, '377abe4166d1e78784a202cfebb18144:defb3af000b6a5218f89e8abebeb58de', 0, NULL, NULL),
(11, 1, 'b0c8c6390ebbe79ba964353447c84382:b496e9e770cab6bbedfb30e8c26d6d54', 0, NULL, NULL),
(12, 1, 'b203e0ae67b8cc3893e26ee956d7ec53:2eb134f4116e107cea96fb3db115ed88', 0, NULL, NULL),

(13, 2, '24c0f30bbc8211c82afbf44668f210e3:20dfcf159c7ae179739b70268fbac29e', 0, NULL, NULL),
(14, 2, 'fd8530e1d8aba84c5cc0f5218d3cb6de:fbfdc7595f922123e45aa3958c4b19b7', 0, NULL, NULL),
(15, 2, 'deedf8da3c8c021e3912199c2dd12814:b2bcb5debac6fc5b6cc595981e839a43', 0, NULL, NULL),
(16, 2, 'eca3d23653bc7a65e5f141eaabbbfa30:d3adb0a7bb63d2932b9d9dd5db822d3c', 0, NULL, NULL),
(17, 2, '02ee35a1a4242d929a88c5dbcc8b2713:799303ccdb9a6db246005bc4a85b18dd', 0, NULL, NULL),
(18, 2, '0f010b5e5ac1bd03a2cd498cf98ef0c8:553c0437e9fe5e83b71090e28bf6cb3e', 0, NULL, NULL),
(19, 2, 'ad729d0fed6368b447a51799f3847439:adb3c0b0667d3c7c7bccb22abb40ccec', 0, NULL, NULL),
(20, 2, '9c62f4be1ccf2e29aad7b5c5773be70a:c58ee8e7e8aba080fa86bcbdeb2a8f51', 0, NULL, NULL),

(21, 3, 'c85959146c5cae446f3d00cccd98cea0:302742fab5434091e0448124e300be3b', 0, NULL, NULL),
(22, 3, '6d1ceec0ec739fb89c81fc93b797d7d6:10d263f7f49c91162518b5c8dc904679', 0, NULL, NULL),
(23, 3, 'faf896417e06a14c769406b4f3ba3c07:4bbb02b54e4a3bce3107f06372b6edbb', 0, NULL, NULL),
(24, 3, '78f15d66f53fcf75465cf9771609e09e:f4366802f05cf128dedd6e2542e0f565', 0, NULL, NULL),
(25, 3, 'fde8efb653c2d8164c148b2f5ec0c7ab:a8714fc77602f981917c9358040f80d0', 0, NULL, NULL);

ALTER TABLE categories AUTO_INCREMENT = 100;
ALTER TABLE products AUTO_INCREMENT = 100;
ALTER TABLE cards AUTO_INCREMENT = 1000;
