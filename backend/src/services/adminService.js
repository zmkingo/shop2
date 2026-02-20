import { pool } from '../config/db.js';
import { encryptCard } from '../utils/cryptoCard.js';
import { HttpError } from '../utils/httpError.js';

export async function getAdminOverview() {
  const [[cat]] = await pool.query('SELECT COUNT(*) AS total FROM categories');
  const [[prod]] = await pool.query('SELECT COUNT(*) AS total FROM products');
  const [[card]] = await pool.query('SELECT COUNT(*) AS total FROM cards WHERE status=0');
  const [[order]] = await pool.query('SELECT COUNT(*) AS total FROM orders WHERE status=1');
  const [[sales]] = await pool.query('SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status=1');

  return {
    categories: Number(cat.total),
    products: Number(prod.total),
    availableCards: Number(card.total),
    paidOrders: Number(order.total),
    totalSales: Number(sales.total),
  };
}

export async function listAdminCategories() {
  const [rows] = await pool.query('SELECT id, name, sort, created_at, updated_at FROM categories ORDER BY sort ASC, id ASC');
  return rows;
}

export async function createAdminCategory(payload) {
  const name = String(payload.name || '').trim();
  const sort = Number(payload.sort ?? 0);
  if (!name) throw new HttpError(400, '分类名称不能为空');

  const [result] = await pool.query('INSERT INTO categories (name, sort) VALUES (?, ?)', [name, sort]);
  const [[row]] = await pool.query('SELECT id, name, sort FROM categories WHERE id = ?', [result.insertId]);
  return row;
}

export async function updateAdminCategory(id, payload) {
  const name = String(payload.name || '').trim();
  const sort = Number(payload.sort ?? 0);
  if (!name) throw new HttpError(400, '分类名称不能为空');

  const [result] = await pool.query('UPDATE categories SET name = ?, sort = ? WHERE id = ?', [name, sort, id]);
  if (result.affectedRows === 0) throw new HttpError(404, '分类不存在');

  const [[row]] = await pool.query('SELECT id, name, sort FROM categories WHERE id = ?', [id]);
  return row;
}

export async function deleteAdminCategory(id) {
  const [[prod]] = await pool.query('SELECT COUNT(*) AS total FROM products WHERE category_id = ?', [id]);
  if (Number(prod.total) > 0) {
    throw new HttpError(409, '该分类下还有商品，无法删除');
  }

  const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new HttpError(404, '分类不存在');
}

export async function listAdminProducts() {
  const [rows] = await pool.query(
    `SELECT p.id, p.category_id, c.name AS category_name, p.name, p.tag, p.image_url, p.description, p.sort, p.price, p.stock, p.status,
            COALESCE(card.available_cards,0) AS available_cards,
            p.created_at, p.updated_at
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN (
       SELECT product_id, COUNT(*) AS available_cards
       FROM cards
       WHERE status = 0
       GROUP BY product_id
     ) card ON card.product_id = p.id
     ORDER BY p.sort DESC, p.id DESC`,
  );
  return rows.map((r) => ({
    ...r,
    price: Number(r.price),
    available_cards: Number(r.available_cards),
  }));
}

export async function createAdminProduct(payload) {
  const categoryId = Number(payload.categoryId);
  const name = String(payload.name || '').trim();
  const tag = String(payload.tag || '').trim();
  const imageUrl = String(payload.imageUrl || '').trim();
  const description = String(payload.description || '').trim();
  const sort = Number(payload.sort ?? 0);
  const price = Number(payload.price);
  const stock = Number(payload.stock ?? 0);
  const status = Number(payload.status ?? 1);

  if (!categoryId || !name || !Number.isFinite(price)) {
    throw new HttpError(400, '参数不完整');
  }

  const [result] = await pool.query(
    'INSERT INTO products (category_id, name, tag, image_url, description, sort, price, stock, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [categoryId, name, tag || null, imageUrl || null, description, sort, price, stock, status],
  );

  const [[row]] = await pool.query(
    'SELECT id, category_id, name, tag, image_url, description, sort, price, stock, status FROM products WHERE id = ?',
    [result.insertId],
  );
  return { ...row, price: Number(row.price) };
}

export async function updateAdminProduct(id, payload) {
  const categoryId = Number(payload.categoryId);
  const name = String(payload.name || '').trim();
  const tag = String(payload.tag || '').trim();
  const imageUrl = String(payload.imageUrl || '').trim();
  const description = String(payload.description || '').trim();
  const sort = Number(payload.sort ?? 0);
  const price = Number(payload.price);
  const stock = Number(payload.stock ?? 0);
  const status = Number(payload.status ?? 1);

  if (!categoryId || !name || !Number.isFinite(price)) {
    throw new HttpError(400, '参数不完整');
  }

  const [result] = await pool.query(
    'UPDATE products SET category_id=?, name=?, tag=?, image_url=?, description=?, sort=?, price=?, stock=?, status=? WHERE id=?',
    [categoryId, name, tag || null, imageUrl || null, description, sort, price, stock, status, id],
  );
  if (result.affectedRows === 0) throw new HttpError(404, '商品不存在');

  const [[row]] = await pool.query(
    'SELECT id, category_id, name, tag, image_url, description, sort, price, stock, status FROM products WHERE id = ?',
    [id],
  );
  return { ...row, price: Number(row.price) };
}

export async function batchDeleteAdminProducts(payload) {
  const idsRaw = Array.isArray(payload?.ids) ? payload.ids : [];
  const ids = [...new Set(idsRaw.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0))];

  if (ids.length === 0) {
    throw new HttpError(400, '请至少选择一个商品');
  }

  const deletable = ids;

  let deletedCount = 0;
  let deletedCardCount = 0;
  let deletedOrderCount = 0;
  if (deletable.length > 0) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [cardDel] = await connection.query('DELETE FROM cards WHERE product_id IN (?)', [deletable]);
      deletedCardCount = Number(cardDel.affectedRows || 0);
      const [orderDel] = await connection.query('DELETE FROM orders WHERE product_id IN (?)', [deletable]);
      deletedOrderCount = Number(orderDel.affectedRows || 0);
      const [prodDel] = await connection.query('DELETE FROM products WHERE id IN (?)', [deletable]);
      deletedCount = Number(prodDel.affectedRows || 0);
      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  return {
    requested: ids.length,
    deleted: deletedCount,
    deletedCards: deletedCardCount,
    deletedOrders: deletedOrderCount,
    deletedIds: deletable,
    blocked: [],
  };
}

export async function importAdminCards(payload) {
  const productId = Number(payload.productId);
  const rawInput = Array.isArray(payload.cards) ? payload.cards.join('\n') : String(payload.content || '');
  const rawCards = rawInput
    .split(/[\r\n,;]+/)
    .map((v) => v.trim())
    .filter(Boolean);

  if (!productId || rawCards.length === 0) {
    throw new HttpError(400, 'productId 和 cards/content 必填');
  }

  const cards = [...new Set(rawCards)];
  if (cards.length === 0) {
    throw new HttpError(400, '未解析到有效卡密，请检查分隔符（换行/逗号/分号）');
  }
  const rows = cards.map((plain) => [productId, encryptCard(plain), 0]);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [[product]] = await connection.query('SELECT id FROM products WHERE id = ? LIMIT 1', [productId]);
    if (!product) {
      throw new HttpError(400, '商品不存在，请先创建商品');
    }

    await connection.query('INSERT INTO cards (product_id, card_ciphertext, status) VALUES ?', [rows]);
    await connection.query('UPDATE products SET stock = stock + ? WHERE id = ?', [rows.length, productId]);
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  return {
    submitted: rawCards.length,
    unique: cards.length,
    imported: rows.length,
    duplicatedInPayload: rawCards.length - cards.length,
  };
}

export async function listAdminCards(query) {
  const params = [];
  let where = 'WHERE 1=1';
  const limitRaw = Number(query.limit ?? 5000);
  const limit = Number.isInteger(limitRaw) ? Math.min(Math.max(limitRaw, 1), 10000) : 5000;

  if (query.productId) {
    where += ' AND c.product_id = ?';
    params.push(Number(query.productId));
  }
  if (query.status !== undefined && query.status !== '') {
    where += ' AND c.status = ?';
    params.push(Number(query.status));
  }
  if (query.outTradeNo) {
    where += ' AND c.out_trade_no = ?';
    params.push(String(query.outTradeNo));
  }

  const [rows] = await pool.query(
    `SELECT c.id, c.product_id, p.name AS product_name, p.category_id, ca.name AS category_name,
            c.status, c.out_trade_no, c.sold_at, c.created_at
     FROM cards c
     LEFT JOIN products p ON p.id = c.product_id
     LEFT JOIN categories ca ON ca.id = p.category_id
     ${where}
     ORDER BY ca.sort ASC, ca.id ASC, p.sort DESC, p.id ASC, c.id DESC
     LIMIT ?`,
    [...params, limit],
  );

  return rows;
}

export async function listAdminOrders(query) {
  const params = [];
  let where = 'WHERE 1=1';

  if (query.outTradeNo) {
    where += ' AND o.out_trade_no = ?';
    params.push(String(query.outTradeNo));
  }
  if (query.contact) {
    where += ' AND o.contact = ?';
    params.push(String(query.contact));
  }
  if (query.status !== undefined && query.status !== '') {
    where += ' AND o.status = ?';
    params.push(Number(query.status));
  }

  const [rows] = await pool.query(
    `SELECT o.out_trade_no, o.third_party_trade_no, o.product_id, p.name AS product_name,
            o.buy_quantity, o.contact, o.total_amount, o.status, o.pay_method, o.paid_at, o.created_at
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     ${where}
     ORDER BY o.created_at DESC
     LIMIT 200`,
    params,
  );

  return rows.map((r) => ({ ...r, total_amount: Number(r.total_amount) }));
}
