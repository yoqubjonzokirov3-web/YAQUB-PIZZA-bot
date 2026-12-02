'use strict';

const { Op } = require('sequelize');

// Yangi buyurtmalar uchun ruxsat etilgan to'lov usullari
const PAYMENT_METHODS = ['cash', 'click_payme', 'stars'];
// Eski buyurtmalarda saqlanib qolgan usullar (masalan 'crypto') — ular ham valid bo'lib qoladi
const STORED_PAYMENT_METHODS = [...PAYMENT_METHODS, 'crypto'];
const ORDER_STATUSES = ['accepted', 'cooking', 'delivering', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'refunded'];

/**
 * Buyurtma modeli
 * userId, items, totalPrice, deliveryFee: 0, address, location, paymentMethod, status
 *
 * items: [{ productId, name, image, size, price, quantity, total, isBump }]
 */
module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define(
    'Order',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      items: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      subtotal: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      // Yetkazib berish har doim bepul
      deliveryFee: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      totalPrice: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      customerName: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(32),
        allowNull: false,
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      // { lat, lng }
      location: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      comment: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      paymentMethod: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'cash',
        validate: { isIn: [STORED_PAYMENT_METHODS] },
      },
      // Kelajakda to'lov shlyuzi ulanganda ishlatiladi
      paymentStatus: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: 'pending',
        validate: { isIn: [PAYMENT_STATUSES] },
      },
      status: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: 'accepted',
        validate: { isIn: [ORDER_STATUSES] },
      },
      // [{ status, at }]
      statusHistory: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      orderBump: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      // Adminga yuborilgan bot xabari ID si (status o'zgarganda tahrirlash uchun)
      adminMessageId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: 'orders',
      timestamps: true,
      indexes: [{ fields: ['userId'] }, { fields: ['status'] }, { fields: ['createdAt'] }],
    }
  );

  Order.PAYMENT_METHODS = PAYMENT_METHODS;
  Order.STATUSES = ORDER_STATUSES;
  Order.PAYMENT_STATUSES = PAYMENT_STATUSES;

  /**
   * Savatchadagi "Maxsus taklif" (bepul Order Bump) faqat mijozning dastlabki shuncha buyurtmasiga amal qiladi.
   */
  Order.BUMP_ORDER_LIMIT = 3;

  /** Mijozning bekor qilinmagan buyurtmalari soni (aksiya va maxsus taklif shu bo'yicha hisoblanadi) */
  Order.activeCountFor = function activeCountFor(userId, { transaction } = {}) {
    return Order.count({
      where: { userId, status: { [Op.ne]: 'cancelled' } },
      transaction,
    });
  };

  /**
   * Aksiya faqat birinchi buyurtmaga: mijozda bekor qilinmagan buyurtma bo'lmasa — true.
   * (Birinchi buyurtmasi bekor qilingan mijoz aksiyani qayta ishlatishi mumkin.)
   */
  Order.isFirstOrderFor = async function isFirstOrderFor(userId, { transaction } = {}) {
    return (await Order.activeCountFor(userId, { transaction })) === 0;
  };

  return Order;
};
