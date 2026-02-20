import { asyncHandler } from '../middleware/asyncHandler.js';
import { listCatalog } from '../services/orderService.js';

export const getCatalog = asyncHandler(async (req, res) => {
  const data = await listCatalog();
  res.json({ data });
});
