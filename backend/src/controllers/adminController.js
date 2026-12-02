'use strict';

const { Op } = require('sequelize');
const config = require('../config/default');
const { Product, Story, Order, User } = require('../database/connection');
const { HttpError } = require('../utils/http');
const { dayKey, startOfDay } = require('../utils/format');
const { IMAGE_LIBRARY } = require('../database/seed');
const { changeOrderStatus } = require('./orderController');

/* =====================================================================
 *  VALIDATSIYA YORDAMCHILARI
 * ===================================================================== */

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function toInt(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? n : NaN;
}

function toStringArray(value, max = 30) {
  if (Array.isArray(value)) return value.map((s) => String(s).trim()).filter(Boolean).slice(0, max);
  if (typeof value === 'string') {
    return value
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, max);
  }
  return [];
}

function isValidImageUrl(url) {
  return /^(https?:\/\/|\/)/i.test(url);
}

function sanitizeSizes(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((s) => ({ size: toInt(s && s.size), price: toInt(s && s.price) }))
    .filter((s) => s.size > 0 && s.price > 0)
    .sort((a, b) => a.size - b.size)
    .slice(0, 6);
}

const cleanText = (value, max) => String(value || '').trim().slice(0, max);

/** { ru: { name, description, ingredients, benefits, weight } } — bo'sh maydonlar tashlab yuboriladi */
function sanitizeProductTranslations(value) {
  const ru = value && typeof value === 'object' ? value.ru : null;
  if (!ru || typeof ru !== 'object') return {};
  const tr = {};
  if (cleanText(ru.name, 120)) tr.name = cleanText(ru.name, 120);
  if (cleanText(ru.description, 2000)) tr.description = cleanText(ru.description, 2000);
  const ingredients = toStringArray(ru.ingredients);
  if (ingredients.length) tr.ingredients = ingredients;
  const benefits = toStringArray(ru.benefits);
  if (benefits.length) tr.benefits = benefits;
  if (cleanText(ru.weight, 32)) tr.weight = cleanText(ru.weight, 32);
  return Object.keys(tr).length ? { ru: tr } : {};
}

/** { ru: { title, buttonText, slides: [{ title, text }] } } */
function sanitizeStoryTranslations(value, slideCount) {
  const ru = value && typeof value === 'object' ? value.ru : null;
  if (!ru || typeof ru !== 'object') return {};
  const tr = {};
  if (cleanText(ru.title, 80)) tr.title = cleanText(ru.title, 80);
  if (cleanText(ru.buttonText, 64)) tr.buttonText = cleanText(ru.buttonText, 64);
  const slides = (Array.isArray(ru.slides) ? ru.slides : []).slice(0, slideCount).map((s) => {
    const slide = {};
    if (cleanText(s && s.title, 120)) slide.title = cleanText(s.title, 120);
    if (cleanText(s && s.text, 400)) slide.text = cleanText(s.text, 400);
    return slide;
  });
  if (slides.some((s) => Object.keys(s).length)) tr.slides = slides;
  return Object.keys(tr).length ? { ru: tr } : {};
}

function sanitizeProduct(body, partial = false) {
  const data = {};
  const errors = [];

  if (!partial || has(body, 'name')) {
    const name = String(body.name || '').trim();
    if (!name) errors.push('Mahsulot nomi majburiy');
    data.name = name.slice(0, 120);
  }
  if (has(body, 'description')) data.description = String(body.description || '').trim().slice(0, 2000);

  if (!partial || has(body, 'price')) {
    const price = toInt(body.price);
    if (!(price > 0)) errors.push('Narx musbat son bo\'lishi kerak');
    data.price = price;
  }
  if (has(body, 'oldPrice')) {
    const oldPrice = body.oldPrice === null || body.oldPrice === '' ? null : toInt(body.oldPrice);
    data.oldPrice = oldPrice > 0 ? oldPrice : null;
  }

  if (!partial || has(body, 'category')) {
    const category = String(body.category || 'pizza');
    if (!Product.CATEGORIES.includes(category)) errors.push('Kategoriya noto\'g\'ri');
    data.category = category;
  }
  if (has(body, 'tags')) data.tags = toStringArray(body.tags).filter((t) => Product.TAGS.includes(t));

  if (!partial || has(body, 'image')) {
    const image = String(body.image || '').trim();
    if (!image) errors.push('Rasm URL majburiy');
    else if (!isValidImageUrl(image)) errors.push('Rasm URL http(s):// yoki / bilan boshlanishi kerak');
    data.image = image.slice(0, 1024);
  }

  if (has(body, 'ingredients')) data.ingredients = toStringArray(body.ingredients);
  if (has(body, 'benefits')) data.benefits = toStringArray(body.benefits);
  if (has(body, 'sizes')) data.sizes = sanitizeSizes(body.sizes);
  if (has(body, 'weight')) data.weight = String(body.weight || '').trim().slice(0, 32) || null;
  if (has(body, 'rating')) {
    const rating = Number(body.rating);
    data.rating = Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 4.8;
  }
  ['isPopular', 'isOrderBump', 'isActive'].forEach((key) => {
    if (has(body, key)) data[key] = Boolean(body[key]);
  });
  if (has(body, 'sortOrder')) data.sortOrder = toInt(body.sortOrder) || 0;
  if (has(body, 'translations')) data.translations = sanitizeProductTranslations(body.translations);

  // O'lchamlar bo'lsa, asosiy narx o'lchamlardan biriga teng bo'lishi kerak
  if (data.sizes && data.sizes.length > 0 && Number.isFinite(data.price) && !data.sizes.some((s) => s.price === data.price)) {
    const middle = data.sizes[Math.floor((data.sizes.length - 1) / 2)];
    data.price = middle.price;
  }

  if (errors.length) throw new HttpError(400, errors.join('. '));
  return data;
}

function sanitizeStory(body, partial = false) {
  const data = {};
  const errors = [];

  if (!partial || has(body, 'title')) {
    const title = String(body.title || '').trim();
    if (!title) errors.push('Story sarlavhasi majburiy');
    data.title = title.slice(0, 80);
  }
  if (!partial || has(body, 'type')) {
    const type = String(body.type || 'promo');
    if (!Story.TYPES.includes(type)) errors.push('Story turi noto\'g\'ri');
    data.type = type;
  }
  if (!partial || has(body, 'cover')) {
    const cover = String(body.cover || '').trim();
    if (!cover) errors.push('Story avatar rasmi majburiy');
    else if (!isValidImageUrl(cover)) errors.push('Avatar URL http(s):// yoki / bilan boshlanishi kerak');
    data.cover = cover.slice(0, 1024);
  }
  if (!partial || has(body, 'slides')) {
    const slides = (Array.isArray(body.slides) ? body.slides : [])
      .map((s) => ({
        image: String((s && s.image) || '').trim().slice(0, 1024),
        title: String((s && s.title) || '').trim().slice(0, 120),
        text: String((s && s.text) || '').trim().slice(0, 400),
      }))
      .filter((s) => s.image && isValidImageUrl(s.image))
      .slice(0, 10);
    if (slides.length === 0) errors.push('Kamida bitta slayd (rasm bilan) bo\'lishi kerak');
    data.slides = slides;
  }
  if (has(body, 'buttonText')) data.buttonText = String(body.buttonText || '').trim().slice(0, 64) || null;
  if (has(body, 'buttonLink')) {
    const link = String(body.buttonLink || '').trim();
    if (link && !/^(\/|https:\/\/)/i.test(link)) errors.push('Tugma havolasi "/" yoki "https://" bilan boshlanishi kerak');
    data.buttonLink = link.slice(0, 255) || null;
  }
  if (has(body, 'isActive')) data.isActive = Boolean(body.isActive);
  if (has(body, 'sortOrder')) data.sortOrder = toInt(body.sortOrder) || 0;
  if (has(body, 'translations')) {
    const slideCount = data.slides ? data.slides.length : 10;
    data.translations = sanitizeStoryTranslations(body.translations, slideCount);
  }

  if (errors.length) throw new HttpError(400, errors.join('. '));
  return data;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Noto\'g\'ri ID');
  return id;
}

/* =====================================================================
 *  STATISTIKA
 * ===================================================================== */

/** GET /api/admin/stats */
async function getStats(req, res) {
  const todayStart = startOfDay();
  const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
  const notCancelled = { status: { [Op.ne]: 'cancelled' } };

  const [totalOrders, totalRevenue, todayOrders, todayRevenue, usersCount, newUsersToday, statusRows, weekOrders, recentOrders] =
    await Promise.all([
      Order.count({ where: notCancelled }),
      Order.sum('totalPrice', { where: notCancelled }),
      Order.count({ where: { ...notCancelled, createdAt: { [Op.gte]: todayStart } } }),
      Order.sum('totalPrice', { where: { ...notCancelled, createdAt: { [Op.gte]: todayStart } } }),
      User.count(),
      User.count({ where: { createdAt: { [Op.gte]: todayStart } } }),
      Order.findAll({
        attributes: ['status', [Order.sequelize.fn('COUNT', Order.sequelize.col('id')), 'count']],
        group: ['status'],
        raw: true,
      }),
      Order.findAll({
        where: { ...notCancelled, createdAt: { [Op.gte]: weekStart } },
        attributes: ['totalPrice', 'createdAt'],
        raw: true,
      }),
      Order.findAll({
        where: notCancelled,
        attributes: ['items'],
        order: [['createdAt', 'DESC']],
        limit: 500,
        raw: true,
      }),
    ]);

  const byStatus = Order.STATUSES.reduce((acc, status) => ({ ...acc, [status]: 0 }), {});
  statusRows.forEach((row) => {
    byStatus[row.status] = Number(row.count) || 0;
  });

  // Oxirgi 7 kun (Toshkent vaqti bo'yicha)
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000);
    const key = dayKey(date);
    days.push({ date: key, label: `${key.slice(8, 10)}.${key.slice(5, 7)}`, orders: 0, revenue: 0 });
  }
  weekOrders.forEach((o) => {
    const day = days.find((d) => d.date === dayKey(o.createdAt));
    if (day) {
      day.orders += 1;
      day.revenue += Number(o.totalPrice) || 0;
    }
  });

  // TOP mahsulotlar
  const productMap = new Map();
  recentOrders.forEach((o) => {
    (Array.isArray(o.items) ? o.items : []).forEach((item) => {
      const key = item.productId;
      const current = productMap.get(key) || {
        productId: key,
        name: item.name,
        nameRu: item.nameRu || null,
        image: item.image,
        quantity: 0,
        revenue: 0,
      };
      if (!current.nameRu && item.nameRu) current.nameRu = item.nameRu;
      current.quantity += Number(item.quantity) || 0;
      current.revenue += Number(item.total) || 0;
      productMap.set(key, current);
    });
  });
  const topProducts = [...productMap.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);

  const revenue = Number(totalRevenue) || 0;

  res.json({
    stats: {
      today: { orders: todayOrders, revenue: Number(todayRevenue) || 0, newUsers: newUsersToday },
      total: {
        orders: totalOrders,
        revenue,
        users: usersCount,
        avgCheck: totalOrders > 0 ? Math.round(revenue / totalOrders) : 0,
      },
      activeOrders: byStatus.accepted + byStatus.cooking + byStatus.delivering,
      byStatus,
      last7Days: days,
      topProducts,
    },
  });
}

/* =====================================================================
 *  MAHSULOTLAR CRUD
 * ===================================================================== */

/** GET /api/admin/products */
async function listProducts(req, res) {
  const products = await Product.findAll({
    order: [
      ['sortOrder', 'ASC'],
      ['id', 'ASC'],
    ],
  });
  res.json({ products });
}

async function unsetOtherOrderBumps(product) {
  if (product.isOrderBump) {
    await Product.update({ isOrderBump: false }, { where: { id: { [Op.ne]: product.id }, isOrderBump: true } });
  }
}

/** POST /api/admin/products */
async function createProduct(req, res) {
  const data = sanitizeProduct(req.body || {});
  const product = await Product.create(data);
  await unsetOtherOrderBumps(product);
  res.status(201).json({ product });
}

/** PUT /api/admin/products/:id */
async function updateProduct(req, res) {
  const product = await Product.findByPk(parseId(req.params.id));
  if (!product) throw new HttpError(404, 'Mahsulot topilmadi');

  const data = sanitizeProduct(req.body || {}, true);
  // Faqat narx yoki faqat o'lchamlar kelsa ham mosligini tekshiramiz
  if (!data.sizes && Number.isFinite(data.price) && Array.isArray(product.sizes) && product.sizes.length > 0) {
    if (!product.sizes.some((s) => Number(s.price) === data.price)) {
      throw new HttpError(400, 'Asosiy narx o\'lchamlardan birining narxiga teng bo\'lishi kerak');
    }
  }

  await product.update(data);
  await unsetOtherOrderBumps(product);
  res.json({ product });
}

/** DELETE /api/admin/products/:id */
async function deleteProduct(req, res) {
  const product = await Product.findByPk(parseId(req.params.id));
  if (!product) throw new HttpError(404, 'Mahsulot topilmadi');
  await product.destroy();
  res.json({ ok: true });
}

/* =====================================================================
 *  STORISLAR CRUD
 * ===================================================================== */

/** GET /api/admin/stories */
async function listStories(req, res) {
  const stories = await Story.findAll({
    order: [
      ['sortOrder', 'ASC'],
      ['id', 'ASC'],
    ],
  });
  res.json({ stories });
}

/** POST /api/admin/stories */
async function createStory(req, res) {
  const story = await Story.create(sanitizeStory(req.body || {}));
  res.status(201).json({ story });
}

/** PUT /api/admin/stories/:id */
async function updateStory(req, res) {
  const story = await Story.findByPk(parseId(req.params.id));
  if (!story) throw new HttpError(404, 'Story topilmadi');
  await story.update(sanitizeStory(req.body || {}, true));
  res.json({ story });
}

/** DELETE /api/admin/stories/:id */
async function deleteStory(req, res) {
  const story = await Story.findByPk(parseId(req.params.id));
  if (!story) throw new HttpError(404, 'Story topilmadi');
  await story.destroy();
  res.json({ ok: true });
}

/* =====================================================================
 *  BUYURTMALAR
 * ===================================================================== */

/** GET /api/admin/orders?status=cooking&limit=50&offset=0 */
async function listOrders(req, res) {
  const where = {};
  const { status } = req.query;
  if (status === 'active') where.status = { [Op.in]: ['accepted', 'cooking', 'delivering'] };
  else if (status) {
    if (!Order.STATUSES.includes(status)) throw new HttpError(400, 'Noto\'g\'ri status');
    where.status = status;
  }

  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  const { rows, count } = await Order.findAndCountAll({
    where,
    include: [{ model: User, as: 'user', attributes: ['id', 'telegramId', 'fullName', 'username', 'phone'] }],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

  res.json({ orders: rows, total: count });
}

/** PATCH /api/admin/orders/:id/status  { status } */
async function updateOrderStatus(req, res) {
  const status = String((req.body && req.body.status) || '');
  const { order } = await changeOrderStatus(parseId(req.params.id), status);
  res.json({ order });
}

/* =====================================================================
 *  RASMLAR KUTUBXONASI
 * ===================================================================== */

/** GET /api/admin/images */
async function getImageLibrary(req, res) {
  res.json({ images: IMAGE_LIBRARY, adminTgId: config.adminTgId });
}

module.exports = {
  getStats,
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listStories,
  createStory,
  updateStory,
  deleteStory,
  listOrders,
  updateOrderStatus,
  getImageLibrary,
};
