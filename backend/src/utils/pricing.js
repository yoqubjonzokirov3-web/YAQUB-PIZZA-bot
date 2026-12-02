'use strict';

/**
 * Aksiya narxlari.
 *
 * Mahsulotda `oldPrice` (chizilgan narx) `price` dan katta bo'lsa — mahsulot aksiyada.
 * Aksiya narxi (`price`, o'lchamlarda `sizes[].price`) FAQAT mijozning birinchi buyurtmasiga amal qiladi.
 * Keyingi buyurtmalarda odatiy narx olinadi: aksiya narxi × (oldPrice / price), 1000 so'mga yaxlitlangan.
 * Frontend'dagi `getOldPriceFor` (src/lib/utils.ts) bilan bir xil formula.
 */

const roundTo = (value, step = 1000) => Math.round(value / step) * step;

function hasPromo(product) {
  const price = Number(product && product.price);
  const oldPrice = Number(product && product.oldPrice);
  return price > 0 && oldPrice > price;
}

/** Aksiya narxiga (yoki o'lcham narxiga) mos odatiy narx */
function regularPriceFor(product, promoPrice) {
  const price = Number(promoPrice);
  if (!hasPromo(product)) return price;
  if (price === Number(product.price)) return Number(product.oldPrice);
  return roundTo(price * (Number(product.oldPrice) / Number(product.price)));
}

/** Buyurtma pozitsiyalaridan aksiya chegirmasi summasi */
function orderDiscount(items) {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, item) => {
    const regular = Number(item.regularPrice);
    const price = Number(item.price);
    if (!Number.isFinite(regular) || regular <= price) return sum;
    return sum + (regular - price) * (Number(item.quantity) || 1);
  }, 0);
}

module.exports = { hasPromo, regularPriceFor, orderDiscount, roundTo };
