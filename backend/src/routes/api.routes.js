'use strict';

const express = require('express');
const { asyncHandler } = require('../utils/http');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');
const start = require('../controllers/startController');
const product = require('../controllers/productController');
const order = require('../controllers/orderController');
const admin = require('../controllers/adminController');

const router = express.Router();

/* ---------- Holat ---------- */
router.get('/health', (req, res) => res.json({ ok: true, service: 'Yaqub Pizza API', time: new Date().toISOString() }));

/* ---------- Katalog (ochiq) ---------- */
router.get('/products', asyncHandler(product.getProducts));
router.get('/products/popular', asyncHandler(product.getPopular));
router.get('/products/order-bump', asyncHandler(product.getOrderBump));
router.get('/products/:id', asyncHandler(product.getProductById));
router.get('/categories', asyncHandler(product.getCategories));
router.get('/stories', asyncHandler(product.getStories));

/* ---------- Foydalanuvchi (Telegram initData talab qilinadi) ---------- */
router.get('/me', authenticate, asyncHandler(start.getMe));
router.patch('/me', authenticate, asyncHandler(start.updateMe));
router.post('/me/onboarding', authenticate, asyncHandler(start.completeOnboarding));

/* ---------- Buyurtmalar ---------- */
router.post('/orders', authenticate, asyncHandler(order.createOrder));
router.get('/orders/my', authenticate, asyncHandler(order.getMyOrders));
router.get('/orders/:id', authenticate, asyncHandler(order.getOrderById));

/* ---------- Admin panel (faqat admin) ---------- */
const adminRouter = express.Router();
adminRouter.use(authenticate, requireAdmin);

adminRouter.get('/stats', asyncHandler(admin.getStats));
adminRouter.get('/images', asyncHandler(admin.getImageLibrary));

adminRouter.get('/products', asyncHandler(admin.listProducts));
adminRouter.post('/products', asyncHandler(admin.createProduct));
adminRouter.put('/products/:id', asyncHandler(admin.updateProduct));
adminRouter.delete('/products/:id', asyncHandler(admin.deleteProduct));

adminRouter.get('/stories', asyncHandler(admin.listStories));
adminRouter.post('/stories', asyncHandler(admin.createStory));
adminRouter.put('/stories/:id', asyncHandler(admin.updateStory));
adminRouter.delete('/stories/:id', asyncHandler(admin.deleteStory));

adminRouter.get('/orders', asyncHandler(admin.listOrders));
adminRouter.patch('/orders/:id/status', asyncHandler(admin.updateOrderStatus));

router.use('/admin', adminRouter);

module.exports = router;
