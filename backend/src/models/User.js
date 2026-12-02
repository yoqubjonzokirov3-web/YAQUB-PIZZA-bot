'use strict';

/**
 * Foydalanuvchi modeli
 * telegramId, fullName, phone, address, role ('user' | 'admin'), isOnboarded
 */
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      telegramId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        unique: true,
      },
      fullName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        defaultValue: '',
      },
      username: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      // Asosiy (oxirgi ishlatilgan) yetkazib berish manzili
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // { lat, lng } — Telegram lokatsiya yoki Mini App'dan
      location: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      // Saqlangan manzillar: [{ id, label, address, location }]
      addresses: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      photoUrl: {
        type: DataTypes.STRING(512),
        allowNull: true,
      },
      languageCode: {
        type: DataTypes.STRING(8),
        allowNull: true,
      },
      role: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: 'user',
        validate: { isIn: [['user', 'admin']] },
      },
      isOnboarded: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      // Ilova va bot tili: 'uz' | 'ru' (Mini App'dagi UZ/RU switch yoki botdagi /lang). null — tanlanmagan (o'zbekcha)
      language: {
        type: DataTypes.STRING(2),
        allowNull: true,
        validate: { isIn: [['uz', 'ru']] },
      },
      // Foydalanuvchi botni bloklagan bo'lsa true
      isBlocked: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      lastSeenAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'users',
      timestamps: true,
    }
  );

  /**
   * Telegram foydalanuvchisi (bot `from` yoki initData `user`) bo'yicha topadi yoki yaratadi.
   * ADMIN_TG_ID ga teng bo'lsa avtomatik `admin` roli beriladi.
   */
  User.upsertFromTelegram = async function upsertFromTelegram(tg, { adminTgId, found } = {}) {
    if (!tg || !tg.id) throw new Error('Telegram foydalanuvchi ma\'lumoti topilmadi');

    const telegramId = String(tg.id);
    const fullName = ([tg.first_name, tg.last_name].filter(Boolean).join(' ').trim() || tg.username || 'Mijoz').slice(0, 255);
    const isAdmin = adminTgId && telegramId === String(adminTgId);

    // found: oldindan topilgan yozuv (null — bazada yo'q). Berilmasa — shu yerda qidiriladi
    let user = found !== undefined ? found : await User.findOne({ where: { telegramId } });

    if (!user) {
      try {
        user = await User.create({
          telegramId,
          fullName,
          username: tg.username || null,
          photoUrl: tg.photo_url || null,
          languageCode: tg.language_code || null,
          role: isAdmin ? 'admin' : 'user',
          lastSeenAt: new Date(),
        });
      } catch (err) {
        // Parallel so'rovlar bir vaqtda yaratmoqchi bo'lsa
        if (err.name === 'SequelizeUniqueConstraintError') {
          user = await User.findOne({ where: { telegramId } });
        } else {
          throw err;
        }
      }
      return user;
    }

    const patch = {};
    if (fullName && user.fullName !== fullName) patch.fullName = fullName;
    if ((tg.username || null) !== (user.username || null)) patch.username = tg.username || null;
    if (tg.photo_url && tg.photo_url !== user.photoUrl) patch.photoUrl = tg.photo_url;
    if (tg.language_code && tg.language_code !== user.languageCode) patch.languageCode = tg.language_code;
    if (isAdmin && user.role !== 'admin') patch.role = 'admin';
    if (user.isBlocked) patch.isBlocked = false;

    const lastSeen = user.lastSeenAt ? new Date(user.lastSeenAt).getTime() : 0;
    if (Date.now() - lastSeen > 10 * 60 * 1000) patch.lastSeenAt = new Date();

    if (Object.keys(patch).length > 0) await user.update(patch);
    return user;
  };

  /** Frontend uchun xavfsiz JSON */
  User.prototype.toPublicJSON = function toPublicJSON() {
    return {
      id: this.id,
      telegramId: String(this.telegramId),
      fullName: this.fullName,
      username: this.username,
      phone: this.phone,
      address: this.address,
      location: this.location,
      addresses: Array.isArray(this.addresses) ? this.addresses : [],
      photoUrl: this.photoUrl,
      role: this.role,
      isOnboarded: this.isOnboarded,
      language: this.language || null,
      createdAt: this.createdAt,
    };
  };

  return User;
};
