import { asyncHandler } from '../middleware/asyncHandler.js';
import { createOrder, getOrderStatus, queryOrders } from '../services/orderService.js';

export const createOrderController = asyncHandler(async (req, res) => {
  const data = await createOrder(req.body);
  res.status(201).json({ message: '订单创建成功', data });
});

export const orderStatusController = asyncHandler(async (req, res) => {
  const data = await getOrderStatus(req.params.outTradeNo);
  res.json({ data });
});

export const queryOrdersController = asyncHandler(async (req, res) => {
  const data = await queryOrders({
    outTradeNo: req.query.outTradeNo,
    contact: req.query.contact,
  });
  res.json({ data });
});
