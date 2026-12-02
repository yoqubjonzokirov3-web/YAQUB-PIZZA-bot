'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const config = require('../config/default');
const logger = require('../utils/logger');

// NeonDB SSL talab qiladi
const isServerless = Boolean(process.env.VERCEL);

const sequelize = new Sequelize(config.db.url || 'postgres://postgres:postgres@localhost:5432/yaqub_pizza', {
  dialect: 'postgres',
  // Vercel bundler `pg` ni dinamik require orqali topa olmasligi uchun aniq beramiz
  dialectModule: require('pg'),
  logging: config.db.logging ? (sql) => logger.debug(sql) : false,
  dialectOptions: config.db.ssl
    ? {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      }
    : {},
  // Serverless'da har bir instansiya uchun kam ulanish (Neon pooled URL tavsiya etiladi)
  pool: {
    max: Number(process.env.DB_POOL_MAX) || (isServerless ? 2 : 5),
    min: 0,
    acquire: 30000,
    idle: isServerless ? 5000 : 10000,
  },
});

// ---------- Modellar ----------
const User = require('../models/User')(sequelize, DataTypes);
const Product = require('../models/Product')(sequelize, DataTypes);
const Story = require('../models/Story')(sequelize, DataTypes);
const Order = require('../models/Order')(sequelize, DataTypes);
const Setting = require('../models/Setting')(sequelize, DataTypes);

// ---------- Bog'lanishlar ----------
User.hasMany(Order, { foreignKey: 'userId', as: 'orders', onDelete: 'CASCADE' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

/** Super Admin rolini kafolatlaydi (agar u allaqachon bazada bo'lsa) */
async function ensureAdminRole() {
  const [count] = await User.update({ role: 'admin' }, { where: { telegramId: config.adminTgId } });
  if (count > 0) logger.info(`👑 Super Admin (${config.adminTgId}) roli tasdiqlandi`);
}

/**
 * Bazaga ulanish. `sync: true` bo'lsa — jadvallarni sinxronlash va boshlang'ich ma'lumotlarni (seed) yuklash.
 * Serverless (Vercel) da har cold start'da sync qilinmaydi (bot va API tezroq javob berishi uchun) —
 * jadvallar deploy'dan keyin `npm run setup:db` bilan bir marta tayyorlanadi.
 */
async function connectDB({ sync = config.db.syncOnStart } = {}) {
  await sequelize.authenticate();
  logger.info('✅ PostgreSQL (NeonDB) ga ulanish muvaffaqiyatli');
  if (!sync) return;

  await sequelize.sync({ alter: config.db.syncAlter });
  await ensureColumns();
  logger.info(`✅ Jadvallar sinxronlandi${config.db.syncAlter ? ' (alter)' : ''}`);

  // seed.js connection.js ni talab qiladi, shuning uchun bu yerda kechiktirib chaqiramiz
  const { seedDatabase, PRODUCTS, STORIES } = require('./seed');
  const { applyRuTranslations } = require('./seed-ru');
  await seedDatabase({ Product, Story });
  await applyRuTranslations({ Product, Story }, { PRODUCTS, STORIES });

  await ensureAdminRole();
}

/**
 * sync() mavjud jadvalga yangi ustun qo'shmaydi (alter o'chiq) — keyinroq qo'shilgan
 * ustunlarni shu yerda xavfsiz (ADD COLUMN, ma'lumot o'chmaydi) qo'shamiz.
 */
async function ensureColumns() {
  const qi = sequelize.getQueryInterface();
  const additions = [
    [Product, 'translations'],
    [Story, 'translations'],
    [User, 'language'],
  ];
  for (const [model, column] of additions) {
    const table = model.getTableName();
    const existing = await qi.describeTable(table);
    if (!existing[column]) {
      const attr = model.rawAttributes[column];
      await qi.addColumn(table, column, { type: attr.type, allowNull: attr.allowNull, defaultValue: attr.defaultValue });
      logger.info(`➕ ${table}.${column} ustuni qo'shildi`);
    }
  }
}

module.exports = {
  sequelize,
  Sequelize,
  User,
  Product,
  Story,
  Order,
  Setting,
  connectDB,
};
