'use strict';

const { Op } = require('sequelize');
const { Product, Story } = require('../database/connection');
const { HttpError } = require('../utils/http');

const PRODUCT_ORDER = [
  ['sortOrder', 'ASC'],
  ['id', 'ASC'],
];

/** Katalog filtrlari (frontenddagi teglar bilan mos) */
const CATALOG_FILTERS = [
  { id: 'all', label: 'Barchasi' },
  { id: 'bestseller', label: "Eng ko'p sotilganlar", tag: 'bestseller' },
  { id: 'meat', label: "Go'shtli", tag: 'meat' },
  { id: 'cheese', label: 'Pishloqli', tag: 'cheese' },
  { id: 'spicy', label: 'Achchiq', tag: 'spicy' },
  { id: 'vegetarian', label: 'Vegetarian', tag: 'vegetarian' },
  { id: 'combo', label: 'Kombo', category: 'combo' },
  { id: 'snack', label: 'Sneklar', category: 'snack' },
  { id: 'drink', label: 'Ichimliklar', category: 'drink' },
];

/** GET /api/products?category=pizza&tag=meat&popular=true */
async function getProducts(req, res) {
  const where = { isActive: true };
  const { category, tag, popular, filter } = req.query;

  const preset = filter ? CATALOG_FILTERS.find((f) => f.id === filter) : null;
  const categoryValue = category || (preset && preset.category);
  const tagValue = tag || (preset && preset.tag);

  if (categoryValue) {
    if (!Product.CATEGORIES.includes(categoryValue)) throw new HttpError(400, 'Noma\'lum kategoriya');
    where.category = categoryValue;
  }
  if (tagValue) {
    if (!Product.TAGS.includes(tagValue)) throw new HttpError(400, 'Noma\'lum teg');
    where.tags = { [Op.contains]: [tagValue] };
  }
  if (popular === 'true') where.isPopular = true;

  const products = await Product.findAll({ where, order: PRODUCT_ORDER });
  res.json({ products });
}

/** GET /api/products/popular — TOP-4 pitsa (tezkor buyurtma uchun) */
async function getPopular(req, res) {
  const limit = Math.min(Number(req.query.limit) || 4, 12);
  let products = await Product.findAll({
    where: { isActive: true, isPopular: true, category: 'pizza' },
    order: PRODUCT_ORDER,
    limit,
  });

  if (products.length < limit) {
    const extra = await Product.findAll({
      where: {
        isActive: true,
        category: 'pizza',
        id: { [Op.notIn]: products.map((p) => p.id).concat([0]) },
      },
      order: [['rating', 'DESC'], ...PRODUCT_ORDER],
      limit: limit - products.length,
    });
    products = products.concat(extra);
  }

  res.json({ products });
}

/** GET /api/products/order-bump — savatchadagi qo'shimcha taklif (Pepsi 1.5L) */
async function getOrderBump(req, res) {
  const product = await Product.findOne({
    where: { isActive: true, isOrderBump: true },
    order: PRODUCT_ORDER,
  });
  res.json({ product: product || null });
}

/** GET /api/products/:id */
async function getProductById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Noto\'g\'ri ID');
  const product = await Product.findOne({ where: { id, isActive: true } });
  if (!product) throw new HttpError(404, 'Mahsulot topilmadi');
  res.json({ product });
}

/** GET /api/categories — filtrlar va har biridagi mahsulotlar soni */
async function getCategories(req, res) {
  const products = await Product.findAll({ where: { isActive: true }, attributes: ['category', 'tags'] });
  const categories = CATALOG_FILTERS.map((f) => {
    const count = products.filter((p) => {
      if (f.category) return p.category === f.category;
      if (f.tag) return Array.isArray(p.tags) && p.tags.includes(f.tag);
      return true;
    }).length;
    return { ...f, count };
  });
  res.json({ categories });
}

/** GET /api/stories */
async function getStories(req, res) {
  const stories = await Story.findAll({
    where: { isActive: true },
    order: [
      ['sortOrder', 'ASC'],
      ['id', 'ASC'],
    ],
  });
  res.json({ stories });
}

module.exports = {
  getProducts,
  getPopular,
  getOrderBump,
  getProductById,
  getCategories,
  getStories,
  CATALOG_FILTERS,
};
