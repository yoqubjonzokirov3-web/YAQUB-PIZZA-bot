'use strict';

/**
 * Vercel serverless kirish nuqtasi.
 * Barcha so'rovlar (vercel.json → rewrites) shu funksiyaga keladi:
 *   /api/*              — Mini App REST API
 *   /telegram/webhook   — Telegram bot yangilanishlari
 */
const { app } = require('../src/app');

module.exports = app;
