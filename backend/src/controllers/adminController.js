import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  createAdminCategory,
  createAdminProduct,
  batchDeleteAdminProducts,
  deleteAdminCategory,
  getAdminOverview,
  importAdminCards,
  listAdminCards,
  listAdminCategories,
  listAdminOrders,
  listAdminProducts,
  updateAdminCategory,
  updateAdminProduct,
} from '../services/adminService.js';

export const overviewController = asyncHandler(async (req, res) => {
  const data = await getAdminOverview();
  res.json({ data });
});

export const listCategoriesController = asyncHandler(async (req, res) => {
  const data = await listAdminCategories();
  res.json({ data });
});

export const createCategoryController = asyncHandler(async (req, res) => {
  const data = await createAdminCategory(req.body);
  res.status(201).json({ data });
});

export const updateCategoryController = asyncHandler(async (req, res) => {
  const data = await updateAdminCategory(req.params.id, req.body);
  res.json({ data });
});

export const deleteCategoryController = asyncHandler(async (req, res) => {
  await deleteAdminCategory(req.params.id);
  res.json({ message: '删除成功' });
});

export const listProductsController = asyncHandler(async (req, res) => {
  const data = await listAdminProducts();
  res.json({ data });
});

export const createProductController = asyncHandler(async (req, res) => {
  const data = await createAdminProduct(req.body);
  res.status(201).json({ data });
});

export const updateProductController = asyncHandler(async (req, res) => {
  const data = await updateAdminProduct(req.params.id, req.body);
  res.json({ data });
});

export const batchDeleteProductsController = asyncHandler(async (req, res) => {
  const data = await batchDeleteAdminProducts(req.body);
  res.json({ message: '批量删除执行完成', data });
});

export const importCardsController = asyncHandler(async (req, res) => {
  const data = await importAdminCards(req.body);
  res.json({ message: '导入成功', data });
});

export const listCardsController = asyncHandler(async (req, res) => {
  const data = await listAdminCards(req.query);
  res.json({ data });
});

export const listOrdersController = asyncHandler(async (req, res) => {
  const data = await listAdminOrders(req.query);
  res.json({ data });
});

export const uploadProductImageController = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '请上传图片文件' });
  }

  const host = req.get('x-forwarded-host') || req.get('host');
  const protocol = req.get('x-forwarded-proto') || req.protocol;
  const baseUrl = `${protocol}://${host}`;
  const filePath = `/uploads/products/${req.file.filename}`;

  res.status(201).json({
    data: {
      path: filePath,
      url: `${baseUrl}${filePath}`,
    },
  });
});
