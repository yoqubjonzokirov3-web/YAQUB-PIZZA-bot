'use strict';

/**
 * Lokal yoki VPS'da uzluksiz ishlovchi server: Express + Telegram bot.
 * Vercel'da bu fayl ishlatilmaydi — u yerda api/index.js (serverless) ishlaydi.
 */

const config = require('./config/default');
const logger = require('./utils/logger');
const { sequelize } = require('./database/connection');
const { setupBotProfile, launchBot, stopBot } = require('./core/bot');
const { app, ensureReady } = require('./app');

async function bootstrap() {
  const missing = config.validate();
  if (missing.length > 0) {
    logger.error(`❌ backend/.env faylida quyidagilar to'ldirilmagan: ${missing.join(', ')}`);
    process.exit(1);
  }

  // 1) Ma'lumotlar bazasi (jadvallar + seed)
  await ensureReady();

  // 2) HTTP server
  const server = app.listen(config.port, () => {
    logger.info(`🚀 Yaqub Pizza API ishga tushdi: http://localhost:${config.port}`);
  });

  // 3) Telegram bot: WEBHOOK_DOMAIN bo'lsa webhook, aks holda long polling
  await launchBot();
  setupBotProfile().catch((err) => logger.warn('Bot profilini sozlashda xatolik:', err.message));

  // 4) To'xtatish
  const shutdown = (signal) => {
    logger.info(`${signal} qabul qilindi, server to'xtatilmoqda...`);
    stopBot(signal);
    server.close(async () => {
      await sequelize.close().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => logger.error('Unhandled Rejection:', reason));
process.on('uncaughtException', (err) => logger.error('Uncaught Exception:', err));

bootstrap().catch((err) => {
  logger.error('❌ Serverni ishga tushirib bo\'lmadi:', err);
  process.exit(1);
});
