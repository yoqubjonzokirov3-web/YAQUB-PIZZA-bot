# 🍕 Yaqub Pizza — Telegram Bot + Mini App + Admin Panel

**Ishlab turgan versiya (Vercel, jamoa `yaqub5`):**
- Bot: [@YaqubPizza_bot](https://t.me/YaqubPizza_bot)
- Mini App (frontend): https://yaqub-pizza.vercel.app — Vercel loyihasi `yaqub-pizza`
- API (backend): https://yaqub-pizza-api.vercel.app — Vercel loyihasi `yaqub-pizza-api`, webhook `/telegram/webhook`
- Baza: NeonDB (us-east-2)

Qayta deploy: `backend` yoki `frontend` papkasida `npx.cmd vercel deploy --prod --yes`.

```
YAQUB PIZZA/
├── backend/    Node.js · Express · Telegraf · Sequelize · PostgreSQL (NeonDB)
└── frontend/   Next.js 14 (App Router) · TypeScript · Tailwind · Zustand · Framer Motion · @twa-dev/sdk
```

## 1. Kerakli narsalar
- Node.js 18.17+
- [NeonDB](https://neon.tech) dagi PostgreSQL bazasi (connection string)
- @BotFather dan bot token
- Frontend uchun **HTTPS** manzil (Vercel, Netlify yoki lokal test uchun ngrok / cloudflared) — Telegram Mini App faqat HTTPS'da ochiladi
- Backend uchun ham ommaviy manzil (Render, Railway, VPS) — Mini App brauzerdan unga so'rov yuboradi

## 2. Backend
```powershell
cd backend
npm install
```
`backend/.env` ni to'ldiring (namuna: `.env.example`):

| O'zgaruvchi | Izoh |
|---|---|
| `BOT_TOKEN` | @BotFather tokeni (majburiy) |
| `DATABASE_URL` | NeonDB connection string (majburiy) |
| `ADMIN_TG_ID` | `5795095215` — Super Admin |
| `WEBAPP_URL` | Frontend HTTPS manzili. Bot menyu tugmasi avtomatik o'rnatiladi |
| `CORS_ORIGINS` | Frontend manzili (vergul bilan bir nechta) |
| `WEBHOOK_DOMAIN` | Ixtiyoriy. Bo'sh bo'lsa bot long-polling rejimida ishlaydi |

```powershell
npm run dev        # yoki: npm start
```
Birinchi ishga tushishda jadvallar yaratiladi va seed yuklanadi: **8 pitsa, 2 kombo, 2 snek, 4 ichimlik, 4 story**.
Qayta seed: `npm run seed:force` (mahsulot va storislarni o'chirib qayta yozadi).

## 3. Frontend
```powershell
cd frontend
npm install
```
`frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=https://api.sizning-domen.uz
NEXT_PUBLIC_ADMIN_TG_ID=5795095215
NEXT_PUBLIC_BOT_USERNAME=YaqubPizzaBot
```
```powershell
npm run dev        # lokal
npm run build      # production
```

## 4. Telegram'da ulash
1. Frontend'ni HTTPS'ga joylang va manzilni `backend/.env` → `WEBAPP_URL` ga yozing.
2. Backend'ni qayta ishga tushiring — "🍕 Menyu" tugmasi va komandalar avtomatik o'rnatiladi.
3. Botga `/start` yuboring → telefon raqam so'raladi → Mini App ochiladi.
4. Admin (`5795095215`) `/start` bosgandan keyin yangi buyurtmalar shu chatga status tugmalari bilan keladi. `/admin` — tezkor statistika.

## 5. Brauzerda lokal test (Telegram'siz)
`backend/.env`: `ALLOW_DEV_AUTH=true` (production'da avtomatik o'chadi), `frontend/.env.local`: `NEXT_PUBLIC_DEV_USER_ID=5795095215` — shunda admin sifatida kirasiz.

## 6. Rasmlar
- Mahsulot va story rasmlari — tekshirilgan Unsplash CDN havolalari (Pinterest uslubida). Admin panelda istalgan URL'ni, jumladan **Pinterest (`i.pinimg.com/...`)** havolasini qo'yish yoki "Tayyor rasmlar" kutubxonasidan tanlash mumkin.
- Interfeys rasmlari (onboarding, hero): `frontend/src/lib/images.ts`.
- Rasm yuklanmasa `frontend/public/images/` dagi fallback SVG ko'rsatiladi.

## 7. To'lov shlyuzini ulash (keyinchalik)
Hozir to'lov usuli faqat tanlanadi va `Order.paymentMethod` ga yoziladi, `Order.paymentStatus = 'pending'`.
Ulash nuqtalari:
- Frontend: `src/app/cart/page.tsx` → `placeOrder()` ichidagi izoh joyi (buyurtma yaratilgandan keyin invoice ochish).
- Backend: `src/controllers/orderController.js` → `createOrder` (invoice yaratish) va webhook orqali `paymentStatus: 'paid'`.

## 8. Vercel'ga deploy (backend + frontend)
Ikkala qism alohida Vercel loyihasi sifatida joylanadi. Backend Vercel'da **serverless** ishlaydi:
`api/index.js` → `src/app.js`, bot esa **webhook** orqali (`/telegram/webhook`).

**Deploy avtomatik:** ikkala Vercel loyihasi GitHub'dagi `YAQUB-PIZZA-bot` repo'siga ulangan.
`main` branch'ga har bir `git push` ikkalasini ham production'ga avtomatik deploy qiladi:
- `yaqub-pizza` → Root Directory `frontend`
- `yaqub-pizza-api` → Root Directory `backend`

```powershell
git add -A; git commit -m "o'zgarish izohi"; git push
```
Laptopdan `vercel deploy` qilish shart emas (Root Directory sozlangani uchun `frontend/` yoki `backend/`
ichidan ishga tushirilsa xato beradi). Deploy holati: Vercel dashboard → loyiha → Deployments.

Vercel muhit o'zgaruvchilari:
- **backend:** `BOT_TOKEN`, `DATABASE_URL`, `ADMIN_TG_ID`, `WEBAPP_URL` (frontend), `CORS_ORIGINS` (frontend), `WEBHOOK_DOMAIN` (backend), `WEBHOOK_SECRET`
- **frontend:** `NEXT_PUBLIC_API_URL` (backend), `NEXT_PUBLIC_ADMIN_TG_ID`, `NEXT_PUBLIC_BOT_USERNAME`

Deploy'dan keyin webhook va menyu tugmasini bir marta o'rnating:
```powershell
cd backend; npm run setup:telegram
```
(`WEBHOOK_DOMAIN`, `WEBAPP_URL`, `WEBHOOK_SECRET`, `BOT_TOKEN` muhitda yoki `.env` da bo'lishi kerak.)

Vercel'da bot va API tez javob berishi uchun har cold start'da jadvallar sinxronlanmaydi. Yangi jadval/model
qo'shilgan deploy'dan keyin (yoki yangi baza ulanganda) bir marta ishga tushiring:
```powershell
cd backend; npm run setup:db
```
(Jadvallarni yaratadi, bo'sh bo'lsa seed yuklaydi. `BOT_USERNAME` ham Vercel'da bo'lsin — bot har cold start'da `getMe` so'ramaydi.)

**Tillar (UZ / RU):** Mini App matnlari `frontend/src/lib/i18n.ts` da (o'zbekcha + ruscha), til bosh sahifa
header'idagi UZ/RU switch orqali tanlanadi va qurilmada saqlanadi. Mahsulot va storislarning ruscha matnlari bazada
`translations` ustunida — Admin panel → Mahsulotlar / Storislar formasidagi "🇷🇺" maydonlardan tahrirlanadi
(bo'sh qolsa o'zbekchasi ko'rinadi). Admin panel ham ikki tilda. Tanlangan til `users.language` ga yoziladi:
bot xabarlari, klaviatura va "/" menyusi shu tilda keladi (botda `/lang` yoki "🌐 Til / Язык" tugmasi orqali ham
o'zgartiriladi). Admin buyurtma kartalari adminning o'z tilida. Bot matnlari: `backend/src/i18n.js`.

**Aksiya qoidasi:** mahsulotda "Odatiy narx (chizilgan)" to'ldirilgan bo'lsa, asosiy narx aksiya hisoblanadi va
faqat mijozning birinchi (bekor qilinmagan) buyurtmasiga amal qiladi; keyingi buyurtmalarda odatiy narx olinadi.

> Eslatma: webhook o'rnatilgach, lokal `npm run dev` (polling) webhook'ni o'chirib yuboradi. Lokal test qilsangiz, keyin `npm run setup:telegram` ni qayta ishga tushiring.

## ⚠️ Ishga tushirishdan oldin
- Haqiqiy mijoz sharhlari to'plangach, Admin panel → Storislar → "Sharh" turida qo'shing (hozir "Kafolatlar" storisi bor, soxta sharhlar yo'q).
- "8,000+ mamnun mijozlar" — sizning spetsifikatsiyangizdagi raqam: `frontend/src/lib/constants.ts` (`happyCustomers`) va bot salomlashuvi (`backend/src/controllers/startController.js`).
- Mahsulot reytinglari (★4.7–5.0), tavsiflar va "afzalliklar" seed'dagi boshlang'ich qiymatlar — Admin panel → Mahsulotlar orqali haqiqiyga moslang.
