# Raqamlar — Shaxsiy O'qituvchi (Ruscha · Inglizcha)

Zamonaviy, interaktiv va o‘yin tarzida qurilgan raqamlar o‘quv platformasi.
O‘qitish tili — **o‘zbekcha**; o‘rganish tillari — **ruscha** 🇷🇺 va **inglizcha** 🇬🇧
(bosqichlar, talaffuz va tushuntirishlar har ikkala til uchun alohida).

## Imkoniyatlar

- **Ikki mustaqil til yo‘nalishi**: bosh sahifadagi til tanlagich 🇷🇺/🇬🇧 orqali
  almashtiriladi. Modullar, talaffuz, mashqlar, qiyinlik va **progress alohida**
  saqlanadi (`rnt-progress-ru` / `rnt-progress-en`).
- **5 ta o‘quv moduli** (ikkala til uchun): 0–10, 11–20, 20–100, 100–1000, 1000+.
  Namunalar: `1 One`, `13 Thirteen`, `25 Twenty-five`, `100 One hundred`,
  `1000 One thousand`.
- **3 ta o‘yin rejimi**:
  - *Eshitib tanlang* — sonni eshitib, to‘g‘ri raqamni tanlang.
  - *Sonni tanib oling* — raqamni ko‘rib, til yozilishini tanlang.
  - *Aralash mashq* — barcha turlardan tasodifiy savollar.
- **QAT’IY diapazon cheklovi**: o‘qituvchi panelida min/max, til, ovoz, tezlik va
  savollar soni **mashq boshlanishidan OLDIN** belgilanadi. Belgilangan
  `[min, max]` oralig‘ida har bir savol, har bir variant va har bir ovozli son
  **faqat shu oraliqdan** tanlanadi (masalan, 21–45 da hech qachon 100/500
  chiqmaydi). Har bir generatsiya qilingan son ovoz chiqarishdan oldin tekshiriladi.
- **Sun’iy intellekt ovozlari (Piper TTS)**: brauzer sintezi asosiy emas —
  o‘zlarmiz yaratgan MP3 fayllar (`public/audio/{til}/{ovoz}/…`) ijro etiladi.
  Rus: **Irina**, **Dmitri**; ingliz: **Lessac**. Butun sonlar to‘liq talaffuz
  bilan aytiladi (47 → «сорок семь» / «forty-seven»). Ovoz va tezlik (0.5–1.5×)
  o‘qituvchi panelidan tanlanadi. Fayllar brauzer keshida saqlanadi; sun’iy
  ovoz yoki fayl mavjud bo‘lmasa — tizim sintezi (speechSynthesis) avtomatik
  zaxira sifatida ishlatiladi. **Hech qanday to‘lovli API ishlatilmaydi.**
- **Aqlli qiyinlik tizimi**: xato qilingan sonlarni ko‘proq takrorlash,
  modullarni bosqichma-bosqich ochish.
- **O‘qituvchi paneli**: til, diapazon (0–999 999), ovoz, tezlik, qiyinlik,
  savollar soni, mashqni boshlash/to‘xtatish, natijalarni kuzatish, progressni
  tozalash.
- **Statistika paneli**: jami savollar, to‘g‘ri javoblar, aniqlik, streak,
  ochilgan modullar, zaif guruhlar, so‘nggi natijalar.
- **Qorong‘i/yorug‘ rejimi**, responsive dizayn; barcha tugmalar ishlaydi.
- **Mahalliy saqlash**: `localStorage`, alohida kalitlar bilan. Backend yo‘q,
  to‘lovli API yo‘q.

## Texnologiyalar

React + TypeScript · Tailwind CSS · Lucide · Framer Motion · Vite.
Ovoz: [Piper TTS](https://github.com/rhasspy/piper) (mahalliy, bepul) + lameenc.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # ishlab chiqarish uchun yig‘ish
npm run preview  # yig‘ilgan versiyani ko‘rish
```

## Ovoz fayllarini qayta yaratish

MP3 lar `public/audio/` ichida saqlanadi (taxminan 3 400 ta, ~35 MB).
Qayta generatsiya qilish uchun:

```bash
# 1) Piper modellari (.tts-models/) va venv (.tts-venv/) tayyor bo‘lishi kerak
# 2) Dastur ishlatadigan matnlar ro‘yxati (CONTENT kodidan aynan shu kod chiqadi):
npx tsx scripts/list_audio_texts.ts > /tmp/audio_texts.json
# 3) MP3 larni yaratish (mavjud fayllar o‘tkazib ketiladi):
.tts-venv/bin/python scripts/generate_audio.py /tmp/audio_texts.json
# 4) Qabul qilinishi shart bo‘lgan tekshiruvlar:
npx tsx scripts/verify.ts
```

Modellar `github.com` dagi oddiy (LFS bo‘lmagan) Piper ovoz reponlaridan
olinadi; `.tts-models/` va `.tts-venv/` `.gitignore` da.

## Qisqa foydalanish

1. **Bosh sahifa** — tilni tanlang 🇷🇺/🇬🇧, statistika va modullar holati.
2. **O‘rganish** — modul tanlang, har bir sonning yozilishi, talaffuzi va
   o‘zbekcha ma’nosini o‘rganing, eshitish tugmasini bosing.
3. **Mashq** — o‘yin rejimini tanlang, sozlamalarni belgilang va o‘ynang.
4. **O‘qituvchi** — til, diapazon, ovoz va tezlikni belgilang, mashqni
   boshqaring va natijalarni kuzating.
