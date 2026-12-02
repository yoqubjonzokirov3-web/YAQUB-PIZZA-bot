'use strict';

const config = require('../config/default');

/** 85000 -> "85 000" */
function formatNumber(value) {
  const n = Math.round(Number(value) || 0);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** 85000 -> "85 000 so'm" (ruscha: "85 000 сум") */
function formatPrice(value, lang = 'uz') {
  return `${formatNumber(value)} ${lang === 'ru' ? 'сум' : "so'm"}`;
}

/** Telegram HTML parse_mode uchun xavfsiz matn */
function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** "90 123 45 67" / "998901234567" -> "+998901234567" */
function normalizePhone(raw) {
  if (!raw) return '';
  const cleaned = String(raw).replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  const digits = cleaned.replace(/\+/g, '');
  if (digits.length === 9) return `+998${digits}`;
  return `+${digits}`;
}

function isValidPhone(phone) {
  return /^\+\d{9,15}$/.test(String(phone || ''));
}

/** { lat, lng } yoki { latitude, longitude } -> { lat, lng } | null */
function parseLocation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const lat = Number(raw.lat ?? raw.latitude);
  const lng = Number(raw.lng ?? raw.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

function formatDateTime(date) {
  const d = new Date(date);
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      timeZone: config.timezone,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch (err) {
    return d.toISOString().replace('T', ' ').slice(0, 16);
  }
}

/** Mahalliy (Toshkent) vaqt bo'yicha kun kaliti: "2026-11-24" */
function dayKey(date) {
  const shifted = new Date(new Date(date).getTime() + config.tzOffsetMinutes * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/** Mahalliy kun boshlanishi (UTC Date sifatida) */
function startOfDay(date = new Date()) {
  const key = dayKey(date);
  return new Date(Date.parse(`${key}T00:00:00.000Z`) - config.tzOffsetMinutes * 60 * 1000);
}

module.exports = {
  formatNumber,
  formatPrice,
  escapeHtml,
  normalizePhone,
  isValidPhone,
  parseLocation,
  formatDateTime,
  dayKey,
  startOfDay,
};
