import { Router } from 'express';
import {
  batchDeleteProductsController,
  createCategoryController,
  createProductController,
  deleteCategoryController,
  importCardsController,
  listCardsController,
  listCategoriesController,
  listOrdersController,
  listProductsController,
  overviewController,
  uploadProductImageController,
  updateCategoryController,
  updateProductController,
} from '../controllers/adminController.js';
import { uploadProductImage } from '../middleware/upload.js';

const router = Router();

router.get('/overview', overviewController);

router.get('/categories', listCategoriesController);
router.post('/categories', createCategoryController);
router.put('/categories/:id', updateCategoryController);
router.delete('/categories/:id', deleteCategoryController);

router.get('/products', listProductsController);
router.post('/products', createProductController);
router.put('/products/:id', updateProductController);
router.delete('/products', batchDeleteProductsController);
router.post('/upload-image', (req, res, next) => {
  uploadProductImage(req, res, (err) => {
    if (err) return next(err);
    return uploadProductImageController(req, res, next);
  });
});

router.get('/cards', listCardsController);
router.post('/cards/import', importCardsController);

router.get('/orders', listOrdersController);

export default router;
