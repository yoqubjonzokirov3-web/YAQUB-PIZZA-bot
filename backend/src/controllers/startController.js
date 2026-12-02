'use strict';

const { Op } = require('sequelize');
const config = require('../config/default');
const logger = require('../utils/logger');
const keyboards = require('../utils/keyboards');
const { User, Order, Setting } = require('../database/connection');
const { syncChatCommands } = require('../core/bot');
const { t, langOf, normalizeLang } = require('../i18n');
const { HttpError } = require('../utils/http');
const {
  escapeHtml,
  formatPrice,
  formatDateTime,
  normalizePhone,
  isValidPhone,
  parseLocation,
  startOfDay,
} = require('../utils/format');

const WELCOME_IMAGE = 'https://images.unsplash.com/photo-1579751626657-72bc17010498?w=1080&q=80&auto=format&fit=crop';

const upsertFromCtx = (ctx) => User.upsertFromTelegram(ctx.from, { adminTgId: config.adminTgId });

/* =====================================================================
 *  XUSH KELIBSIZ RASMI — Telegram file_id keshi
 *  URL orqali yuborilganda Telegram rasmni har safar yuklab oladi (sekin).
 *  Birinchi yuborishdan keyin file_id xotirada va `settings` jadvalida saqlanadi.
 * ===================================================================== */

const WELCOME_PHOTO_KEY = 'welcome_photo';
let welcomePhotoCache = null; // { url, fileId }

async function getWelcomePhotoId() {
  if (welcomePhotoCache && welcomePhotoCache.url === WELCOME_IMAGE) return welcomePhotoCache.fileId;
  const raw = await Setting.getValue(WELCOME_PHOTO_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.url === WELCOME_IMAGE && parsed.fileId) {
      welcomePhotoCache = parsed;
      return parsed.fileId;
    }
  } catch (err) {
    /* eski/buzilgan qiymat — e'tiborsiz */
  }
  return null;
}

async function rememberWelcomePhoto(message) {
  const sizes = message && Array.isArray(message.photo) ? message.photo : [];
  const fileId = sizes.length ? sizes[sizes.length - 1].file_id : null;
  if (!fileId) return;
  welcomePhotoCache = { url: WELCOME_IMAGE, fileId };
  await Setting.setValue(WELCOME_PHOTO_KEY, JSON.stringify(welcomePhotoCache));
}

/* =====================================================================
 *  TELEGRAM BOT HANDLERLARI (xabarlar foydalanuvchi tanlagan tilda: users.language)
 * ===================================================================== */

const MIN = config.brand.deliveryMinutes;

/** Foydalanuvchi tilini aniqlash uchun yengil so'rov (faqat language ustuni) */
async function langOfCtx(ctx) {
  const row = await User.findOne({ where: { telegramId: String(ctx.from.id) }, attributes: ['id', 'language'] }).catch(() => null);
  return langOf(row);
}

/**
 * Asosiy menyu: rasm + Mini App tugmasi
 * @param {Promise<string|null>} [photoIdPromise] — oldindan boshlangan file_id qidiruvi (parallel ishlashi uchun)
 */
async function sendMainMenu(ctx, user, photoIdPromise) {
  const lang = langOf(user);
  const caption = t(lang, 'menu.caption', { min: MIN });

  const markup = keyboards.openApp(t(lang, 'btn.openMenu'));
  const extra = { caption, parse_mode: 'HTML', ...markup };
  const cachedId = await (photoIdPromise || getWelcomePhotoId()).catch(() => null);

  let sent = false;
  if (cachedId) {
    try {
      await ctx.replyWithPhoto(cachedId, extra);
      sent = true;
    } catch (err) {
      logger.warn('Keshlangan rasm (file_id) yuborilmadi, URL orqali yuborilmoqda:', err.message);
      welcomePhotoCache = null;
    }
  }
  if (!sent) {
    try {
      const message = await ctx.replyWithPhoto(WELCOME_IMAGE, extra);
      await rememberWelcomePhoto(message);
    } catch (err) {
      logger.warn('Xush kelibsiz rasmi yuborilmadi, matn yuborilmoqda:', err.message);
      await ctx.replyWithHTML(caption, markup);
    }
  }

  if (user && user.role === 'admin') {
    await ctx.replyWithHTML(t(lang, 'menu.adminHint'), keyboards.adminPanel(lang));
  }
}

/**
 * /start — tilni aniqlash uchun bitta yengil so'rov (findOne), so'ng salom darhol yuboriladi;
 * yaratish/yangilash va rasm file_id qidiruvi parallel ketadi. Keyin: telefon so'rash yoki asosiy menyu.
 */
async function start(ctx) {
  const name = escapeHtml(ctx.from.first_name || ctx.from.username || '👋');
  const photoIdPromise = getWelcomePhotoId();
  photoIdPromise.catch(() => {});

  const found = await User.findOne({ where: { telegramId: String(ctx.from.id) } });
  const lang = langOf(found);

  const userPromise = User.upsertFromTelegram(ctx.from, { adminTgId: config.adminTgId, found });
  // Salom xabari xato bersa ham promise "unhandled" bo'lib qolmasin
  userPromise.catch(() => {});

  await ctx.replyWithHTML(t(lang, 'start.greeting', { name }), keyboards.mainReply(lang));

  const user = await userPromise;

  if (!user.phone) {
    await ctx.replyWithHTML(t(lang, 'start.askPhone', { min: MIN }), keyboards.requestContact(lang));
    return;
  }

  await sendMainMenu(ctx, user, photoIdPromise);
}

/** Kontakt qabul qilish (bot tugmasi yoki Mini App requestContact orqali) */
async function contact(ctx) {
  const shared = ctx.message && ctx.message.contact;
  if (!shared) return;

  if (shared.user_id && shared.user_id !== ctx.from.id) {
    const lang = await langOfCtx(ctx);
    await ctx.reply(t(lang, 'contact.notOwn'), keyboards.requestContact(lang));
    return;
  }

  const user = await upsertFromCtx(ctx);
  const lang = langOf(user);
  const isFirstTime = !user.phone && !user.isOnboarded;
  const phone = normalizePhone(shared.phone_number);
  await user.update({ phone });

  await ctx.replyWithHTML(t(lang, 'contact.saved', { phone: escapeHtml(phone) }), keyboards.mainReply(lang));

  if (isFirstTime) await sendMainMenu(ctx, user);
}

/** Lokatsiya qabul qilish — keyingi buyurtmada avtomatik qo'llanadi */
async function location(ctx) {
  const loc = ctx.message && ctx.message.location;
  const parsed = parseLocation(loc);
  if (!parsed) return;

  const user = await upsertFromCtx(ctx);
  const lang = langOf(user);
  await user.update({ location: parsed });

  await ctx.replyWithHTML(t(lang, 'location.saved'), keyboards.openApp(t(lang, 'btn.order'), '/cart'));
}

/** /menu */
async function menu(ctx) {
  const user = await upsertFromCtx(ctx);
  await sendMainMenu(ctx, user);
}

/** /help */
async function help(ctx) {
  const lang = await langOfCtx(ctx);
  const support = config.brand.supportPhone
    ? t(lang, 'help.supportPhone', { phone: escapeHtml(config.brand.supportPhone) })
    : t(lang, 'help.supportBot');
  await ctx.replyWithHTML(t(lang, 'help.text', { min: MIN, support }), keyboards.openApp(t(lang, 'btn.openMenu')));
}

/** /orders — oxirgi 5 ta buyurtma */
async function myOrders(ctx) {
  const user = await upsertFromCtx(ctx);
  const lang = langOf(user);
  const orders = await Order.findAll({
    where: { userId: user.id },
    order: [['createdAt', 'DESC']],
    limit: 5,
  });

  if (orders.length === 0) {
    await ctx.reply(t(lang, 'orders.empty'), keyboards.openApp(t(lang, 'btn.openMenu')));
    return;
  }

  const lines = orders.map(
    (o) =>
      `🧾 <b>#${o.id}</b> — ${formatPrice(o.totalPrice, lang)}\n` +
      `   ${escapeHtml(t(lang, `status.${o.status}`))} · ${formatDateTime(o.createdAt)}`
  );

  await ctx.replyWithHTML(`${t(lang, 'orders.title')}\n\n${lines.join('\n\n')}`, keyboards.trackOrder(lang));
}

/** /lang va "🌐 Til / Язык" tugmasi — til tanlash */
async function chooseLanguage(ctx) {
  await ctx.reply(t('uz', 'lang.choose'), keyboards.languagePicker());
}

/** lang:uz | lang:ru callback — tilni saqlash, klaviatura va "/" menyusini yangilash */
async function setLanguage(ctx) {
  const lang = normalizeLang(ctx.match && ctx.match[1]);
  const user = await upsertFromCtx(ctx);
  if (user.language !== lang) await user.update({ language: lang });

  await ctx.answerCbQuery('✅').catch(() => {});
  await ctx.deleteMessage().catch(() => {});
  await ctx.replyWithHTML(t(lang, 'lang.changed'), keyboards.mainReply(lang));
  await syncChatCommands(ctx.from.id, lang, user.role === 'admin');
}

/** /admin — tezkor statistika + admin panel tugmasi */
async function admin(ctx) {
  const user = await upsertFromCtx(ctx);
  const lang = langOf(user);
  if (user.role !== 'admin') {
    await ctx.reply(t(lang, 'admin.only'));
    return;
  }

  const todayStart = startOfDay();
  const notCancelled = { status: { [Op.ne]: 'cancelled' } };

  const [todayOrders, todayRevenue, activeOrders, usersCount] = await Promise.all([
    Order.count({ where: { ...notCancelled, createdAt: { [Op.gte]: todayStart } } }),
    Order.sum('totalPrice', { where: { ...notCancelled, createdAt: { [Op.gte]: todayStart } } }),
    Order.count({ where: { status: { [Op.in]: ['accepted', 'cooking', 'delivering'] } } }),
    User.count(),
  ]);

  await ctx.replyWithHTML(
    t(lang, 'admin.stats', {
      orders: todayOrders,
      revenue: formatPrice(todayRevenue || 0, lang),
      active: activeOrders,
      users: usersCount,
    }),
    keyboards.adminPanel(lang)
  );
}

/** Oddiy matnlar uchun javob */
async function fallbackText(ctx) {
  const lang = await langOfCtx(ctx);
  await ctx.reply(t(lang, 'fallback.text'), keyboards.openApp(t(lang, 'btn.openMenu')));
}

/** Foydalanuvchi botni bloklasa / blokdan chiqarsa */
async function chatMemberUpdate(ctx) {
  const update = ctx.myChatMember;
  if (!update || update.chat.type !== 'private') return;
  const status = update.new_chat_member && update.new_chat_member.status;
  const isBlocked = status === 'kicked';
  await User.update({ isBlocked }, { where: { telegramId: String(update.from.id) } });
}

/* =====================================================================
 *  MINI APP REST API — foydalanuvchi profili va onboarding
 * ===================================================================== */

/**
 * Frontend uchun foydalanuvchi + aksiya holati:
 * aksiya narxlari faqat birinchi buyurtmaga, bepul maxsus taklif — dastlabki BUMP_ORDER_LIMIT ta buyurtmaga.
 */
async function publicUser(user) {
  const orderCount = await Order.activeCountFor(user.id);
  return {
    ...user.toPublicJSON(),
    firstOrderPromo: orderCount === 0,
    orderBumpAvailable: orderCount < Order.BUMP_ORDER_LIMIT,
  };
}

/** GET /api/me */
async function getMe(req, res) {
  res.json({ user: await publicUser(req.user) });
}

function sanitizeAddresses(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, index) => {
      const address = String((item && item.address) || '').trim().slice(0, 500);
      if (!address) return null;
      return {
        id: String((item && item.id) || `${Date.now()}-${index}`).slice(0, 64),
        label: String((item && item.label) || 'Manzil').trim().slice(0, 40),
        address,
        location: parseLocation(item && item.location),
      };
    })
    .filter(Boolean)
    .slice(0, 10);
}

/** PATCH /api/me — ism, telefon, manzil(lar) */
async function updateMe(req, res) {
  const body = req.body || {};
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  const patch = {};

  if (has('fullName')) {
    const fullName = String(body.fullName || '').trim();
    if (!fullName) throw new HttpError(400, 'Ism bo\'sh bo\'lmasligi kerak');
    patch.fullName = fullName.slice(0, 255);
  }

  if (has('phone')) {
    if (body.phone) {
      const phone = normalizePhone(body.phone);
      if (!isValidPhone(phone)) throw new HttpError(400, 'Telefon raqam noto\'g\'ri formatda');
      patch.phone = phone;
    } else {
      patch.phone = null;
    }
  }

  if (has('address')) patch.address = String(body.address || '').trim().slice(0, 500) || null;
  if (has('location')) patch.location = parseLocation(body.location);
  if (has('addresses')) patch.addresses = sanitizeAddresses(body.addresses);

  // Mini App'dagi UZ/RU switch — bot xabarlari ham shu tilda keladi
  let languageChanged = false;
  if (has('language') && body.language) {
    const language = normalizeLang(body.language);
    if (language !== req.user.language) {
      patch.language = language;
      languageChanged = true;
    }
  }

  if (Object.keys(patch).length > 0) await req.user.update(patch);
  if (languageChanged) await syncChatCommands(req.user.telegramId, req.user.language, req.user.role === 'admin');
  res.json({ user: await publicUser(req.user) });
}

/** POST /api/me/onboarding — onboarding bir marta ko'rsatiladi */
async function completeOnboarding(req, res) {
  if (!req.user.isOnboarded) await req.user.update({ isOnboarded: true });
  res.json({ user: await publicUser(req.user) });
}

module.exports = {
  // bot
  start,
  contact,
  location,
  menu,
  help,
  myOrders,
  admin,
  fallbackText,
  chatMemberUpdate,
  chooseLanguage,
  setLanguage,
  sendMainMenu,
  // rest
  getMe,
  updateMe,
  completeOnboarding,
};
