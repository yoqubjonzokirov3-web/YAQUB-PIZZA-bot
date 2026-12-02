'use strict';

const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const toBool = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
};

const toList = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);

const env = process.env.NODE_ENV || 'development';
const isProduction = env === 'production';

const config = {
  env,
  isProduction,
  port: Number(process.env.PORT) || 4000,

  brand: {
    name: 'Yaqub Pizza',
    deliveryMinutes: 35,
    // Bo'sh bo'lsa mijozlarga "shu bot orqali yozing" deyiladi
    supportPhone: (process.env.SUPPORT_PHONE || '').trim(),
  },

  // Super Admin: shu Telegram ID bilan kirgan foydalanuvchi avtomatik `admin` rolini oladi
  adminTgId: String(process.env.ADMIN_TG_ID || '5795095215').trim(),

  bot: {
    token: (process.env.BOT_TOKEN || '').trim(),
    username: (process.env.BOT_USERNAME || '').replace(/^@/, '').trim(),
    webAppUrl: (process.env.WEBAPP_URL || '').trim().replace(/\/$/, ''),
    webhookDomain: (process.env.WEBHOOK_DOMAIN || '').trim().replace(/\/$/, ''),
    webhookPath: process.env.WEBHOOK_PATH || '/telegram/webhook',
    webhookSecret: (process.env.WEBHOOK_SECRET || '').trim(),
  },

  db: {
    url: (process.env.DATABASE_URL || '').trim(),
    ssl: toBool(process.env.DB_SSL, true),
    syncAlter: toBool(process.env.DB_SYNC_ALTER, false),
    // Ishga tushganda jadvallarni sinxronlash + seed. Vercel'da standart o'chiq (cold start tezligi uchun),
    // u yerda deploy'dan keyin `npm run setup:db` ishlatiladi.
    syncOnStart: toBool(process.env.DB_SYNC_ON_START, !process.env.VERCEL),
    logging: toBool(process.env.DB_LOGGING, false),
  },

  auth: {
    initDataMaxAgeSec: Number(process.env.INIT_DATA_MAX_AGE) || 86400,
    // Dev rejim: brauzerda Telegram'siz test qilish uchun (production'da hech qachon yoqilmaydi)
    allowDevAuth: !isProduction && toBool(process.env.ALLOW_DEV_AUTH, false),
    devUserId: (process.env.DEV_USER_ID || '').trim(),
  },

  cors: {
    origins: toList(process.env.CORS_ORIGINS),
  },

  // Yetkazib berish har doim BEPUL
  delivery: {
    fee: 0,
  },

  timezone: process.env.TIMEZONE || 'Asia/Tashkent',
  tzOffsetMinutes: Number(process.env.TZ_OFFSET_MINUTES ?? 300),

  // To'lov usullari (hozircha tashqi shlyuzga ulanmagan — faqat tanlangan usul saqlanadi)
  paymentMethods: {
    cash: 'Naqd pul',
    click_payme: 'Click / Payme / Paynet',
    stars: 'Telegram Stars',
  },

  orderStatuses: {
    accepted: 'Qabul qilindi',
    cooking: 'Pishmoqda 🔥',
    delivering: 'Kuryerda 🛵',
    delivered: 'Yetkazildi ✅',
    cancelled: 'Bekor qilindi ❌',
  },

  orderStatusFlow: ['accepted', 'cooking', 'delivering', 'delivered'],

  logDir: path.resolve(__dirname, '../../logs'),
};

config.validate = function validate() {
  const missing = [];
  if (!config.bot.token) missing.push('BOT_TOKEN');
  if (!config.db.url) missing.push('DATABASE_URL');
  return missing;
};

module.exports = config;
