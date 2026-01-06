const express = require('express');
const {
  getAllProducts,
  getProductById,
  getCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  getFilterOptions,
} = require('../controllers/productController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/products
 * Get all products with pagination, search, and category filter
 * Query params: page, limit, category, search, minPrice, maxPrice, brand, categoryId, attributes
 * No auth required
 */
router.get('/', getAllProducts);

/**
 * GET /api/products/categories
 * Get all product categories
 * No auth required
 */
router.get('/categories', getCategories);

/**
 * GET /api/products/filters/options
 * Get available filter options (brands, price range, attributes)
 * No auth required
 */
router.get('/filters/options', getFilterOptions);

/**
 * GET /api/products/:id
 * Get product by ID
 * No auth required
 */
router.get('/:id', getProductById);

/**
 * POST /api/products
 * Create new product
 * Requires: Admin auth
 * Body: { name, description, price, category, stock, images }
 */
router.post('/', authMiddleware, createProduct);

/**
 * PUT /api/products/:id
 * Update product
 * Requires: Admin auth
 */
router.put('/:id', authMiddleware, updateProduct);

/**
 * DELETE /api/products/:id
 * Delete product (soft delete)
 * Requires: Admin auth
 */
router.delete('/:id', authMiddleware, deleteProduct);

module.exports = router;
