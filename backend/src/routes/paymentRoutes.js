import { Router } from 'express';
import { notifyController, returnController } from '../controllers/paymentController.js';

const router = Router();

router.get('/notify', notifyController);
router.post('/notify', notifyController);
router.get('/return', returnController);
router.post('/return', returnController);

export default router;
