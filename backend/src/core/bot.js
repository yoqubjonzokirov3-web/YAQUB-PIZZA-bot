'use strict';

const { Telegraf } = require('telegraf');
const config = require('../config/default');
const logger = require('../utils/logger');
const { t } = require('../i18n');

/**
 * Telegram Bot instansiyasi (Telegraf).
 * Handlerlar src/routes/bot.routes.js da ro'yxatdan o'tkaziladi.
 */
const bot = new Telegraf(config.bot.token || 'BOT_TOKEN_NOT_SET', {
  handlerTimeout: 30000,
  // Webhook rejimida ham har bir javob alohida API so'rovi bo'lsin (xatolarni ushlash va natijani olish uchun)
  telegram: { webhookReply: false },
});

// Telegraf birinchi update'dan oldin getMe() chaqiradi — serverless'da bu har cold start'da
// /start javobini ~0.2–0.5 s kechiktiradi. Bot ID tokendan, username esa BOT_USERNAME dan olinadi.
const botIdFromToken = Number(String(config.bot.token).split(':')[0]);
if (config.bot.username && Number.isSafeInteger(botIdFromToken) && botIdFromToken > 0) {
  bot.botInfo = {
    id: botIdFromToken,
    is_bot: true,
    first_name: config.brand.name,
    username: config.bot.username,
    can_join_groups: false,
    can_read_all_group_messages: false,
    supports_inline_queries: false,
  };
}

/** Komandalar ro'yxati tanlangan tilda */
function commandsFor(lang = 'uz', isAdmin = false) {
  const list = ['start', 'menu', 'orders', 'help', 'lang'].map((command) => ({ command, description: t(lang, `cmd.${command}`) }));
  if (isAdmin) list.push({ command: 'admin', description: t(lang, 'cmd.admin') });
  return list;
}

const USER_COMMANDS = commandsFor('uz');

/**
 * Foydalanuvchi tilni almashtirganda uning chatidagi "/" menyusini ham shu tilga o'tkazadi.
 * O'zbekcha oddiy foydalanuvchi uchun chat-scope o'chiriladi (umumiy o'zbekcha ro'yxat ko'rinadi).
 */
async function syncChatCommands(chatId, lang, isAdmin) {
  const scope = { type: 'chat', chat_id: Number(chatId) };
  try {
    if (lang === 'uz' && !isAdmin) await bot.telegram.deleteMyCommands({ scope });
    else await bot.telegram.setMyCommands(commandsFor(lang, isAdmin), { scope });
  } catch (err) {
    logger.warn(`Chat (${chatId}) komandalarini yangilab bo'lmadi:`, err.message);
  }
}

/**
 * Bot profili: komandalar, tavsif va Mini App menyu tugmasi (WebApp button)
 */
async function setupBotProfile({ adminLang = 'uz' } = {}) {
  await bot.telegram.setMyCommands(USER_COMMANDS);

  try {
    await bot.telegram.setMyCommands(commandsFor(adminLang, true), {
      scope: { type: 'chat', chat_id: Number(config.adminTgId) },
    });
  } catch (err) {
    // Admin hali botga /start bosmagan bo'lsa "chat not found" qaytadi — bu normal holat
    logger.warn('Admin komandalarini o\'rnatib bo\'lmadi (admin botga /start bosishi kerak):', err.message);
  }

  try {
    await bot.telegram.setMyShortDescription('🍕 Yaqub Pizza — 35 daqiqada BEPUL yetkazib berish!');
    await bot.telegram.setMyDescription(
      "🍕 Yaqub Pizza — issiq va mazali pitsa 35 daqiqada eshigingizda!\n\n🚀 Yetkazib berish — BEPUL\n🔥 Issiq holda yetkazish kafolati\n\nBoshlash uchun /start bosing 👇"
    );
  } catch (err) {
    logger.warn('Bot tavsifini o\'rnatib bo\'lmadi:', err.message);
  }

  if (/^https:\/\//i.test(config.bot.webAppUrl)) {
    await bot.telegram.setChatMenuButton({
      menuButton: {
        type: 'web_app',
        text: '🍕 Menyu',
        web_app: { url: config.bot.webAppUrl },
      },
    });
    logger.info(`📱 Mini App menyu tugmasi o'rnatildi: ${config.bot.webAppUrl}`);
  } else {
    logger.warn('WEBAPP_URL ko\'rsatilmagan yoki https emas — Mini App tugmalari ko\'rinmaydi');
  }
}

/** Telegram'ga webhook manzilini o'rnatadi: WEBHOOK_DOMAIN + WEBHOOK_PATH */
async function setWebhook() {
  const url = `${config.bot.webhookDomain}${config.bot.webhookPath}`;
  await bot.telegram.setWebhook(url, {
    secret_token: config.bot.webhookSecret || undefined,
    drop_pending_updates: true,
    allowed_updates: ['message', 'callback_query', 'my_chat_member'],
  });
  return url;
}

/**
 * Botni ishga tushirish (faqat uzluksiz serverda — src/index.js).
 * WEBHOOK_DOMAIN berilgan bo'lsa — webhook (so'rovlarni src/app.js qabul qiladi), aks holda — long polling.
 * Vercel'da webhook `npm run setup:telegram` orqali bir marta o'rnatiladi.
 */
async function launchBot() {
  if (config.bot.webhookDomain) {
    const url = await setWebhook();
    logger.info(`🤖 Bot webhook rejimida: ${url}`);
    return 'webhook';
  }

  // Production (Vercel) webhook faol bo'lsa, lokal polling uni o'chirib yubormasligi kerak
  const info = await bot.telegram.getWebhookInfo().catch(() => null);
  if (info && info.url) {
    if (process.env.FORCE_POLLING !== 'true') {
      logger.warn(
        `⚠️ Webhook faol (${info.url}) — lokal long-polling ishga tushirilmadi, production bot ishlashda davom etadi. ` +
          'Lokal sinov uchun FORCE_POLLING=true qo\'ying (keyin `npm run setup:telegram` bilan webhookni qaytaring).'
      );
      return 'external-webhook';
    }
    await bot.telegram.deleteWebhook();
    logger.warn('FORCE_POLLING=true: webhook o\'chirildi, lokal polling yoqilmoqda');
  }

  // Telegraf 4.16+: launch() bot to'xtaguncha resolve bo'lmaydi, shuning uchun await qilmaymiz
  bot
    .launch({ dropPendingUpdates: true }, () => {
      logger.info(`🤖 Bot long-polling rejimida ishga tushdi${config.bot.username ? ` (@${config.bot.username})` : ''}`);
    })
    .catch((err) => {
      logger.error('❌ Botni ishga tushirib bo\'lmadi (BOT_TOKEN ni tekshiring):', err.message);
    });
  return 'polling';
}

function stopBot(reason) {
  try {
    bot.stop(reason);
  } catch (err) {
    // Webhook rejimida yoki bot ishga tushmagan bo'lsa "Bot is not running!" — e'tiborsiz qoldiramiz
  }
}

module.exports = { bot, setupBotProfile, launchBot, stopBot, setWebhook, syncChatCommands, commandsFor };
