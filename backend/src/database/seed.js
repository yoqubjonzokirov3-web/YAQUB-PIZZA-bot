'use strict';

/**
 * Boshlang'ich ma'lumotlar (seed): pitsalar, kombo, sneklar, ichimliklar va storislar.
 * Baza birinchi marta ulanganda avtomatik ishga tushadi (jadval bo'sh bo'lsa).
 *
 * Qo'lda ishga tushirish:
 *   npm run seed          — faqat bo'sh jadvallarni to'ldiradi
 *   npm run seed:force    — mahsulot va storislarni o'chirib, qaytadan yuklaydi
 *
 * Rasmlar: Pinterest uslubidagi, tekshirilgan Unsplash CDN rasmlari (bepul litsenziya).
 * Admin paneldan istalgan rasm URL'ini (shu jumladan i.pinimg.com havolalarini) qo'yish mumkin.
 * Rasm yuklanmasa, frontend avtomatik /public/images/ dagi fallback rasmni ko'rsatadi.
 */

const logger = require('../utils/logger');

const img = (id, width = 800) => `https://images.unsplash.com/${id}?w=${width}&q=80&auto=format&fit=crop`;

// Admin panelda "Tayyor rasmlar" sifatida ko'rsatiladigan kutubxona
const IMAGE_LIBRARY = [
  // Pitsalar
  { id: 'pepperoni', label: 'Pepperoni', group: 'pizza', url: img('photo-1628840042765-356cda07504e') },
  { id: 'margherita-dark', label: 'Margarita', group: 'pizza', url: img('photo-1595854341625-f33ee10dbf94') },
  { id: 'cheese-pull', label: 'Pishloqli', group: 'pizza', url: img('photo-1588315029754-2dd089d39a1a') },
  { id: 'supreme', label: 'Assorti', group: 'pizza', url: img('photo-1552539618-7eec9b4d1796') },
  { id: 'spicy-pepperoni', label: 'Achchiq', group: 'pizza', url: img('photo-1566843972142-a7fcb70de55a') },
  { id: 'veggie', label: 'Vegetarian', group: 'pizza', url: img('photo-1617470702892-e01504297e84') },
  { id: 'bbq-chicken', label: 'BBQ tovuq', group: 'pizza', url: img('photo-1565299624946-b28f40a0ae38') },
  { id: 'meat-dark', label: "Go'shtli", group: 'pizza', url: img('photo-1506354666786-959d6d497f1a') },
  { id: 'margherita', label: 'Margarita 2', group: 'pizza', url: img('photo-1574071318508-1cdbab80d002') },
  { id: 'pepperoni-olives', label: 'Pepperoni + zaytun', group: 'pizza', url: img('photo-1458642849426-cfb724f15ef7') },
  { id: 'pepperoni-close', label: 'Pepperoni yaqindan', group: 'pizza', url: img('photo-1534308983496-4fabb1a015ee') },
  { id: 'spinach-ricotta', label: 'Ismaloqli', group: 'pizza', url: img('photo-1593560708920-61dd98c46a4e') },
  { id: 'basil-veggie', label: 'Rayhonli', group: 'pizza', url: img('photo-1585238342024-78d387f4a707') },
  { id: 'arugula', label: 'Rukkola', group: 'pizza', url: img('photo-1528137871618-79d2761e3fd5') },
  { id: 'pizza-board', label: 'Taxtada pitsa', group: 'pizza', url: img('photo-1594007654729-407eedc4be65') },
  { id: 'pizza-tomatoes', label: 'Pomidorli', group: 'pizza', url: img('photo-1513104890138-7c749659a591') },
  // Kombo / story fonlari
  { id: 'friends-pizza', label: "Do'stlar bilan", group: 'combo', url: img('photo-1571407970349-bc81e7e96d47') },
  { id: 'family-table', label: 'Oilaviy dasturxon', group: 'combo', url: img('photo-1555072956-7758afb20e8f') },
  { id: 'sharing', label: 'Bo\'lishish', group: 'combo', url: img('photo-1600628421055-4d30de868b8f') },
  { id: 'cheese-pull-slice', label: 'Cho\'ziluvchan pishloq', group: 'story', url: img('photo-1541745537411-b8046dc6d66c') },
  { id: 'pizza-box', label: 'Qutidagi pitsa', group: 'story', url: img('photo-1601924582970-9238bcb495d9') },
  { id: 'wood-oven', label: 'Tosh pech', group: 'story', url: img('photo-1579751626657-72bc17010498') },
  { id: 'courier', label: 'Kuryer', group: 'story', url: img('photo-1526367790999-0150786686a2') },
  // Sneklar
  { id: 'fries', label: 'Kartoshka fri', group: 'snack', url: img('photo-1630384060421-cb20d0e0649d') },
  { id: 'fries-2', label: 'Fri (savatcha)', group: 'snack', url: img('photo-1573080496219-bb080dd4f877') },
  { id: 'wings', label: 'Qanotchalar', group: 'snack', url: img('photo-1567620832903-9fc6debc209f') },
  { id: 'wings-2', label: 'Qanotchalar 2', group: 'snack', url: img('photo-1608039755401-742074f0548d') },
  // Ichimliklar
  { id: 'pepsi', label: 'Pepsi', group: 'drink', url: img('photo-1629203851122-3726ecdf080e') },
  { id: 'cola', label: 'Coca-Cola', group: 'drink', url: img('photo-1554866585-cd94860890b7') },
  { id: 'cola-glass', label: 'Kola (stakan)', group: 'drink', url: img('photo-1581636625402-29b2a704ef13') },
  { id: 'mojito', label: 'Limonad', group: 'drink', url: img('photo-1621263764928-df1444c5e859') },
  { id: 'orange-juice', label: 'Apelsin sharbati', group: 'drink', url: img('photo-1600271886742-f049cd451bba') },
  { id: 'iced-tea', label: 'Muzli choy', group: 'drink', url: img('photo-1556679343-c7306c1976bc') },
  // Sharhlar (avatarlar)
  { id: 'review-1', label: 'Mijoz 1', group: 'review', url: img('photo-1494790108377-be9c29b29330', 600) },
  { id: 'review-2', label: 'Mijoz 2', group: 'review', url: img('photo-1500648767791-00dcc994a43e', 600) },
  { id: 'review-3', label: 'Mijoz 3', group: 'review', url: img('photo-1438761681033-6461ffad8d80', 600) },
  { id: 'review-4', label: 'Mijoz 4', group: 'review', url: img('photo-1507003211169-0a1dd7228f2d', 600) },
];

const roundTo = (value, step = 1000) => Math.round(value / step) * step;

/** 30 sm narxidan 25 / 30 / 35 sm o'lchamlar narxini hosil qiladi */
const pizzaSizes = (price30) => [
  { size: 25, price: roundTo(price30 * 0.8) },
  { size: 30, price: price30 },
  { size: 35, price: roundTo(price30 * 1.25) },
];

const PIZZA_BENEFITS = ['Tosh pechda 400°C da pishiriladi', "Yangi xamir — har kuni ertalab qo'lda tayyorlanadi", 'Issiq holda yetkazish kafolati'];

const PRODUCTS = [
  // ---------------- PITSALAR ----------------
  {
    name: 'Pepperoni Classic',
    description: "Achchiqroq pepperoni kolbasasi, cho'ziluvchan motsarella va firma pomidor sousi. Klassika — har doim g'olib!",
    price: 85000,
    oldPrice: 99000,
    category: 'pizza',
    tags: ['bestseller', 'meat'],
    image: img('photo-1628840042765-356cda07504e'),
    ingredients: ['Pepperoni kolbasasi', 'Motsarella pishlog\'i', 'Firma pomidor sousi', 'Oregano'],
    benefits: ["Eng ko'p buyurtma qilinadigan pitsamiz", "Har bir bo'lakda pepperoni", ...PIZZA_BENEFITS.slice(0, 1)],
    sizes: pizzaSizes(85000),
    rating: 4.9,
    isPopular: true,
    sortOrder: 1,
  },
  {
    name: 'Yaqub Special',
    description: "Brendimiz faxri: mol go'shti, tovuq, pepperoni, qo'ziqorin, zaytun va bolgar qalampiri — hammasi bitta pitsada.",
    price: 99000,
    oldPrice: 119000,
    category: 'pizza',
    tags: ['bestseller', 'meat'],
    image: img('photo-1552539618-7eec9b4d1796'),
    ingredients: ["Mol go'shti", 'Tovuq filesi', 'Pepperoni', "Qo'ziqorin", 'Zaytun', 'Bolgar qalampiri', 'Motsarella'],
    benefits: ['Mualliflik retsepti', "To'yimli — 2 kishiga yetadi", ...PIZZA_BENEFITS.slice(0, 1)],
    sizes: pizzaSizes(99000),
    rating: 5.0,
    isPopular: true,
    sortOrder: 2,
  },
  {
    name: "To'rt pishloq",
    description: "Motsarella, cheddar, parmezan va dor-blyu — qaymoqli sous ustida. Pishloq ishqibozlari uchun!",
    price: 89000,
    oldPrice: 105000,
    category: 'pizza',
    tags: ['bestseller', 'cheese', 'vegetarian'],
    image: img('photo-1588315029754-2dd089d39a1a'),
    ingredients: ['Motsarella', 'Cheddar', 'Parmezan', 'Dor-blyu', 'Qaymoqli sous'],
    benefits: ["Cho'ziluvchan pishloq effekti", "4 xil pishloqning mukammal uyg'unligi", ...PIZZA_BENEFITS.slice(1, 2)],
    sizes: pizzaSizes(89000),
    rating: 4.9,
    isPopular: true,
    sortOrder: 3,
  },
  {
    name: 'Margarita',
    description: 'Pomidor sousi, yangi motsarella va rayhon. Italiya klassikasi — sodda va mukammal.',
    price: 69000,
    oldPrice: 79000,
    category: 'pizza',
    tags: ['cheese', 'vegetarian'],
    image: img('photo-1595854341625-f33ee10dbf94'),
    ingredients: ['Motsarella', 'Pomidor sousi', 'Yangi rayhon', 'Zaytun moyi'],
    benefits: ['Yengil va mazali', 'Bolalar ham sevib yeydi', ...PIZZA_BENEFITS.slice(0, 1)],
    sizes: pizzaSizes(69000),
    rating: 4.8,
    isPopular: true,
    sortOrder: 4,
  },
  {
    name: 'Achchiq Meksika',
    description: "Halapenyo, achchiq mol go'shti qiymasi, chili sousi va qizil piyoz. Faqat jasurlar uchun! 🌶",
    price: 92000,
    oldPrice: 109000,
    category: 'pizza',
    tags: ['spicy', 'meat'],
    image: img('photo-1566843972142-a7fcb70de55a'),
    ingredients: ["Mol go'shti qiymasi", 'Halapenyo', 'Chili sousi', 'Qizil piyoz', 'Motsarella'],
    benefits: ['Haqiqiy achchiq ta\'m', 'Muzdek ichimlik bilan ideal', ...PIZZA_BENEFITS.slice(0, 1)],
    sizes: pizzaSizes(92000),
    rating: 4.7,
    sortOrder: 5,
  },
  {
    name: 'BBQ Tovuq',
    description: 'Dudlangan tovuq filesi, BBQ sousi, qizil piyoz va motsarella. Shirin-dudlangan ta\'m.',
    price: 89000,
    oldPrice: 99000,
    category: 'pizza',
    tags: ['meat'],
    image: img('photo-1565299624946-b28f40a0ae38'),
    ingredients: ['Dudlangan tovuq filesi', 'BBQ sousi', 'Qizil piyoz', 'Motsarella', "Ko'katlar"],
    benefits: ["Yumshoq tovuq go'shti", 'Firma BBQ sousi', ...PIZZA_BENEFITS.slice(2, 3)],
    sizes: pizzaSizes(89000),
    rating: 4.8,
    sortOrder: 6,
  },
  {
    name: "Go'shtli Mix",
    description: "Mol go'shti, tovuq, pepperoni, dudlangan kolbasa va motsarella — to'yimli va mazali.",
    price: 105000,
    oldPrice: 125000,
    category: 'pizza',
    tags: ['meat'],
    image: img('photo-1506354666786-959d6d497f1a'),
    ingredients: ["Mol go'shti", 'Tovuq', 'Pepperoni', 'Dudlangan kolbasa', 'Motsarella', 'Pomidor sousi'],
    benefits: ["4 xil go'sht", 'Katta ishtaha uchun', ...PIZZA_BENEFITS.slice(0, 1)],
    sizes: pizzaSizes(105000),
    rating: 4.9,
    sortOrder: 7,
  },
  {
    name: 'Vegetarian',
    description: "Bolgar qalampiri, pomidor, qo'ziqorin, zaytun, makkajo'xori va motsarella. Yengil va foydali.",
    price: 75000,
    oldPrice: 89000,
    category: 'pizza',
    tags: ['vegetarian'],
    image: img('photo-1617470702892-e01504297e84'),
    ingredients: ['Bolgar qalampiri', 'Pomidor', "Qo'ziqorin", 'Zaytun', "Makkajo'xori", 'Motsarella'],
    benefits: ["Go'shtsiz, lekin to'yimli", 'Yangi sabzavotlar', ...PIZZA_BENEFITS.slice(1, 2)],
    sizes: pizzaSizes(75000),
    rating: 4.7,
    sortOrder: 8,
  },

  // ---------------- KOMBO ----------------
  {
    name: "Do'stlar kombosi",
    description: "2 ta o'rta pitsa (Pepperoni + Margarita) va 2 ta Pepsi 0.5L. 2–3 kishiga ideal.",
    price: 159000,
    oldPrice: 190000,
    category: 'combo',
    tags: ['bestseller'],
    image: img('photo-1571407970349-bc81e7e96d47'),
    ingredients: ['Pepperoni Classic 30 sm', 'Margarita 30 sm', '2 × Pepsi 0.5L'],
    benefits: ['31 000 so\'m tejaysiz', "Do'stlar davrasi uchun"],
    weight: '2–3 kishi',
    rating: 4.9,
    sortOrder: 20,
  },
  {
    name: 'Oilaviy kombo',
    description: "3 ta katta pitsa, kartoshka fri va Pepsi 1.5L. Butun oila uchun to'kin dasturxon.",
    price: 249000,
    oldPrice: 310000,
    category: 'combo',
    tags: [],
    image: img('photo-1555072956-7758afb20e8f'),
    ingredients: ['Pepperoni Classic 35 sm', "To'rt pishloq 35 sm", 'Yaqub Special 35 sm', 'Kartoshka fri', 'Pepsi 1.5L'],
    benefits: ["61 000 so'm tejaysiz", '4–6 kishiga yetadi'],
    weight: '4–6 kishi',
    rating: 5.0,
    sortOrder: 21,
  },

  // ---------------- SNEKLAR ----------------
  {
    name: 'Kartoshka fri',
    description: 'Tilla rang, qarsildoq kartoshka fri — ketchup bilan.',
    price: 22000,
    oldPrice: 25000,
    category: 'snack',
    tags: ['vegetarian'],
    image: img('photo-1630384060421-cb20d0e0649d'),
    ingredients: ['Kartoshka', 'Dengiz tuzi', 'Ketchup'],
    benefits: ['Pitsaga ajoyib qo\'shimcha'],
    weight: '150 g',
    rating: 4.7,
    sortOrder: 30,
  },
  {
    name: 'Achchiq qanotchalar',
    description: 'Baffalo sousidagi 8 dona tovuq qanotchasi, ranch sousi bilan.',
    price: 45000,
    oldPrice: 52000,
    category: 'snack',
    tags: ['spicy', 'meat'],
    image: img('photo-1567620832903-9fc6debc209f'),
    ingredients: ['Tovuq qanotchalari', 'Baffalo sousi', 'Ranch sousi', 'Selderey'],
    benefits: ['Qarsildoq va shirali'],
    weight: '8 dona',
    rating: 4.8,
    sortOrder: 31,
  },

  // ---------------- ICHIMLIKLAR ----------------
  {
    name: 'Pepsi 1.5L',
    description: 'Muzdek Pepsi — pitsaning eng yaxshi hamrohi.',
    price: 15000,
    oldPrice: 18000,
    category: 'drink',
    tags: [],
    image: img('photo-1629203851122-3726ecdf080e'),
    ingredients: [],
    benefits: ['Muzdek holda yetkaziladi'],
    weight: '1.5 L',
    rating: 4.9,
    isOrderBump: true,
    sortOrder: 40,
  },
  {
    name: 'Coca-Cola 1L',
    description: 'Klassik Coca-Cola, muzdek holda.',
    price: 13000,
    oldPrice: null,
    category: 'drink',
    tags: [],
    image: img('photo-1554866585-cd94860890b7'),
    ingredients: [],
    benefits: ['Muzdek holda yetkaziladi'],
    weight: '1 L',
    rating: 4.8,
    sortOrder: 41,
  },
  {
    name: 'Mojito limonad',
    description: 'Yalpiz va laym bilan tetiklantiruvchi uy limonadi.',
    price: 18000,
    oldPrice: 22000,
    category: 'drink',
    tags: [],
    image: img('photo-1621263764928-df1444c5e859'),
    ingredients: ['Laym', 'Yalpiz', 'Gazli suv', 'Muz'],
    benefits: ['Uyda tayyorlangan'],
    weight: '0.5 L',
    rating: 4.9,
    sortOrder: 42,
  },
  {
    name: 'Apelsin sharbati',
    description: 'Yangi siqilgan 100% apelsin sharbati.',
    price: 20000,
    oldPrice: null,
    category: 'drink',
    tags: [],
    image: img('photo-1600271886742-f049cd451bba'),
    ingredients: ['Apelsin'],
    benefits: ['Shakarsiz, tabiiy'],
    weight: '0.4 L',
    rating: 4.8,
    sortOrder: 43,
  },
];

// Haqiqiy mijoz sharhlari to'plangach, Admin panel → Storislar → "Sharh" turida qo'shing
// (galereyadagi "Sharh" rasmlari faqat namuna avatarlar — haqiqiy mijoz rasmi bilan almashtiring).
const STORIES = [
  {
    title: 'Aksiyalar',
    type: 'promo',
    cover: img('photo-1541745537411-b8046dc6d66c', 300),
    slides: [
      {
        image: img('photo-1541745537411-b8046dc6d66c', 1080),
        title: 'Birinchi buyurtmaga 20% gacha chegirma 🔥',
        text: 'Birinchi buyurtmangizda barcha pitsalar aksiya narxida — eski narx ustiga chizilgan!',
      },
      {
        image: img('photo-1601924582970-9238bcb495d9', 1080),
        title: 'Yetkazib berish — BEPUL',
        text: "Buyurtma summasidan qat'i nazar, 35 daqiqada issiq holda eshigingizgacha. 0 so'm!",
      },
    ],
    buttonText: 'Menyuni ko\'rish',
    buttonLink: '/catalog',
    sortOrder: 1,
  },
  {
    title: 'Kombo setlar',
    type: 'combo',
    cover: img('photo-1571407970349-bc81e7e96d47', 300),
    slides: [
      {
        image: img('photo-1571407970349-bc81e7e96d47', 1080),
        title: "Do'stlar kombosi — 159 000 so'm",
        text: '2 pitsa + 2 Pepsi. Alohida olganda 190 000 so\'m!',
      },
      {
        image: img('photo-1555072956-7758afb20e8f', 1080),
        title: "Oilaviy kombo — 249 000 so'm",
        text: '3 ta katta pitsa + fri + Pepsi 1.5L. 4–6 kishiga.',
      },
    ],
    buttonText: 'Kombo tanlash',
    buttonLink: '/catalog?filter=combo',
    sortOrder: 2,
  },
  {
    title: 'Kafolatlar',
    type: 'promo',
    cover: img('photo-1526367790999-0150786686a2', 300),
    slides: [
      {
        image: img('photo-1526367790999-0150786686a2', 1080),
        title: '35 daqiqada eshigingizda 🛵',
        text: 'Buyurtmangiz qabul qilingach, kuryerimiz uni 35 daqiqada yetkazib beradi.',
      },
      {
        image: img('photo-1579751626657-72bc17010498', 1080),
        title: 'Issiq holda yetkazish kafolati 🔥',
        text: 'Pitsangiz pechdan chiqqan zahoti yo\'lga chiqadi va issiq holda yetib boradi.',
      },
      {
        image: img('photo-1600628421055-4d30de868b8f', 1080),
        title: 'Fikringiz biz uchun muhim 💬',
        text: 'Buyurtmadan so\'ng botga taassurotingizni yozing — eng yaxshi sharhlar shu yerda chiqadi!',
      },
    ],
    buttonText: 'Buyurtma berish',
    buttonLink: '/catalog',
    sortOrder: 3,
  },
  {
    title: 'Yangi ta\'m',
    type: 'news',
    cover: img('photo-1566843972142-a7fcb70de55a', 300),
    slides: [
      {
        image: img('photo-1566843972142-a7fcb70de55a', 1080),
        title: 'Yangi: Achchiq Meksika 🌶',
        text: 'Halapenyo va chili sousi bilan. Jasurlar uchun!',
      },
    ],
    buttonText: 'Sinab ko\'rish',
    buttonLink: '/catalog?filter=spicy',
    sortOrder: 4,
  },
];

/**
 * @param {{ Product: any, Story: any }} models
 * @param {{ force?: boolean }} options
 */
async function seedDatabase({ Product, Story }, { force = false } = {}) {
  if (force) {
    await Product.destroy({ where: {} });
    await Story.destroy({ where: {} });
    logger.warn('🧹 Mahsulotlar va storislar o\'chirildi (seed --force)');
  }

  const productCount = await Product.count();
  if (productCount === 0) {
    await Product.bulkCreate(PRODUCTS);
    const pizzas = PRODUCTS.filter((p) => p.category === 'pizza').length;
    const drinks = PRODUCTS.filter((p) => p.category === 'drink').length;
    logger.info(`🌱 Seed: ${PRODUCTS.length} ta mahsulot qo'shildi (${pizzas} pitsa, ${drinks} ichimlik)`);
  }

  const storyCount = await Story.count();
  if (storyCount === 0) {
    await Story.bulkCreate(STORIES);
    logger.info(`🌱 Seed: ${STORIES.length} ta story qo'shildi`);
  }
}

module.exports = { seedDatabase, IMAGE_LIBRARY, PRODUCTS, STORIES };

// CLI: node src/database/seed.js [--force]
if (require.main === module) {
  (async () => {
    const config = require('../config/default');
    const db = require('./connection');
    try {
      if (!config.db.url) throw new Error('.env faylida DATABASE_URL ko\'rsatilmagan');
      await db.sequelize.authenticate();
      await db.sequelize.sync({ alter: config.db.syncAlter });
      await seedDatabase(db, { force: process.argv.includes('--force') });
      logger.info('✅ Seed yakunlandi');
      await db.sequelize.close();
      process.exit(0);
    } catch (err) {
      logger.error('❌ Seed xatosi:', err);
      process.exit(1);
    }
  })();
}
