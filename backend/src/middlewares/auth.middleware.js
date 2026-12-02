'use strict';

const crypto = require('crypto');
const config = require('../config/default');
const logger = require('../utils/logger');
const { User } = require('../database/connection');

/**
 * Telegram Mini App initData ni HMAC-SHA256 orqali tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 *
 * @returns {{ ok: true, user: object, authDate: number } | { ok: false, error: string }}
 */
function verifyInitData(initData, botToken, maxAgeSec) {
  if (!initData || typeof initData !== 'string') return { ok: false, error: 'initData topilmadi' };

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return { ok: false, error: 'initData hash topilmadi' };
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(computedHash, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'initData imzosi noto\'g\'ri' };
  }

  const authDate = Number(params.get('auth_date'));
  if (!authDate) return { ok: false, error: 'auth_date topilmadi' };
  if (maxAgeSec > 0 && Date.now() / 1000 - authDate > maxAgeSec) {
    return { ok: false, error: 'Sessiya muddati tugagan. Mini App\'ni qayta oching' };
  }

  let user;
  try {
    user = JSON.parse(params.get('user') || 'null');
  } catch (err) {
    return { ok: false, error: 'initData user maydoni noto\'g\'ri' };
  }
  if (!user || !user.id) return { ok: false, error: 'initData da foydalanuvchi yo\'q' };

  return { ok: true, user, authDate };
}

function extractInitData(req) {
  const header = req.get('x-telegram-init-data');
  if (header) return header;
  const authorization = req.get('authorization') || '';
  if (authorization.toLowerCase().startsWith('tma ')) return authorization.slice(4).trim();
  return '';
}

/**
 * Majburiy autentifikatsiya: initData tekshiriladi, foydalanuvchi bazada yaratiladi/yangilanadi.
 * req.user — Sequelize User instansiyasi, req.tgUser — Telegram user obyekti
 */
async function authenticate(req, res, next) {
  try {
    const initData = extractInitData(req);
    let tgUser = null;

    if (initData) {
      const result = verifyInitData(initData, config.bot.token, config.auth.initDataMaxAgeSec);
      if (!result.ok) return res.status(401).json({ error: result.error });
      tgUser = result.user;
    } else if (config.auth.allowDevAuth) {
      // Faqat development: brauzerda Telegram'siz test qilish
      const devId = req.get('x-dev-user-id') || config.auth.devUserId;
      if (devId && /^\d+$/.test(devId)) {
        // Mavjud foydalanuvchining Telegram ma'lumotlarini soxta qiymatlar bilan qayta yozmaymiz
        const existing = await User.findOne({ where: { telegramId: String(devId) } });
        if (existing) {
          if (String(devId) === config.adminTgId && existing.role !== 'admin') await existing.update({ role: 'admin' });
          req.tgUser = { id: Number(devId) };
          req.user = existing;
          return next();
        }
        tgUser = { id: Number(devId), first_name: 'Dev', last_name: 'User', username: 'dev_user' };
      }
    }

    if (!tgUser) {
      return res.status(401).json({ error: 'Avtorizatsiyadan o\'tilmagan. Ilovani Telegram orqali oching' });
    }

    const user = await User.upsertFromTelegram(tgUser, { adminTgId: config.adminTgId });
    req.tgUser = tgUser;
    req.user = user;
    return next();
  } catch (err) {
    logger.error('Auth middleware xatosi:', err);
    return next(err);
  }
}

/** Faqat admin (role === 'admin' yoki telegramId === ADMIN_TG_ID) */
function requireAdmin(req, res, next) {
  const user = req.user;
  if (user && (user.role === 'admin' || String(user.telegramId) === config.adminTgId)) return next();
  return res.status(403).json({ error: 'Ruxsat yo\'q. Bu bo\'lim faqat admin uchun' });
}

module.exports = { authenticate, requireAdmin, verifyInitData };
