'use strict';

/**
 * Deploy'dan keyin bir marta ishga tushiriladi:
 *   - Telegram webhook → WEBHOOK_DOMAIN + WEBHOOK_PATH
 *   - Bot komandalari, tavsifi va "🍕 Menyu" (Mini App) tugmasi → WEBAPP_URL
 *
 * Foydalanish (backend papkasida):
 *   npm run setup:telegram
 * Kerakli o'zgaruvchilar (.env yoki muhitdan): BOT_TOKEN, WEBHOOK_DOMAIN, WEBAPP_URL, WEBHOOK_SECRET
 */

const config = require('../src/config/default');
const { bot, setupBotProfile, setWebhook } = require('../src/core/bot');

(async () => {
  if (!config.bot.token) throw new Error('BOT_TOKEN topilmadi');
  if (!/^https:\/\//i.test(config.bot.webhookDomain)) throw new Error('WEBHOOK_DOMAIN (backend HTTPS manzili) topilmadi');
  if (!/^https:\/\//i.test(config.bot.webAppUrl)) throw new Error('WEBAPP_URL (frontend HTTPS manzili) topilmadi');

  const me = await bot.telegram.getMe();
  console.log(`🤖 Bot: @${me.username} (${me.first_name})`);

  const url = await setWebhook();
  console.log(`🔗 Webhook o'rnatildi: ${url}`);

  // Admin tanlagan til bo'yicha uning "/" menyusi (baza ulanmasa — o'zbekcha)
  let adminLang = 'uz';
  try {
    const { User, sequelize } = require('../src/database/connection');
    const adminUser = await User.findOne({ where: { telegramId: config.adminTgId }, attributes: ['id', 'language'] });
    if (adminUser && adminUser.language === 'ru') adminLang = 'ru';
    await sequelize.close();
  } catch (err) {
    console.warn('⚠️  Admin tilini bazadan o\'qib bo\'lmadi, o\'zbekcha ishlatiladi:', err.message);
  }

  await setupBotProfile({ adminLang });
  console.log(`📱 Menyu tugmasi va komandalar o'rnatildi → ${config.bot.webAppUrl}`);

  const info = await bot.telegram.getWebhookInfo();
  console.log(`ℹ️  Webhook holati: url=${info.url}, kutilayotgan=${info.pending_update_count}${info.last_error_message ? `, oxirgi xato: ${info.last_error_message}` : ''}`);
  process.exit(0);
})().catch((err) => {
  console.error('❌ Xatolik:', err.message);
  process.exit(1);
});
