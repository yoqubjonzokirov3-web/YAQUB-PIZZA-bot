'use strict';

/**
 * Oddiy kalit-qiymat sozlamalari (masalan, bot xush kelibsiz rasmining Telegram file_id si).
 * Jadval `npm run setup:db` orqali yaratiladi. Jadval bo'lmasa ham ilova ishlayveradi.
 */
module.exports = (sequelize, DataTypes) => {
  const Setting = sequelize.define(
    'Setting',
    {
      key: {
        type: DataTypes.STRING(64),
        primaryKey: true,
      },
      value: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'settings',
      timestamps: true,
    }
  );

  /** Qiymatni o'qiydi; jadval yo'q yoki xato bo'lsa null qaytaradi */
  Setting.getValue = async function getValue(key) {
    try {
      const row = await Setting.findByPk(key);
      return row ? row.value : null;
    } catch (err) {
      return null;
    }
  };

  /** Qiymatni yozadi; xato bo'lsa jim o'tadi (sozlama — muhim emas, kesh xolos) */
  Setting.setValue = async function setValue(key, value) {
    try {
      await Setting.upsert({ key, value });
      return true;
    } catch (err) {
      return false;
    }
  };

  return Setting;
};
