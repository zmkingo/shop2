import { asyncHandler } from '../middleware/asyncHandler.js';
import { handlePayNotify } from '../services/orderService.js';
import { env } from '../config/env.js';

function logCallback(tag, req, payload) {
  const now = new Date().toISOString();
  const safePayload = { ...(payload || {}) };
  if (safePayload.sign) {
    safePayload.sign = `${String(safePayload.sign).slice(0, 8)}...`;
  }
  console.log(`[PAY_CALLBACK][${tag}] ${now}`);
  console.log(`[PAY_CALLBACK][${tag}] method=${req.method} path=${req.originalUrl}`);
  console.log(
    `[PAY_CALLBACK][${tag}] out_trade_no=${safePayload.out_trade_no || ''} trade_no=${safePayload.trade_no || ''} trade_status=${safePayload.trade_status || ''}`,
  );
  console.log(`[PAY_CALLBACK][${tag}] query=`, req.query || {});
  console.log(`[PAY_CALLBACK][${tag}] body=`, req.body || {});
}

export const notifyController = asyncHandler(async (req, res) => {
  const payload = req.method === 'GET' ? req.query : req.body;
  logCallback('notify', req, payload);
  await handlePayNotify(payload);
  console.log(`[PAY_CALLBACK][notify] processed=success out_trade_no=${payload?.out_trade_no || ''}`);
  res.send('success');
});

export const returnController = asyncHandler(async (req, res) => {
  const payload = req.method === 'GET' ? req.query : req.body;
  logCallback('return', req, payload);
  await handlePayNotify(payload);
  const outTradeNo = payload?.out_trade_no || '';
  console.log(`[PAY_CALLBACK][return] processed=success out_trade_no=${outTradeNo}`);
  res.redirect(`${env.frontendUrl}/result/${encodeURIComponent(outTradeNo)}`);
});
