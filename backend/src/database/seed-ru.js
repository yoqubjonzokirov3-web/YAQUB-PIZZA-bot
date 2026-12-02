'use strict';

/**
 * Boshlang'ich mahsulot va storislarning ruscha tarjimalari.
 * `npm run setup:db` (yoki lokal ishga tushish) paytida faqat tarjimasi BO'SH yozuvlarga qo'llanadi.
 * Admin o'zgartirgan o'zbekcha matnga noto'g'ri tarjima tushmasligi uchun har bir maydon
 * faqat o'zbekcha asl matn seed'dagisi bilan bir xil bo'lsa yoziladi (nomdan tashqari).
 */

const logger = require('../utils/logger');

const PIZZA_BENEFITS_RU = ['Выпекается в каменной печи при 400°C', 'Свежее тесто — каждое утро вручную', 'Гарантия горячей доставки'];

const PRODUCT_RU = {
  'Pepperoni Classic': {
    name: 'Пепперони Классик',
    description: 'Острая колбаса пепперони, тянущаяся моцарелла и фирменный томатный соус. Классика, которая всегда в выигрыше!',
    ingredients: ['Колбаса пепперони', 'Сыр моцарелла', 'Фирменный томатный соус', 'Орегано'],
    benefits: ['Наша самая заказываемая пицца', 'Пепперони в каждом кусочке', PIZZA_BENEFITS_RU[0]],
  },
  'Yaqub Special': {
    name: 'Yaqub Special',
    description: 'Гордость нашего бренда: говядина, курица, пепперони, грибы, оливки и болгарский перец — всё в одной пицце.',
    ingredients: ['Говядина', 'Куриное филе', 'Пепперони', 'Грибы', 'Оливки', 'Болгарский перец', 'Моцарелла'],
    benefits: ['Авторский рецепт', 'Сытная — хватит на двоих', PIZZA_BENEFITS_RU[0]],
  },
  "To'rt pishloq": {
    name: 'Четыре сыра',
    description: 'Моцарелла, чеддер, пармезан и дор блю на сливочном соусе. Для настоящих любителей сыра!',
    ingredients: ['Моцарелла', 'Чеддер', 'Пармезан', 'Дор блю', 'Сливочный соус'],
    benefits: ['Эффект тянущегося сыра', 'Идеальное сочетание 4 видов сыра', PIZZA_BENEFITS_RU[1]],
  },
  Margarita: {
    name: 'Маргарита',
    description: 'Томатный соус, свежая моцарелла и базилик. Итальянская классика — просто и идеально.',
    ingredients: ['Моцарелла', 'Томатный соус', 'Свежий базилик', 'Оливковое масло'],
    benefits: ['Лёгкая и вкусная', 'Её обожают даже дети', PIZZA_BENEFITS_RU[0]],
  },
  'Achchiq Meksika': {
    name: 'Острая Мексиканская',
    description: 'Халапеньо, острый говяжий фарш, соус чили и красный лук. Только для смелых! 🌶',
    ingredients: ['Говяжий фарш', 'Халапеньо', 'Соус чили', 'Красный лук', 'Моцарелла'],
    benefits: ['Настоящий острый вкус', 'Идеально с холодным напитком', PIZZA_BENEFITS_RU[0]],
  },
  'BBQ Tovuq': {
    name: 'Курица BBQ',
    description: 'Копчёное куриное филе, соус BBQ, красный лук и моцарелла. Сладко-копчёный вкус.',
    ingredients: ['Копчёное куриное филе', 'Соус BBQ', 'Красный лук', 'Моцарелла', 'Зелень'],
    benefits: ['Нежное куриное мясо', 'Фирменный соус BBQ', PIZZA_BENEFITS_RU[2]],
  },
  "Go'shtli Mix": {
    name: 'Мясной микс',
    description: 'Говядина, курица, пепперони, копчёная колбаса и моцарелла — сытно и вкусно.',
    ingredients: ['Говядина', 'Курица', 'Пепперони', 'Копчёная колбаса', 'Моцарелла', 'Томатный соус'],
    benefits: ['4 вида мяса', 'Для большого аппетита', PIZZA_BENEFITS_RU[0]],
  },
  Vegetarian: {
    name: 'Вегетарианская',
    description: 'Болгарский перец, помидоры, грибы, оливки, кукуруза и моцарелла. Легко и полезно.',
    ingredients: ['Болгарский перец', 'Помидоры', 'Грибы', 'Оливки', 'Кукуруза', 'Моцарелла'],
    benefits: ['Без мяса, но сытно', 'Свежие овощи', PIZZA_BENEFITS_RU[1]],
  },
  "Do'stlar kombosi": {
    name: 'Комбо для друзей',
    description: '2 средние пиццы (Пепперони + Маргарита) и 2 Pepsi 0.5 л. Идеально на 2–3 человек.',
    ingredients: ['Пепперони Классик 30 см', 'Маргарита 30 см', '2 × Pepsi 0.5 л'],
    benefits: ['Экономия 31 000 сум', 'Для компании друзей'],
    weight: '2–3 человека',
  },
  'Oilaviy kombo': {
    name: 'Семейное комбо',
    description: '3 большие пиццы, картофель фри и Pepsi 1.5 л. Щедрый стол для всей семьи.',
    ingredients: ['Пепперони Классик 35 см', 'Четыре сыра 35 см', 'Yaqub Special 35 см', 'Картофель фри', 'Pepsi 1.5 л'],
    benefits: ['Экономия 61 000 сум', 'Хватит на 4–6 человек'],
    weight: '4–6 человек',
  },
  'Kartoshka fri': {
    name: 'Картофель фри',
    description: 'Золотистый хрустящий картофель фри с кетчупом.',
    ingredients: ['Картофель', 'Морская соль', 'Кетчуп'],
    benefits: ['Отличное дополнение к пицце'],
    weight: '150 г',
  },
  'Achchiq qanotchalar': {
    name: 'Острые крылышки',
    description: '8 куриных крылышек в соусе баффало с соусом ранч.',
    ingredients: ['Куриные крылышки', 'Соус баффало', 'Соус ранч', 'Сельдерей'],
    benefits: ['Хрустящие и сочные'],
    weight: '8 шт.',
  },
  'Pepsi 1.5L': {
    name: 'Pepsi 1.5 л',
    description: 'Холодная Pepsi — лучший спутник пиццы.',
    ingredients: [],
    benefits: ['Доставляем охлаждённой'],
    weight: '1.5 л',
  },
  'Coca-Cola 1L': {
    name: 'Coca-Cola 1 л',
    description: 'Классическая Coca-Cola, охлаждённая.',
    ingredients: [],
    benefits: ['Доставляем охлаждённой'],
    weight: '1 л',
  },
  'Mojito limonad': {
    name: 'Лимонад Мохито',
    description: 'Освежающий домашний лимонад с мятой и лаймом.',
    ingredients: ['Лайм', 'Мята', 'Газированная вода', 'Лёд'],
    benefits: ['Домашнего приготовления'],
    weight: '0.5 л',
  },
  'Apelsin sharbati': {
    name: 'Апельсиновый сок',
    description: 'Свежевыжатый 100% апельсиновый сок.',
    ingredients: ['Апельсин'],
    benefits: ['Без сахара, натуральный'],
    weight: '0.4 л',
  },
};

const STORY_RU = {
  Aksiyalar: {
    title: 'Акции',
    buttonText: 'Смотреть меню',
    slides: [
      { title: 'Скидка до 20% на первый заказ 🔥', text: 'В первом заказе все пиццы по акционной цене — старая цена зачёркнута!' },
      { title: 'Доставка — БЕСПЛАТНО', text: 'Независимо от суммы заказа — за 35 минут горячей до вашей двери. 0 сум!' },
    ],
  },
  'Kombo setlar': {
    title: 'Комбо-сеты',
    buttonText: 'Выбрать комбо',
    slides: [
      { title: 'Комбо для друзей — 159 000 сум', text: '2 пиццы + 2 Pepsi. По отдельности — 190 000 сум!' },
      { title: 'Семейное комбо — 249 000 сум', text: '3 большие пиццы + фри + Pepsi 1.5 л. На 4–6 человек.' },
    ],
  },
  Kafolatlar: {
    title: 'Гарантии',
    buttonText: 'Заказать',
    slides: [
      { title: 'У вашей двери за 35 минут 🛵', text: 'После подтверждения заказа курьер доставит его за 35 минут.' },
      { title: 'Гарантия горячей доставки 🔥', text: 'Пицца отправляется в путь сразу из печи и приезжает горячей.' },
      { title: 'Ваше мнение важно для нас 💬', text: 'После заказа напишите боту свои впечатления — лучшие отзывы появятся здесь!' },
    ],
  },
  "Yangi ta'm": {
    title: 'Новый вкус',
    buttonText: 'Попробовать',
    slides: [{ title: 'Новинка: Острая Мексиканская 🌶', text: 'С халапеньо и соусом чили. Для смелых!' }],
  },
};

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const hasRu = (row) => row.translations && row.translations.ru && Object.keys(row.translations.ru).length > 0;

/**
 * Tarjimasi bo'sh mahsulot/storislarga ruscha matn qo'yadi.
 * @param {{ Product: any, Story: any }} models
 * @param {{ PRODUCTS: any[], STORIES: any[] }} seed — o'zbekcha asl seed (matn mosligini tekshirish uchun)
 */
async function applyRuTranslations({ Product, Story }, { PRODUCTS, STORIES }) {
  let updated = 0;

  for (const product of await Product.findAll()) {
    const ru = PRODUCT_RU[product.name];
    if (!ru || hasRu(product)) continue;
    const base = PRODUCTS.find((p) => p.name === product.name) || {};
    const tr = { name: ru.name };
    if (ru.description && same(product.description, base.description)) tr.description = ru.description;
    if (ru.ingredients && ru.ingredients.length && same(product.ingredients, base.ingredients)) tr.ingredients = ru.ingredients;
    if (ru.benefits && ru.benefits.length && same(product.benefits, base.benefits)) tr.benefits = ru.benefits;
    if (ru.weight && same(product.weight, base.weight)) tr.weight = ru.weight;
    await product.update({ translations: { ...(product.translations || {}), ru: tr } });
    updated += 1;
  }

  for (const story of await Story.findAll()) {
    const ru = STORY_RU[story.title];
    if (!ru || hasRu(story)) continue;
    const base = STORIES.find((s) => s.title === story.title) || {};
    const baseSlides = Array.isArray(base.slides) ? base.slides : [];
    const slides = (Array.isArray(story.slides) ? story.slides : []).map((slide, index) =>
      baseSlides[index] && slide.title === baseSlides[index].title && ru.slides[index] ? ru.slides[index] : {}
    );
    const tr = { title: ru.title, slides };
    if (same(story.buttonText, base.buttonText)) tr.buttonText = ru.buttonText;
    await story.update({ translations: { ...(story.translations || {}), ru: tr } });
    updated += 1;
  }

  if (updated > 0) logger.info(`🌐 Ruscha tarjima qo'shildi: ${updated} ta yozuv`);
  return updated;
}

module.exports = { applyRuTranslations, PRODUCT_RU, STORY_RU };
