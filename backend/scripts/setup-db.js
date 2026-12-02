'use strict';

/**
 * Ma'lumotlar bazasini tayyorlash: jadvallarni sinxronlash (yangi jadvallar yaratiladi),
 * bo'sh bo'lsa boshlang'ich ma'lumotlarni (seed) yuklash va Super Admin rolini tasdiqlash.
 *
 * Vercel'da har cold start'da sync qilinmaydi (bot va API tez javob berishi uchun),
 * shuning uchun modellar o'zgargan deploy'dan keyin bir marta ishga tushiring (backend papkasida):
 *   npm run setup:db
 */

const config = require('../src/config/default');
const logger = require('../src/utils/logger');
const db = require('../src/database/connection');

(async () => {
  if (!config.db.url) throw new Error('.env faylida DATABASE_URL ko\'rsatilmagan');
  await db.connectDB({ sync: true });
  logger.info('✅ Baza tayyor');
  await db.sequelize.close();
  process.exit(0);
})().catch((err) => {
  logger.error('❌ Bazani tayyorlashda xatolik:', err);
  process.exit(1);
});
