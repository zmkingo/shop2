import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { decryptCard } from '../utils/cryptoCard.js';
import { signParams, signParamsLegacyKeyEq, verifySign } from '../utils/paymentSign.js';
import { generateOutTradeNo } from '../utils/orderNo.js';
import { HttpError } from '../utils/httpError.js';

function formatOrder(order, cards) {
  return {
    outTradeNo: order.out_trade_no,
    productId: order.product_id,
    quantity: order.buy_quantity,
    contact: order.contact,
    totalAmount: Number(order.total_amount),
    status: order.status,
    payMethod: order.pay_method,
    paidAt: order.paid_at,
    cards,
  };
}

export async function listCatalog() {
  const [categories] = await pool.query('SELECT id, name, sort FROM categories ORDER BY sort ASC, id ASC');
  const [products] = await pool.query(
    `SELECT p.id, p.category_id, p.name, p.tag, p.image_url, p.description, p.sort, p.price, p.stock, p.status,
            COALESCE(c.available, 0) AS real_stock
     FROM products p
     LEFT JOIN (
       SELECT product_id, COUNT(*) AS available
       FROM cards
       WHERE status = 0
       GROUP BY product_id
     ) c ON c.product_id = p.id
     WHERE p.status = 1
     ORDER BY p.sort DESC, p.id DESC`,
  );

  return categories.map((cat) => ({
    ...cat,
    products: products
      .filter((p) => p.category_id === cat.id)
      .map((p) => ({
        id: p.id,
        categoryId: p.category_id,
        name: p.name,
        tag: p.tag,
        imageUrl: p.image_url,
        description: p.description,
        sort: p.sort,
        price: Number(p.price),
        stock: Math.min(p.stock, Number(p.real_stock)),
      })),
  }));
}

export async function createOrder(payload) {
  const { productId, quantity, contact, payMethod } = payload;

  if (!productId || !quantity || !contact || !payMethod) {
    throw new HttpError(400, '参数不完整');
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new HttpError(400, '购买数量必须为正整数');
  }

  const [productRows] = await pool.query('SELECT id, name, price, stock, status FROM products WHERE id = ? LIMIT 1', [productId]);
  const product = productRows[0];

  if (!product || product.status !== 1) {
    throw new HttpError(400, '商品不存在或已下架');
  }
  if (product.stock < qty) {
    throw new HttpError(400, '库存不足');
  }

  const outTradeNo = generateOutTradeNo();
  const totalAmount = Number((Number(product.price) * qty).toFixed(2));

  await pool.query(
    'INSERT INTO orders (out_trade_no, product_id, buy_quantity, contact, total_amount, status, pay_method) VALUES (?, ?, ?, ?, ?, 0, ?)',
    [outTradeNo, product.id, qty, contact, totalAmount, payMethod],
  );

  const money = totalAmount.toFixed(2);
  const payParams = {
    pid: env.pay.mchId,
    type: payMethod,
    out_trade_no: outTradeNo,
    notify_url: env.pay.notifyUrl,
    return_url: env.pay.returnUrl,
    name: product.name,
    money,
    param: contact,
  };
  const sign = signParams(payParams, env.pay.key);
  const query = new URLSearchParams({ ...payParams, sign, sign_type: 'MD5' });
  const payUrl = `${env.pay.baseUrl}?${query.toString()}`;
  console.log(
    `[PAY_CREATE] out_trade_no=${outTradeNo} notify_url=${payParams.notify_url} return_url=${payParams.return_url}`,
  );
  console.log(`[PAY_CREATE] payUrl=${payUrl}`);
  return { outTradeNo, payUrl };
}

export async function handlePayNotify(body) {
  const payload = body ?? {};
  if (Object.keys(payload).length === 0) {
    throw new HttpError(400, '回调参数为空，请使用 application/x-www-form-urlencoded 或 application/json');
  }

  if (!verifySign(payload, env.pay.key, payload.sign)) {
    console.warn(
      `[PAY_VERIFY_FAIL] out_trade_no=${payload.out_trade_no || ''} remote=${String(payload.sign || '').slice(0, 12)} modern=${signParams(payload, env.pay.key).slice(0, 12)} legacy=${signParamsLegacyKeyEq(payload, env.pay.key).slice(0, 12)}`,
    );
    throw new HttpError(400, '签名校验失败');
  }

  const successPaid = String(payload.trade_status || payload.status || '').toUpperCase();
  if (!['TRADE_SUCCESS', 'SUCCESS', '1'].includes(successPaid)) {
    throw new HttpError(400, '支付状态未成功');
  }

  const outTradeNo = payload.out_trade_no;
  if (!outTradeNo) {
    throw new HttpError(400, '缺少订单号');
  }

  await processPaidOrder(outTradeNo, payload.trade_no || payload.api_trade_no || null);
}

export async function processPaidOrder(outTradeNo, thirdPartyTradeNo = null) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orderRows] = await connection.query('SELECT * FROM orders WHERE out_trade_no = ? FOR UPDATE', [outTradeNo]);
    const order = orderRows[0];
    if (!order) {
      throw new HttpError(404, '订单不存在');
    }

    if (order.status === 1) {
      await connection.commit();
      return;
    }

    const [cards] = await connection.query(
      'SELECT id FROM cards WHERE product_id = ? AND status = 0 ORDER BY id ASC LIMIT ? FOR UPDATE',
      [order.product_id, order.buy_quantity],
    );

    if (cards.length < order.buy_quantity) {
      await connection.rollback();
      throw new HttpError(409, '卡密库存不足，发卡失败');
    }

    const cardIds = cards.map((c) => c.id);
    await connection.query('UPDATE cards SET status = 1, out_trade_no = ?, sold_at = NOW() WHERE id IN (?)', [outTradeNo, cardIds]);

    const [pUpdate] = await connection.query('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?', [order.buy_quantity, order.product_id, order.buy_quantity]);
    if (pUpdate.affectedRows === 0) {
      await connection.rollback();
      throw new HttpError(409, '商品库存不足，发卡失败');
    }

    await connection.query('UPDATE orders SET status = 1, third_party_trade_no = ?, paid_at = NOW(), updated_at = NOW() WHERE out_trade_no = ?', [thirdPartyTradeNo, outTradeNo]);

    await connection.commit();
  } catch (err) {
    if (connection.connection && connection.connection._closing !== true) {
      try {
        await connection.rollback();
      } catch {
        // ignore
      }
    }
    throw err;
  } finally {
    connection.release();
  }
}

export async function getOrderStatus(outTradeNo) {
  const [rows] = await pool.query('SELECT * FROM orders WHERE out_trade_no = ? LIMIT 1', [outTradeNo]);
  const order = rows[0];
  if (!order) {
    throw new HttpError(404, '订单不存在');
  }

  let cards = [];
  if (order.status === 1) {
    const [cardRows] = await pool.query('SELECT card_ciphertext FROM cards WHERE out_trade_no = ? ORDER BY id ASC', [outTradeNo]);
    cards = cardRows.map((r) => decryptCard(r.card_ciphertext));
  }

  return formatOrder(order, cards);
}

export async function queryOrders({ outTradeNo, contact }) {
  if (!outTradeNo && !contact) {
    throw new HttpError(400, '请提供订单号或联系方式');
  }

  let query = 'SELECT * FROM orders WHERE status = 1';
  const params = [];

  if (outTradeNo) {
    query += ' AND out_trade_no = ?';
    params.push(outTradeNo);
  }

  if (contact) {
    query += ' AND contact = ?';
    params.push(contact);
  }

  query += ' ORDER BY created_at DESC LIMIT 20';

  const [orders] = await pool.query(query, params);

  const result = [];
  for (const order of orders) {
    const [cardRows] = await pool.query('SELECT card_ciphertext FROM cards WHERE out_trade_no = ? ORDER BY id ASC', [order.out_trade_no]);
    const cards = cardRows.map((r) => decryptCard(r.card_ciphertext));
    result.push(formatOrder(order, cards));
  }

  return result;
}
