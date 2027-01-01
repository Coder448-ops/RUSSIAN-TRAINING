# Raqamlar — Ruscha va Inglizcha sonlarni o‘rganish

O‘zbek tilida o‘qitiladigan, telefonda ham juda qulay raqamlar o‘quv sayti.
O‘rganiladigan tillar: **ruscha** 🇷🇺 va **inglizcha** 🇬🇧 — har birining o‘z
progressi, ovozi va sozlamalari bor.

Sayt: **https://coder448-ops.github.io/RUSSIAN-TRAINING/**

## Imkoniyatlar

- **6 ta mavzu** (ikkala til uchun bir xil): `0–10` (11 son), `11–20` (10 son),
  `O‘nliklar` (8 son: 20, 30 … 90), `20–100` (81 son), `100–1000` (901 son),
  `1000+` (1001–10000 gacha barcha 9000 son).
- **To‘liq va ketma-ket ro‘yxat**: `20–100` mavzusida 20, 21, 22 … 100;
  `100–1000` mavzusida 100, 101, 102, 103 … 120, 121, 122 … 1000,
  `1000+` mavzusida 1001, 1002, 1003 … 9999, 10000 — barcha sonlar tartib
  bilan, tushib qolmasdan va sakramasdan beriladi. 10000 dan katta sonlarni
  O‘qituvchi panelida o‘z diapazoningizni tanlab mashq qilish mumkin.
  O‘rganish sahifasida sahifalab (10 tadan) o‘qiladi, kerakli sonni qidirib
  topish ham mumkin, "Shu sahifani ketma-ket eshitish" tugmasi bor.
- **Har bir son uchun**: raqam, ruscha/inglizcha yozilishi, o‘zbekcha
  o‘qilishi, o‘zbekcha ma’nosi, maxsus eslatma (masalan, 40 — forty) va
  eshitish tugmasi.
- **Tayyor MP3 ovozlar** (Piper TTS bilan repo ichida yaratilgan, to‘lovli API
  yo‘q): ruscha **Irina** (ayol) va **Dmitriy** (erkak), inglizcha **Lessac**.
  0–999 gacha har bir son, ruscha «odna/dve» shakllari va «тысяча/миллион»
  kabi so‘zlar alohida fayl. Katta sonlar (masalan 1234) bir nechta tayyor
  fayldan uzluksiz birlashtiriladi. Fayl topilmasa yoki internet bo‘lmasa,
  brauzerning o‘z ovozi (`speechSynthesis`) zaxira sifatida ishlaydi.
- **Mashq rejimlari**: *Eshitib tanlang*, *Yozilishini tanlang*, *Aralash
  mashq*. Savollar tanlangan mavzu yoki diapazondagi sonlar ichidan
  **aralash (tasodifiy)** tartibda keladi: ikkita ketma-ket savol ketma-ket
  sonlar bo‘lmaydi va havuz tugagach qayta aralashtiriladi. Variantlar faqat
  qo‘shni sonlardan olinadi va aralash tartibda ko‘rsatiladi. Sonlar
  ketma-ketligi faqat *O‘rganish* bo‘limida qoladi.
- **O‘qituvchi paneli**: til, diapazon (tayyor oraliqlar yoki o‘z min–max),
  ovoz, tezlik (0.5×–1.5×), savollar soni (5, 10, 20 yoki cheksiz) va mashq
  turi.
- **Statistika**: javoblar, aniqlik, kunlik ketma-ketlik, mavzular bo‘yicha
  aniqlik. Progress `localStorage`da har bir til uchun alohida saqlanadi
  (`rnt2-progress-ru`, `rnt2-progress-en`).
- **Qorong‘i / yorug‘ rejim**, mobil uchun pastki navigatsiya, PWA (telefonga
  o‘rnatish mumkin).

## Texnologiyalar

React 18 + TypeScript + Vite 5 + Tailwind CSS 3 + lucide-react.
Ovoz: [Piper TTS](https://github.com/rhasspy/piper) (mahalliy, bepul) + lameenc.

## Sayt tuzilishi

```
index.html                  kirish sahifasi (PWA, mavzu, SPA yo‘naltirish)
src/
  main.tsx, App.tsx         ilova kirish nuqtasi va yo‘nalishlar
  index.css                 Tailwind va umumiy uslublar
  types.ts                  umumiy tiplar
  context/AppContext.tsx    til, mavzu, progress, statistika holati
  lib/
    numbers.ts              ruscha yozilish, talaffuz, o‘zbekcha tarjima
    english.ts              inglizcha yozilish, talaffuz, eslatmalar
    content.ts              tillar, mavzular (values), audio bo‘laklari
    audio.ts                MP3 ijro etish (Web Audio zanjiri) + zaxira
    speech.ts               brauzer sintezi (zaxira ovoz)
    quiz.ts                 aralash savol va variantlar generatori
    storage.ts              localStorage (har til uchun alohida)
  components/               Layout, NumberCard, SpeakButton, ui
  pages/
    Home.tsx                bosh sahifa, til kartochkalari, statistika
    Learn.tsx               mavzular, dars, ketma-ket sonlar ro‘yxati
    Practice.tsx            mashq sozlash va o‘ynash ekrani
    Teacher.tsx             o‘qituvchi paneli
public/
  audio/{ru,en}/{ovoz}/     tayyor MP3 fayllar (0–999.mp3, fem/, scale/)
  icons/, manifest.webmanifest, sw.js, 404.html
scripts/
  verify.ts                 sonlar ketma-ketligi, yozilish va audio testlari
  verify_shuffle.ts         aralash savollar (tasodifiylik) testlari
  test_audio.ts             audio pleyer testlari (soxta brauzer bilan)
  list_audio_texts.ts       kerakli audio matnlari ro‘yxati (JSON)
  generate_audio.py         Piper bilan MP3 yaratish
```

## Ishga tushirish

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # ketma-ketlik, aralash savollar, audio va pleyer testlari
npm run build     # ishlab chiqarish uchun yig‘ish
npm run preview   # yig‘ilgan saytni ko‘rish
```

GitHub Pages uchun build:

```bash
VITE_BASE_PATH=/RUSSIAN-TRAINING/ npm run build
```

`.github/workflows/deploy-pages.yml` har `main`ga push qilinganda testlarni
ishlatadi, build qiladi va `https://coder448-ops.github.io/RUSSIAN-TRAINING/`
manziliga joylaydi.

## Ovoz fayllarini qayta yaratish

MP3 fayllar `public/audio/` ichida saqlanadi. Ularni Piper TTS bilan qayta
yaratish uchun:

```bash
# 1) Piper modellarini .tts-models/ ga, kutubxonalarni .tts-venv/ ga o‘rnating:
#    ru_RU-irina-medium.onnx(.json), ru_RU-dmitri-medium.onnx(.json),
#    en_US-lessac-medium.onnx(.json)
#    pip: piper-tts, numpy, lameenc
# 2) Sayt ishlatadigan barcha matnlar ro‘yxatini oling:
npx tsx scripts/list_audio_texts.ts > /tmp/audio_texts.json
# 3) Faqat yetishmayotgan fayllarni yarating (mavjudlari o‘tkaziladi):
.tts-venv/bin/python scripts/generate_audio.py /tmp/audio_texts.json
#    Hammasini qaytadan yaratish: ... --force
# 4) Tekshiring:
npm test
```

`.tts-models/` va `.tts-venv/` `.gitignore`da — ular repoga qo‘shilmaydi.
Matnlar ro‘yxati `src/lib/content.ts` dagi `parts()` bilan bir xil mantiqdan
olinadi, shuning uchun sayt va audio hech qachon farq qilmaydi.

## Foydalanish

1. **Asosiy** — tilni tanlang (🇷🇺/🇬🇧), statistikani ko‘ring.
2. **O‘rganish** — mavzuni tanlang, sonlarni ketma-ket o‘qing va eshiting.
3. **Mashq** — rejim va mavzuni tanlang, aralash savollarga javob bering.
4. **O‘qituvchi** — til, diapazon, ovoz, tezlik va savollar sonini belgilang.
