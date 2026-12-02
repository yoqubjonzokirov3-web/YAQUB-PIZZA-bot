'use strict';

/**
 * Express ilovasi (server va Vercel serverless uchun umumiy).
 * - Lokal / VPS: src/index.js uni app.listen() bilan ishga tushiradi
 * - Vercel: api/index.js uni serverless funksiya sifatida eksport qiladi
 */

const express = require('express');
const cors = require('cors');
const config = require('./config/default');
const logger = require('./utils/logger');
const { connectDB } = require('./database/connection');
const { bot } = require('./core/bot');
const registerBotRoutes = require('./routes/bot.routes');
const apiRoutes = require('./routes/api.routes');

// Bot handlerlari bir marta ro'yxatdan o'tadi
registerBotRoutes(bot);

/* ---------- Bazani bir marta tayyorlash (har cold start'da) ---------- */
let readyPromise = null;

function ensureReady() {
  if (!readyPromise) {
    const missing = config.validate();
    if (missing.length > 0) {
      return Promise.reject(new Error(`Muhit o'zgaruvchilari yetishmayapti: ${missing.join(', ')}`));
    }
    readyPromise = connectDB().catch((err) => {
      readyPromise = null; // keyingi so'rovda qayta urinib ko'riladi
      throw err;
    });
  }
  return readyPromise;
}

function buildCorsOptions() {
  const allowed = config.cors.origins;
  return {
    origin(origin, callback) {
      // Telegram WebView, curl va server-to-server so'rovlarda origin bo'lmasligi mumkin
      if (!origin || allowed.length === 0 || allowed.includes(origin.replace(/\/$/, ''))) return callback(null, true);
      return callback(new Error(`CORS: ${origin} manbasiga ruxsat yo'q`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-telegram-init-data', 'x-dev-user-id'],
    maxAge: 86400,
  };
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(cors(buildCorsOptions()));

app.get('/', (req, res) => res.json({ name: 'Yaqub Pizza API', status: 'ok', health: '/api/health' }));

// Telegram webhook (JSON parserdan oldin). Yo'l: WEBHOOK_PATH (standart /telegram/webhook)
// Noto'g'ri secret yoki boshqa yo'l → keyingi middleware.
// ensureReady() ni KUTMAYDI: baza birinchi so'rovda o'zi ulanadi, /start salomi esa bazasiz darhol yuboriladi.
const telegramWebhook = bot.webhookCallback(config.bot.webhookPath, {
  secretToken: config.bot.webhookSecret || undefined,
});

app.use((req, res, next) => {
  Promise.resolve(telegramWebhook(req, res, next)).catch((err) => {
    logger.error('Telegram webhook xatosi:', err);
    // getMe muvaffaqiyatsiz bo'lsa Telegraf rad etilgan promise'ni keshlaydi — keyingi update'da qayta urinsin
    if (!bot.botInfo) bot.botInfoCall = undefined;
    // 500 → Telegram update'ni keyinroq qayta yuboradi
    if (!res.headersSent) res.status(500).end();
  });
});

// REST API so'rovlaridan oldin baza tayyor bo'lishini kafolatlaymiz
app.use(async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    logger.error('Ishga tushirish xatosi:', err);
    res.status(503).json({ error: 'Server hozircha tayyor emas. Birozdan so\'ng qayta urinib ko\'ring' });
  }
});

app.use(express.json({ limit: '1mb' }));

// So'rovlar logi
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.path === '/api/health') return;
    const line = `${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - startedAt}ms)`;
    if (res.statusCode >= 500) logger.error(line);
    else if (res.statusCode >= 400) logger.warn(line);
    else logger.debug(line);
  });
  next();
});

app.use('/api', apiRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: 'Topilmadi' }));

// Xatoliklar
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Server xatosi';

  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    status = 400;
    message = err.errors && err.errors.length ? err.errors.map((e) => e.message).join('. ') : message;
  }
  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'So\'rov tanasi (JSON) noto\'g\'ri';
  }
  if (String(message).startsWith('CORS:')) status = 403;

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl}:`, err);
  res.status(status).json({ error: status >= 500 && config.isProduction ? 'Server xatosi' : message });
});

module.exports = { app, ensureReady };
