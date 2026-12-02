'use strict';

const fs = require('fs');
const path = require('path');
const util = require('util');
const config = require('../config/default');

// Vercel (serverless) fayl tizimi faqat o'qish uchun — u yerda loglar faqat konsolga (Vercel Logs) yoziladi
let fileLoggingEnabled = !process.env.VERCEL;

if (fileLoggingEnabled) {
  try {
    fs.mkdirSync(config.logDir, { recursive: true });
  } catch (err) {
    fileLoggingEnabled = false;
    console.error('[logger] logs papkasini yaratib bo\'lmadi:', err.message);
  }
}

const COLORS = {
  debug: '\x1b[90m',
  info: '\x1b[36m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
};
const RESET = '\x1b[0m';

function serialize(arg) {
  if (arg instanceof Error) return arg.stack || `${arg.name}: ${arg.message}`;
  if (arg !== null && typeof arg === 'object') return util.inspect(arg, { depth: 4, breakLength: 120 });
  return String(arg);
}

function appendToFile(fileName, line) {
  if (!fileLoggingEnabled) return;
  fs.appendFile(path.join(config.logDir, fileName), `${line}\n`, (err) => {
    if (err) {
      fileLoggingEnabled = false;
      console.error('[logger] Faylga yozib bo\'lmadi:', err.message);
    }
  });
}

function write(level, args) {
  if (level === 'debug' && config.isProduction) return;

  const timestamp = new Date().toISOString();
  const label = level.toUpperCase().padEnd(5);
  const message = args.map(serialize).join(' ');

  const consoleMethod = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  if (process.env.VERCEL) consoleMethod(`${label} ${message}`);
  else consoleMethod(`${COLORS[level]}[${timestamp}] ${label}${RESET} ${message}`);

  const line = `[${timestamp}] ${label} ${message}`;
  appendToFile('app.log', line);
  if (level === 'error') appendToFile('error.log', line);
}

module.exports = {
  debug: (...args) => write('debug', args),
  info: (...args) => write('info', args),
  warn: (...args) => write('warn', args),
  error: (...args) => write('error', args),
};
