'use strict';

const CATEGORIES = ['pizza', 'combo', 'snack', 'drink'];
const TAGS = ['bestseller', 'meat', 'cheese', 'spicy', 'vegetarian'];

/**
 * Mahsulot modeli: pitsalar, kombo, sneklar va ichimliklar
 * name, description, oldPrice, price, category, image, ingredients, isOrderBump
 */
module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define(
    'Product',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
        validate: { notEmpty: true },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: '',
      },
      // Chizilgan eski narx (so'm). Asosiy (o'rta) o'lcham uchun
      oldPrice: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      // Yangi narx (so'm). Pitsalarda — o'rta (30 sm) o'lcham narxi
      price: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 0 },
      },
      category: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'pizza',
        validate: { isIn: [CATEGORIES] },
      },
      // Filtrlar uchun teglar: bestseller | meat | cheese | spicy | vegetarian
      tags: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      image: {
        type: DataTypes.STRING(1024),
        allowNull: false,
        defaultValue: '',
      },
      ingredients: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      // Afzalliklari (bullet-pointlar)
      benefits: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      // O'lchamlar: [{ size: 25, price: 68000 }, { size: 30, price: 85000 }, { size: 35, price: 106000 }]
      sizes: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      // Hajm / og'irlik: "1.5 L", "150 g", "8 dona"
      weight: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      rating: {
        type: DataTypes.FLOAT,
        allowNull: false,
        defaultValue: 4.8,
      },
      isPopular: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      // Savatchada "Order Bump" sifatida taklif qilinadigan mahsulot (masalan Pepsi 1.5L)
      isOrderBump: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      // Boshqa tillardagi matnlar: { ru: { name, description, ingredients, benefits, weight } }
      // Bo'sh maydon bo'lsa Mini App o'zbekchasini ko'rsatadi
      translations: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
    },
    {
      tableName: 'products',
      timestamps: true,
      indexes: [{ fields: ['category'] }, { fields: ['isActive'] }],
    }
  );

  Product.CATEGORIES = CATEGORIES;
  Product.TAGS = TAGS;

  return Product;
};
