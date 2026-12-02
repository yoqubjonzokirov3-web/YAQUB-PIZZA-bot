'use strict';

const config = require('../config/default');
const logger = require('../utils/logger');
const keyboards = require('../utils/keyboards');
const { bot } = require('../core/bot');
const { sequelize, Order, Product, User } = require('../database/connection');
const { HttpError } = require('../utils/http');
const { regularPriceFor, orderDiscount } = require('../utils/pricing');
const { t, langOf } = require('../i18n');
const {
  escapeHtml,
  formatPrice,
  formatDateTime,
  normalizePhone,
  isValidPhone,
  parseLocation,
} = require('../utils/format');

const MAX_LINES = 30;
const MAX_QTY = 50;

/** Mini App ruscha rejimda buyurtma tarixini ko'rsatishi uchun */
const ruName = (product) => (product.translations && product.translations.ru && product.translations.ru.name) || null;

/** Admin (ADMIN_TG_ID) tanlagan til — admin bot xabarlari shu tilda */
async function getAdminLang() {
  const adminUser = await User.findOne({ where: { telegramId: config.adminTgId }, attributes: ['id', 'language'] }).catch(() => null);
  return langOf(adminUser);
}

/* =====================================================================
 *  YORDAMCHI FUNKSIYALAR
 * ===================================================================== */

/**
 * Mijoz yuborgan savatchani bazadagi narxlar bo'yicha qayta hisoblaydi
 * (frontenddan kelgan narxga ishonilmaydi).
 * promo=true — aksiya narxlari (birinchi buyurtma), aks holda odatiy narx (chizilgan eski narx).
 */
async function buildOrderItems(rawItems, withBump, { promo = false, transaction } = {}) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw new HttpError(400, 'Savatcha bo\'sh');
  if (rawItems.length > MAX_LINES) throw new HttpError(400, `Bitta buyurtmada ko'pi bilan ${MAX_LINES} ta pozitsiya bo'lishi mumkin`);

  const ids = [...new Set(rawItems.map((item) => Number(item && item.productId)).filter(Number.isInteger))];
  const products = await Product.findAll({ where: { id: ids, isActive: true }, transaction });
  const byId = new Map(products.map((p) => [p.id, p]));
  const priceOf = (product, promoPrice) => {
    const regularPrice = regularPriceFor(product, promoPrice);
    return { price: promo ? promoPrice : regularPrice, regularPrice };
  };

  const items = [];
  for (const raw of rawItems) {
    const product = byId.get(Number(raw && raw.productId));
    if (!product) throw new HttpError(400, `Mahsulot topilmadi yoki sotuvda yo'q (#${raw && raw.productId})`);

    const quantity = Math.min(Math.max(Math.round(Number(raw.quantity) || 1), 1), MAX_QTY);
    let size = null;
    let basePrice = Number(product.price);

    const sizes = Array.isArray(product.sizes) ? product.sizes : [];
    if (sizes.length > 0) {
      let selected = null;
      if (raw.size !== undefined && raw.size !== null && raw.size !== '') {
        selected = sizes.find((s) => Number(s.size) === Number(raw.size));
        if (!selected) throw new HttpError(400, `"${product.name}" uchun ${raw.size} sm o'lcham mavjud emas`);
      } else {
        selected = sizes.find((s) => Number(s.price) === Number(product.price)) || sizes[0];
      }
      size = Number(selected.size);
      basePrice = Number(selected.price);
    }
    const { price, regularPrice } = priceOf(product, basePrice);

    // Bir xil mahsulot + o'lcham bo'lsa birlashtiramiz
    const existing = items.find((i) => i.productId === product.id && i.size === size && !i.isBump);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, MAX_QTY);
      existing.total = existing.price * existing.quantity;
    } else {
      items.push({
        productId: product.id,
        name: product.name,
        nameRu: ruName(product),
        image: product.image,
        category: product.category,
        size,
        price,
        regularPrice,
        quantity,
        total: price * quantity,
      });
    }
  }

  if (withBump) {
    const bump = await Product.findOne({
      where: { isActive: true, isOrderBump: true },
      order: [
        ['sortOrder', 'ASC'],
        ['id', 'ASC'],
      ],
      transaction,
    });
    if (bump) {
      // Maxsus taklif — BEPUL (birinchi buyurtma aksiyasi chegirmasiga qo'shilmasligi uchun regularPrice ham 0)
      items.push({
        productId: bump.id,
        name: bump.name,
        nameRu: ruName(bump),
        image: bump.image,
        category: bump.category,
        size: null,
        price: 0,
        regularPrice: 0,
        quantity: 1,
        total: 0,
        isBump: true,
      });
    }
  }

  return items;
}

/** Admin uchun buyurtma matni (Telegram HTML), admin tanlagan tilda */
function buildOrderText(order, user, { isNew = false, lang = 'uz' } = {}) {
  const items = Array.isArray(order.items) ? order.items : [];
  const price = (value) => formatPrice(value, lang);
  const itemLines = items.map((item) => {
    const size = item.size ? ` (${item.size} ${t(lang, 'cm')})` : '';
    const bump = item.isBump ? ' 🎁' : '';
    const name = lang === 'ru' && item.nameRu ? item.nameRu : item.name;
    const total = item.isBump && Number(item.total) === 0 ? t(lang, 'adm.itemFree') : price(item.total);
    return `• ${escapeHtml(name)}${size} × ${item.quantity} = <b>${total}</b>${bump}`;
  });

  const customerName = (user && user.fullName) || order.customerName || t(lang, 'adm.customerDefault');
  const username = user && user.username ? ` (@${escapeHtml(user.username)})` : '';
  const delivery = Number(order.deliveryFee) > 0 ? price(order.deliveryFee) : t(lang, 'adm.deliveryFree');

  const lines = [
    t(lang, isNew ? 'adm.newOrder' : 'adm.order', { id: order.id }),
    `🕒 ${formatDateTime(order.createdAt)}`,
    '',
    `${t(lang, 'adm.customer')} ${escapeHtml(customerName)}${username}`,
    `${t(lang, 'adm.phone')} ${escapeHtml(order.phone)}`,
    `${t(lang, 'adm.address')} ${escapeHtml(order.address)}`,
  ];

  if (order.location && order.location.lat !== undefined) {
    lines.push(`${t(lang, 'adm.coords')} <code>${order.location.lat}, ${order.location.lng}</code>`);
  }
  if (order.comment) lines.push(`${t(lang, 'adm.comment')} ${escapeHtml(order.comment)}`);
  lines.push(`${t(lang, 'adm.payment')} ${escapeHtml(t(lang, `pay.${order.paymentMethod}`))}`);

  lines.push('', t(lang, 'adm.items'), ...itemLines, '');
  lines.push(t(lang, 'adm.subtotal', { price: price(order.subtotal) }));
  const discount = orderDiscount(items);
  if (discount > 0) lines.push(t(lang, 'adm.promo', { price: price(discount) }));
  lines.push(t(lang, 'adm.delivery', { value: delivery }));
  lines.push(t(lang, 'adm.total', { price: price(order.totalPrice) }));
  lines.push('', `${t(lang, 'adm.status')} ${escapeHtml(t(lang, `status.${order.status}`))}`);

  return lines.join('\n');
}

/** Mijozga status xabari — mijoz tanlagan tilda */
function userStatusText(order, lang = 'uz') {
  if (!Order.STATUSES.includes(order.status)) return null;
  const contact = config.brand.supportPhone
    ? t(lang, 'contact.phone', { phone: escapeHtml(config.brand.supportPhone) })
    : t(lang, 'contact.bot');
  return t(lang, `statusMsg.${order.status}`, { id: order.id, contact });
}

/** Yangi buyurtma: Super Admin (5795095215) ga tafsilotlar + status tugmalari, mijozga tasdiq (parallel) */
async function notifyNewOrder(order, user) {
  await Promise.all([notifyAdminNewOrder(order, user), notifyCustomerNewOrder(order, user)]);
}

async function notifyAdminNewOrder(order, user) {
  try {
    const lang = await getAdminLang();
    const message = await bot.telegram.sendMessage(config.adminTgId, buildOrderText(order, user, { isNew: true, lang }), {
      parse_mode: 'HTML',
      ...keyboards.orderAdmin(order, lang),
    });
    await order.update({ adminMessageId: message.message_id });

    if (order.location && order.location.lat !== undefined) {
      await bot.telegram
        .sendLocation(config.adminTgId, order.location.lat, order.location.lng, {
          reply_parameters: { message_id: message.message_id },
        })
        .catch((err) => logger.warn('Adminga lokatsiya yuborilmadi:', err.message));
    }
  } catch (err) {
    logger.error(`❌ Adminga (${config.adminTgId}) yangi buyurtma #${order.id} xabari yuborilmadi:`, err.message);
  }
}

async function notifyCustomerNewOrder(order, user) {
  if (user && user.telegramId && !user.isBlocked) {
    const lang = langOf(user);
    const discount = orderDiscount(order.items);
    const lines = [userStatusText(order, lang), '', t(lang, 'order.total', { price: formatPrice(order.totalPrice, lang) })];
    if (discount > 0) lines.push(t(lang, 'order.promo', { price: formatPrice(discount, lang) }));
    lines.push(t(lang, 'order.deliveryFree'), t(lang, 'order.eta', { min: config.brand.deliveryMinutes }));
    try {
      await bot.telegram.sendMessage(String(user.telegramId), lines.join('\n'), {
        parse_mode: 'HTML',
        ...keyboards.trackOrder(lang),
      });
    } catch (err) {
      logger.warn(`Mijozga (${user.telegramId}) tasdiq xabari yuborilmadi:`, err.message);
    }
  }
}

/** Admin xabarini yangi status bilan tahrirlash */
async function refreshAdminMessage(order, user) {
  if (!order.adminMessageId) return;
  try {
    const lang = await getAdminLang();
    await bot.telegram.editMessageText(config.adminTgId, order.adminMessageId, undefined, buildOrderText(order, user, { lang }), {
      parse_mode: 'HTML',
      ...keyboards.orderAdmin(order, lang),
    });
  } catch (err) {
    if (!String(err.message).includes('message is not modified')) {
      logger.warn(`Admin xabarini (#${order.id}) tahrirlab bo'lmadi:`, err.message);
    }
  }
}

/**
 * Buyurtma statusini o'zgartirish (bot callback va admin panel uchun umumiy servis).
 * Mijozga xabar yuboradi va admin xabarini yangilaydi.
 */
async function changeOrderStatus(orderId, status) {
  if (!Order.STATUSES.includes(status)) throw new HttpError(400, 'Noto\'g\'ri status');

  const order = await Order.findByPk(orderId, { include: [{ model: User, as: 'user' }] });
  if (!order) throw new HttpError(404, 'Buyurtma topilmadi');
  if (order.status === status) return { order, changed: false };

  const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
  history.push({ status, at: new Date().toISOString() });

  const patch = { status, statusHistory: history };
  if (status === 'delivered' && order.paymentMethod === 'cash') patch.paymentStatus = 'paid';
  await order.update(patch);

  const user = order.user;
  if (user && !user.isBlocked) {
    const lang = langOf(user);
    const text = userStatusText(order, lang);
    if (text) {
      try {
        await bot.telegram.sendMessage(String(user.telegramId), text, {
          parse_mode: 'HTML',
          ...(status === 'delivered' || status === 'cancelled'
            ? keyboards.openApp(t(lang, 'btn.orderAgain'))
            : keyboards.trackOrder(lang)),
        });
      } catch (err) {
        logger.warn(`Mijozga (${user.telegramId}) status xabari yuborilmadi:`, err.message);
      }
    }
  }

  await refreshAdminMessage(order, user);
  logger.info(`📌 Buyurtma #${order.id} statusi: ${status}`);
  return { order, changed: true };
}

/* =====================================================================
 *  REST API
 * ===================================================================== */

/** POST /api/orders — buyurtma yaratish */
async function createOrder(req, res) {
  const body = req.body || {};
  const user = req.user;

  const phone = normalizePhone(body.phone || user.phone);
  if (!isValidPhone(phone)) throw new HttpError(400, 'Telefon raqamni to\'g\'ri kiriting (masalan: +998 90 123 45 67)');

  const address = String(body.address || '').trim();
  if (address.length < 3) throw new HttpError(400, 'Yetkazib berish manzilini kiriting');

  const paymentMethod = String(body.paymentMethod || 'cash');
  if (!Order.PAYMENT_METHODS.includes(paymentMethod)) throw new HttpError(400, 'To\'lov usuli noto\'g\'ri');

  const location = parseLocation(body.location);
  const comment = String(body.comment || '').trim().slice(0, 500) || null;

  // Tranzaksiya + foydalanuvchi qatorini qulflash: bir vaqtda yuborilgan ikki buyurtma
  // ikkalasi ham "birinchi buyurtma" aksiyasini (yoki ortiqcha bepul taklifni) ololmasligi uchun.
  const order = await sequelize.transaction(async (transaction) => {
    await User.findByPk(user.id, { transaction, lock: transaction.LOCK.UPDATE });
    const previousOrders = await Order.activeCountFor(user.id, { transaction });
    const promo = previousOrders === 0;
    // Bepul maxsus taklif faqat dastlabki BUMP_ORDER_LIMIT ta buyurtmada
    const orderBump = Boolean(body.orderBump) && previousOrders < Order.BUMP_ORDER_LIMIT;

    const items = await buildOrderItems(body.items, orderBump, { promo, transaction });
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const deliveryFee = config.delivery.fee; // 0 — BEPUL
    const totalPrice = subtotal + deliveryFee;

    return Order.create(
      {
        userId: user.id,
        items,
        subtotal,
        deliveryFee,
        totalPrice,
        customerName: user.fullName,
        phone,
        address: address.slice(0, 500),
        location,
        comment,
        paymentMethod,
        paymentStatus: 'pending',
        status: 'accepted',
        statusHistory: [{ status: 'accepted', at: new Date().toISOString() }],
        orderBump,
      },
      { transaction }
    );
  });

  // Keyingi buyurtmalar uchun telefon va manzilni eslab qolamiz
  const profilePatch = {};
  if (!user.phone) profilePatch.phone = phone;
  if (user.address !== order.address) profilePatch.address = order.address;
  if (location) profilePatch.location = location;
  if (Object.keys(profilePatch).length > 0) await user.update(profilePatch);

  // Bildirishnomalar javobdan OLDIN yuboriladi: serverless (Vercel) funksiya javobdan keyin to'xtatilishi mumkin.
  // notifyNewOrder ichida barcha xatolar ushlanadi — buyurtma baribir yaratilgan bo'ladi.
  await notifyNewOrder(order, user).catch((err) => logger.error('notifyNewOrder xatosi:', err));

  res.status(201).json({ order });
}

/** GET /api/orders/my — foydalanuvchining buyurtmalari */
async function getMyOrders(req, res) {
  const orders = await Order.findAll({
    where: { userId: req.user.id },
    order: [['createdAt', 'DESC']],
    limit: 30,
  });
  res.json({ orders });
}

/** GET /api/orders/:id — bitta buyurtma (faqat egasi yoki admin) */
async function getOrderById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Noto\'g\'ri ID');

  const order = await Order.findByPk(id);
  if (!order) throw new HttpError(404, 'Buyurtma topilmadi');

  const isOwner = order.userId === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw new HttpError(404, 'Buyurtma topilmadi');

  res.json({ order });
}

/* =====================================================================
 *  BOT CALLBACK — admin status tugmalari: ord:<id>:<status>
 * ===================================================================== */

async function handleStatusCallback(ctx) {
  const clicker = await User.findOne({ where: { telegramId: String(ctx.from.id) } });
  const lang = langOf(clicker);
  if (String(ctx.from.id) !== config.adminTgId && (!clicker || clicker.role !== 'admin')) {
    await ctx.answerCbQuery(t(lang, 'adm.noAccess'), { show_alert: true });
    return;
  }

  const [, orderIdRaw, status] = ctx.match;
  try {
    const { order, changed } = await changeOrderStatus(Number(orderIdRaw), status);
    await ctx.answerCbQuery(
      changed
        ? t(lang, 'adm.statusChanged', { id: order.id, status: t(lang, `status.${status}`) })
        : t(lang, 'adm.statusSame', { id: order.id })
    );

    // Agar callback boshqa xabardan kelgan bo'lsa (adminMessageId saqlanmagan), shu xabarni yangilaymiz
    const callbackMessageId = ctx.callbackQuery.message && ctx.callbackQuery.message.message_id;
    if (changed && callbackMessageId && callbackMessageId !== order.adminMessageId) {
      await ctx
        .editMessageText(buildOrderText(order, order.user, { lang }), { parse_mode: 'HTML', ...keyboards.orderAdmin(order, lang) })
        .catch(() => {});
    }
  } catch (err) {
    logger.error('Status callback xatosi:', err);
    await ctx.answerCbQuery(`❌ ${err.message || 'Xatolik'}`, { show_alert: true }).catch(() => {});
  }
}

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  changeOrderStatus,
  handleStatusCallback,
  buildOrderText,
  notifyNewOrder,
};
