'use strict';

const STORY_TYPES = ['promo', 'combo', 'review', 'news'];

/**
 * Story modeli: aksiyalar, kombo setlar, mijozlar sharhlari va yangiliklar
 * slides: [{ image, title, text }]
 */
module.exports = (sequelize, DataTypes) => {
  const Story = sequelize.define(
    'Story',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(80),
        allowNull: false,
        validate: { notEmpty: true },
      },
      type: {
        type: DataTypes.STRING(16),
        allowNull: false,
        defaultValue: 'promo',
        validate: { isIn: [STORY_TYPES] },
      },
      // Dumaloq avatar rasmi
      cover: {
        type: DataTypes.STRING(1024),
        allowNull: false,
      },
      slides: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      // Story ichidagi CTA tugma (ixtiyoriy)
      buttonText: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      // Mini App ichidagi yo'l ("/catalog") yoki tashqi https havola
      buttonLink: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      // { ru: { title, buttonText, slides: [{ title, text }] } } — slaydlar tartibi asosiylari bilan bir xil
      translations: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
    },
    {
      tableName: 'stories',
      timestamps: true,
    }
  );

  Story.TYPES = STORY_TYPES;

  return Story;
};
