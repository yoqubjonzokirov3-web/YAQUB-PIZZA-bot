'use strict';

const { Markup } = require('telegraf');
const config = require('../config/default');
const { t } = require('../i18n');

/** Admin xabaridagi status tugmalari */
const STATUS_BUTTONS = ['cooking', 'delivering', 'delivered', 'cancelled'];

/** Yandex Maps havolasi (O'zbekistonda Google'dan aniqroq). pt=uzunlik,kenglik */
function yandexMapsUrl(lat, lng) {
  return `https://yandex.uz/maps/?pt=${lng},${lat}&z=17&l=map`;
}

/** Mini App URL (faqat https bo'lsa — Telegram talabi) */
function webAppUrl(pathname = '') {
  const base = config.bot.webAppUrl;
  if (!base || !/^https:\/\//i.test(base)) return null;
  return `${base}${pathname}`;
}

/** Telefon raqamni so'rash (Reply keyboard) */
function requestContact(lang = 'uz') {
  return Markup.keyboard([[Markup.button.contactRequest(t(lang, 'kb.phone'))]])
    .resize()
    .oneTime();
}

/** Asosiy pastki menyu (Reply keyboard) */
function mainReply(lang = 'uz') {
  return Markup.keyboard([
    [Markup.button.locationRequest(t(lang, 'kb.location')), Markup.button.text(t(lang, 'kb.orders'))],
    [Markup.button.text(t(lang, 'kb.help')), Markup.button.text(t(lang, 'kb.lang'))],
  ]).resize();
}

function removeKeyboard() {
  return Markup.removeKeyboard();
}

/** Mini App ochish tugmasi (Inline WebApp button) */
function openApp(text, pathname = '', lang = 'uz') {
  const url = webAppUrl(pathname);
  if (!url) return {};
  return Markup.inlineKeyboard([[Markup.button.webApp(text || t(lang, 'btn.openMenu'), url)]]);
}

function trackOrder(lang = 'uz') {
  return openApp(t(lang, 'btn.track'), '/profile');
}

function adminPanel(lang = 'uz') {
  return openApp(t(lang, 'btn.adminPanel'), '/admin');
}

/** Til tanlash (inline) */
function languagePicker() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("🇺🇿 O'zbekcha", 'lang:uz'), Markup.button.callback('🇷🇺 Русский', 'lang:ru')],
  ]);
}

/** Admin uchun buyurtma xabari tugmalari: status o'zgartirish + xarita + admin panel */
function orderAdmin(order, lang = 'uz') {
  const rows = [];
  const isFinal = ['delivered', 'cancelled'].includes(order.status);

  if (!isFinal) {
    const buttons = STATUS_BUTTONS.map((status) => {
      const label = t(lang, `adm.btn.${status}`);
      return Markup.button.callback(order.status === status ? `• ${label} •` : label, `ord:${order.id}:${status}`);
    });
    rows.push([buttons[0], buttons[1]]);
    rows.push([buttons[2], buttons[3]]);
  }

  const loc = order.location;
  if (loc && Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lng))) {
    rows.push([Markup.button.url(t(lang, 'btn.map'), yandexMapsUrl(loc.lat, loc.lng))]);
  }

  const adminUrl = webAppUrl('/admin');
  if (adminUrl) rows.push([Markup.button.webApp(t(lang, 'btn.admin'), adminUrl)]);

  return rows.length ? Markup.inlineKeyboard(rows) : {};
}

module.exports = {
  yandexMapsUrl,
  webAppUrl,
  requestContact,
  mainReply,
  removeKeyboard,
  openApp,
  trackOrder,
  adminPanel,
  languagePicker,
  orderAdmin,
};
