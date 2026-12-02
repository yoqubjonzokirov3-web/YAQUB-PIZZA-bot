'use strict';

const { message } = require('telegraf/filters');
const logger = require('../utils/logger');
const { allVariants } = require('../i18n');
const start = require('../controllers/startController');
const order = require('../controllers/orderController');

/**
 * Bot komandalari va callback handlerlarini ro'yxatdan o'tkazish
 * @param {import('telegraf').Telegraf} bot
 */
function registerBotRoutes(bot) {
  // Faqat shaxsiy chatlarda ishlaymiz (guruhlarda jim turadi)
  bot.use(async (ctx, next) => {
    if (ctx.chat && ctx.chat.type !== 'private' && !ctx.callbackQuery) return;
    await next();
  });

  /* ---------- Komandalar ---------- */
  bot.start(start.start);
  bot.help(start.help);
  bot.command('menu', start.menu);
  bot.command('orders', start.myOrders);
  bot.command('admin', start.admin);
  bot.command('lang', start.chooseLanguage);

  /* ---------- Kontakt va lokatsiya ---------- */
  bot.on(message('contact'), start.contact);
  bot.on(message('location'), start.location);

  /* ---------- Reply keyboard tugmalari (o'zbekcha va ruscha variantlar) ---------- */
  bot.hears(allVariants('kb.orders'), start.myOrders);
  bot.hears(allVariants('kb.help'), start.help);
  bot.hears(allVariants('kb.lang'), start.chooseLanguage);

  /* ---------- Til tanlash ---------- */
  bot.action(/^lang:(uz|ru)$/, start.setLanguage);

  /* ---------- Admin: buyurtma statusini o'zgartirish ---------- */
  bot.action(/^ord:(\d+):(accepted|cooking|delivering|delivered|cancelled)$/, order.handleStatusCallback);

  /* ---------- Foydalanuvchi botni bloklasa ---------- */
  bot.on('my_chat_member', start.chatMemberUpdate);

  /* ---------- Qolgan matnlar ---------- */
  bot.on(message('text'), start.fallbackText);

  /* ---------- Global xatoliklar ---------- */
  bot.catch((err, ctx) => {
    logger.error(`Bot xatosi (update ${ctx && ctx.update ? ctx.update.update_id : '?'}):`, err);
    if (ctx && ctx.chat && ctx.chat.type === 'private' && !ctx.callbackQuery) {
      ctx
        .reply("⚠️ Kechirasiz, xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring.\n⚠️ Извините, произошла ошибка. Попробуйте чуть позже.")
        .catch(() => {});
    }
  });
}

module.exports = registerBotRoutes;
