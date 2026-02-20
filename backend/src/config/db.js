import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.mysql,
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
});

export async function ensureSchemaCompat() {
  const [sortRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'products'
       AND COLUMN_NAME = 'sort'`,
    [env.mysql.database],
  );

  if (Number(sortRows[0]?.total || 0) === 0) {
    await pool.query(
      "ALTER TABLE products ADD COLUMN sort INT NOT NULL DEFAULT 0 COMMENT '排序权重，越大越靠前' AFTER description",
    );
    console.log('[DB] products.sort 字段已自动补齐');
  }

  const [tagRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'products'
       AND COLUMN_NAME = 'tag'`,
    [env.mysql.database],
  );

  if (Number(tagRows[0]?.total || 0) === 0) {
    await pool.query(
      "ALTER TABLE products ADD COLUMN tag VARCHAR(50) DEFAULT NULL COMMENT '商品标签，如热卖/新品' AFTER name",
    );
    console.log('[DB] products.tag 字段已自动补齐');
  }

  const [imageRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ?
       AND TABLE_NAME = 'products'
       AND COLUMN_NAME = 'image_url'`,
    [env.mysql.database],
  );

  if (Number(imageRows[0]?.total || 0) === 0) {
    await pool.query(
      "ALTER TABLE products ADD COLUMN image_url VARCHAR(512) DEFAULT NULL COMMENT '商品展示图 URL' AFTER tag",
    );
    console.log('[DB] products.image_url 字段已自动补齐');
  }
}
