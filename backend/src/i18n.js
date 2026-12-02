'use strict';

/**
 * Bot xabarlari tarjimalari (o'zbekcha — asosiy, ruscha — qo'shimcha).
 * Foydalanuvchi tili `users.language` ustunida (Mini App'dagi UZ/RU switch yoki botdagi /lang).
 * {name} — o'zgaruvchi. Matnlar Telegram HTML parse_mode uchun.
 */

const LANGS = ['uz', 'ru'];

const uz = {
  currency: "so'm",
  cm: 'sm',

  // Tugmalar
  'btn.openMenu': '🍕 Menyuni ochish',
  'btn.order': '🛒 Buyurtma berish',
  'btn.track': '📦 Buyurtmani kuzatish',
  'btn.adminPanel': '⚙️ Admin panelni ochish',
  'btn.orderAgain': '🍕 Yana buyurtma berish',
  'btn.map': '🗺 Yandex xaritada ochish',
  'btn.admin': '⚙️ Admin panel',
  'kb.phone': '📱 Telefon raqamni yuborish',
  'kb.location': '📍 Lokatsiyani yuborish',
  'kb.orders': '📦 Buyurtmalarim',
  'kb.help': 'ℹ️ Yordam',
  'kb.lang': '🌐 Til / Язык',

  // /start va menyu
  'start.greeting': 'Assalomu alaykum, <b>{name}</b>! 👋\n🍕 <b>Yaqub Pizza</b>ga xush kelibsiz!',
  'start.askPhone':
    '🚀 {min} daqiqada <b>BEPUL</b> yetkazib beramiz.\n\nBuyurtmalarni tezkor rasmiylashtirish uchun telefon raqamingizni yuboring 👇',
  'menu.caption':
    '🍕 <b>Yaqub Pizza</b> — issiq va mazali pitsa {min} daqiqada eshigingizda!\n\n' +
    '🚀 Yetkazib berish — <b>BEPUL</b>\n' +
    '🔥 Issiq holda yetkazish kafolati\n' +
    '⭐ 8,000+ mamnun mijozlar\n\n' +
    'Menyuni ochish uchun quyidagi tugmani bosing 👇',
  'menu.adminHint': '👑 Siz <b>Super Admin</b>siz.\nYangi buyurtmalar shu chatga keladi. Boshqaruv uchun /admin yoki quyidagi tugma 👇',
  'contact.notOwn': '⚠️ Iltimos, o\'zingizning raqamingizni "📱 Telefon raqamni yuborish" tugmasi orqali yuboring.',
  'contact.saved': '✅ Rahmat! Raqamingiz saqlandi: <b>{phone}</b>',
  'location.saved': "📍 Lokatsiyangiz saqlandi!\nMini App'da buyurtma berishda uni bir bosishda qo'llashingiz mumkin.",
  'help.text':
    'ℹ️ <b>Yaqub Pizza — qanday ishlaydi?</b>\n\n' +
    '1️⃣ "🍕 Menyuni ochish" tugmasini bosing\n' +
    "2️⃣ Pitsani tanlang va savatchaga qo'shing\n" +
    '3️⃣ Manzilni belgilang va buyurtma bering\n' +
    '4️⃣ {min} daqiqada issiq holda qabul qiling!\n\n' +
    '🚚 Yetkazib berish: <b>BEPUL</b>\n' +
    '{support}\n\n' +
    '📦 Buyurtmalaringiz: /orders\n' +
    '🌐 Tilni o\'zgartirish: /lang',
  'help.supportPhone': '📞 Aloqa: {phone}',
  'help.supportBot': "💬 Savollar bo'lsa, shu botga yozing.",
  'orders.empty': "📦 Sizda hali buyurtmalar yo'q. Birinchi pitsangizni hoziroq buyurtma qiling! 🍕",
  'orders.title': '📦 <b>Oxirgi buyurtmalaringiz:</b>',
  'admin.only': '⛔ Bu buyruq faqat admin uchun.',
  'admin.stats':
    '⚙️ <b>Admin panel — bugungi holat</b>\n\n' +
    '🧾 Bugungi buyurtmalar: <b>{orders}</b>\n' +
    '💰 Bugungi tushum: <b>{revenue}</b>\n' +
    '🔥 Faol buyurtmalar: <b>{active}</b>\n' +
    '👥 Mijozlar: <b>{users}</b>',
  'fallback.text': "🍕 Buyurtma berish uchun Mini App'ni oching 👇",
  'lang.choose': '🌐 Tilni tanlang / Выберите язык:',
  'lang.changed': "✅ Til o'zgartirildi: <b>O'zbekcha</b> 🇺🇿",

  // Buyurtma holatlari
  'status.accepted': 'Qabul qilindi',
  'status.cooking': 'Pishmoqda 🔥',
  'status.delivering': 'Kuryerda 🛵',
  'status.delivered': 'Yetkazildi ✅',
  'status.cancelled': 'Bekor qilindi ❌',
  'statusMsg.accepted': '✅ Buyurtmangiz <b>#{id}</b> qabul qilindi! Tez orada pishirishni boshlaymiz.',
  'statusMsg.cooking': '🔥 Buyurtmangiz <b>#{id}</b> pishirilmoqda! Oshpazlarimiz siz uchun harakat qilmoqda.',
  'statusMsg.delivering': "🛵 Buyurtmangiz <b>#{id}</b> kuryerga topshirildi! Tez orada yetkazib beramiz.",
  'statusMsg.delivered': '🎉 Buyurtmangiz <b>#{id}</b> yetkazildi! Yoqimli ishtaha! Bizni tanlaganingiz uchun rahmat ❤️',
  'statusMsg.cancelled': "❌ Buyurtmangiz <b>#{id}</b> bekor qilindi. Savollar bo'lsa, {contact}.",
  'contact.phone': "biz bilan bog'laning: {phone}",
  'contact.bot': 'shu botga yozing — tezda javob beramiz',
  'order.total': '💰 Jami: <b>{price}</b>',
  'order.promo': '🎁 Birinchi buyurtma aksiyasi: <b>−{price}</b>',
  'order.deliveryFree': '🚚 Yetkazib berish: <b>BEPUL</b>',
  'order.eta': '⏱ Taxminiy vaqt: ~{min} daqiqa',

  // To'lov
  'pay.cash': 'Naqd pul',
  'pay.click_payme': 'Click / Payme / Paynet',
  'pay.stars': 'Telegram Stars',
  'pay.crypto': 'Kripto',

  // Admin uchun buyurtma kartasi
  'adm.newOrder': '🆕 <b>YANGI BUYURTMA #{id}</b>',
  'adm.order': '🧾 <b>Buyurtma #{id}</b>',
  'adm.customer': '👤 <b>Mijoz:</b>',
  'adm.customerDefault': 'Mijoz',
  'adm.phone': '📞 <b>Telefon:</b>',
  'adm.address': '📍 <b>Manzil:</b>',
  'adm.coords': '🧭 <b>Koordinata:</b>',
  'adm.comment': '💬 <b>Izoh:</b>',
  'adm.payment': "💳 <b>To'lov usuli:</b>",
  'adm.items': '🛒 <b>Mahsulotlar:</b>',
  'adm.subtotal': '🧮 Mahsulotlar: {price}',
  'adm.promo': '🎁 Birinchi buyurtma aksiyasi: <b>−{price}</b>',
  'adm.delivery': '🚚 Yetkazib berish: <b>{value}</b>',
  'adm.deliveryFree': "Bepul (0 so'm)",
  'adm.itemFree': 'BEPUL',
  'adm.total': '💰 <b>JAMI: {price}</b>',
  'adm.status': '📌 <b>Holat:</b>',
  'adm.btn.cooking': '🔥 Pishmoqda',
  'adm.btn.delivering': '🛵 Kuryerda',
  'adm.btn.delivered': '✅ Yetkazildi',
  'adm.btn.cancelled': '❌ Bekor qilish',
  'adm.noAccess': "⛔ Ruxsat yo'q",
  'adm.statusChanged': '✅ #{id}: {status}',
  'adm.statusSame': '#{id} allaqachon shu holatda',

  // Bot komandalari
  'cmd.start': '🍕 Botni ishga tushirish',
  'cmd.menu': '📖 Menyuni ochish',
  'cmd.orders': '📦 Buyurtmalarim',
  'cmd.help': 'ℹ️ Yordam',
  'cmd.lang': '🌐 Til / Язык',
  'cmd.admin': '⚙️ Admin panel va statistika',
};

const ru = {
  currency: 'сум',
  cm: 'см',

  'btn.openMenu': '🍕 Открыть меню',
  'btn.order': '🛒 Оформить заказ',
  'btn.track': '📦 Отследить заказ',
  'btn.adminPanel': '⚙️ Открыть админ-панель',
  'btn.orderAgain': '🍕 Заказать ещё',
  'btn.map': '🗺 Открыть в Яндекс Картах',
  'btn.admin': '⚙️ Админ-панель',
  'kb.phone': '📱 Отправить номер телефона',
  'kb.location': '📍 Отправить геолокацию',
  'kb.orders': '📦 Мои заказы',
  'kb.help': 'ℹ️ Помощь',
  'kb.lang': '🌐 Til / Язык',

  'start.greeting': 'Здравствуйте, <b>{name}</b>! 👋\n🍕 Добро пожаловать в <b>Yaqub Pizza</b>!',
  'start.askPhone':
    '🚀 Доставим <b>БЕСПЛАТНО</b> за {min} минут.\n\nЧтобы быстро оформлять заказы, отправьте свой номер телефона 👇',
  'menu.caption':
    '🍕 <b>Yaqub Pizza</b> — горячая и вкусная пицца у вашей двери за {min} минут!\n\n' +
    '🚀 Доставка — <b>БЕСПЛАТНО</b>\n' +
    '🔥 Гарантия горячей доставки\n' +
    '⭐ 8,000+ довольных клиентов\n\n' +
    'Нажмите кнопку ниже, чтобы открыть меню 👇',
  'menu.adminHint': '👑 Вы <b>Супер-админ</b>.\nНовые заказы приходят в этот чат. Для управления — /admin или кнопка ниже 👇',
  'contact.notOwn': '⚠️ Пожалуйста, отправьте свой номер кнопкой «📱 Отправить номер телефона».',
  'contact.saved': '✅ Спасибо! Ваш номер сохранён: <b>{phone}</b>',
  'location.saved': '📍 Геолокация сохранена!\nПри оформлении заказа в Mini App её можно выбрать в одно касание.',
  'help.text':
    'ℹ️ <b>Yaqub Pizza — как это работает?</b>\n\n' +
    '1️⃣ Нажмите кнопку «🍕 Открыть меню»\n' +
    '2️⃣ Выберите пиццу и добавьте в корзину\n' +
    '3️⃣ Укажите адрес и оформите заказ\n' +
    '4️⃣ Получите горячей за {min} минут!\n\n' +
    '🚚 Доставка: <b>БЕСПЛАТНО</b>\n' +
    '{support}\n\n' +
    '📦 Ваши заказы: /orders\n' +
    '🌐 Сменить язык: /lang',
  'help.supportPhone': '📞 Связь: {phone}',
  'help.supportBot': '💬 Если есть вопросы, напишите в этот бот.',
  'orders.empty': '📦 У вас пока нет заказов. Закажите свою первую пиццу прямо сейчас! 🍕',
  'orders.title': '📦 <b>Ваши последние заказы:</b>',
  'admin.only': '⛔ Эта команда только для администратора.',
  'admin.stats':
    '⚙️ <b>Админ-панель — сегодня</b>\n\n' +
    '🧾 Заказов сегодня: <b>{orders}</b>\n' +
    '💰 Выручка сегодня: <b>{revenue}</b>\n' +
    '🔥 Активные заказы: <b>{active}</b>\n' +
    '👥 Клиенты: <b>{users}</b>',
  'fallback.text': '🍕 Чтобы сделать заказ, откройте Mini App 👇',
  'lang.choose': '🌐 Tilni tanlang / Выберите язык:',
  'lang.changed': '✅ Язык изменён: <b>Русский</b> 🇷🇺',

  'status.accepted': 'Принят',
  'status.cooking': 'Готовится 🔥',
  'status.delivering': 'У курьера 🛵',
  'status.delivered': 'Доставлен ✅',
  'status.cancelled': 'Отменён ❌',
  'statusMsg.accepted': '✅ Ваш заказ <b>#{id}</b> принят! Скоро начнём готовить.',
  'statusMsg.cooking': '🔥 Ваш заказ <b>#{id}</b> готовится! Наши повара стараются для вас.',
  'statusMsg.delivering': '🛵 Ваш заказ <b>#{id}</b> передан курьеру! Скоро доставим.',
  'statusMsg.delivered': '🎉 Ваш заказ <b>#{id}</b> доставлен! Приятного аппетита! Спасибо, что выбрали нас ❤️',
  'statusMsg.cancelled': '❌ Ваш заказ <b>#{id}</b> отменён. Если есть вопросы, {contact}.',
  'contact.phone': 'свяжитесь с нами: {phone}',
  'contact.bot': 'напишите в этот бот — быстро ответим',
  'order.total': '💰 Итого: <b>{price}</b>',
  'order.promo': '🎁 Акция на первый заказ: <b>−{price}</b>',
  'order.deliveryFree': '🚚 Доставка: <b>БЕСПЛАТНО</b>',
  'order.eta': '⏱ Примерное время: ~{min} минут',

  'pay.cash': 'Наличные',
  'pay.click_payme': 'Click / Payme / Paynet',
  'pay.stars': 'Telegram Stars',
  'pay.crypto': 'Крипто',

  'adm.newOrder': '🆕 <b>НОВЫЙ ЗАКАЗ #{id}</b>',
  'adm.order': '🧾 <b>Заказ #{id}</b>',
  'adm.customer': '👤 <b>Клиент:</b>',
  'adm.customerDefault': 'Клиент',
  'adm.phone': '📞 <b>Телефон:</b>',
  'adm.address': '📍 <b>Адрес:</b>',
  'adm.coords': '🧭 <b>Координаты:</b>',
  'adm.comment': '💬 <b>Комментарий:</b>',
  'adm.payment': '💳 <b>Оплата:</b>',
  'adm.items': '🛒 <b>Товары:</b>',
  'adm.subtotal': '🧮 Товары: {price}',
  'adm.promo': '🎁 Акция на первый заказ: <b>−{price}</b>',
  'adm.delivery': '🚚 Доставка: <b>{value}</b>',
  'adm.deliveryFree': 'Бесплатно (0 сум)',
  'adm.itemFree': 'БЕСПЛАТНО',
  'adm.total': '💰 <b>ИТОГО: {price}</b>',
  'adm.status': '📌 <b>Статус:</b>',
  'adm.btn.cooking': '🔥 Готовится',
  'adm.btn.delivering': '🛵 У курьера',
  'adm.btn.delivered': '✅ Доставлен',
  'adm.btn.cancelled': '❌ Отменить',
  'adm.noAccess': '⛔ Нет доступа',
  'adm.statusChanged': '✅ #{id}: {status}',
  'adm.statusSame': '#{id} уже в этом статусе',

  'cmd.start': '🍕 Запустить бота',
  'cmd.menu': '📖 Открыть меню',
  'cmd.orders': '📦 Мои заказы',
  'cmd.help': 'ℹ️ Помощь',
  'cmd.lang': '🌐 Til / Язык',
  'cmd.admin': '⚙️ Админ-панель и статистика',
};

const DICTS = { uz, ru };

const normalizeLang = (value) => (value === 'ru' ? 'ru' : 'uz');

/** Foydalanuvchi tili (tanlanmagan bo'lsa — o'zbekcha) */
const langOf = (user) => normalizeLang(user && user.language);

function t(lang, key, vars) {
  const dict = DICTS[normalizeLang(lang)];
  const template = dict[key] !== undefined ? dict[key] : uz[key] !== undefined ? uz[key] : key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => (vars[name] !== undefined ? String(vars[name]) : match));
}

/** Ikkala tildagi variantlar (masalan, reply-klaviatura tugmasini bot.hears bilan tanish uchun) */
const allVariants = (key) => [...new Set(LANGS.map((lang) => t(lang, key)))];

module.exports = { LANGS, t, langOf, normalizeLang, allVariants };
