import { Router } from 'express';
import {
  createOrderController,
  orderStatusController,
  queryOrdersController,
} from '../controllers/orderController.js';
import { createOrderLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/', createOrderLimiter, createOrderController);
router.get('/query', queryOrdersController);
router.get('/:outTradeNo/status', orderStatusController);

export default router;
