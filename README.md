# Ruscha Raqamlar — Shaxsiy O'qituvchi

Zamonaviy, interaktiv va o‘yin tarzida qurilgan rus tili raqamlari o‘quv platformasi.
Boshlang‘ich darajadagi o‘quvchi rus raqamlarini tanib olish, tushunish, talaffuz qilish
va esda saqlashni o‘rganadi. O‘qitish tili — **o‘zbekcha**, barcha raqamlar, talaffuzlar
va o‘quv materiallari — **ruscha**.

## Imkoniyatlar

- **5 ta o‘quv moduli**: 0–10, 11–20, 20–100, 100–1000, 1000 va undan katta sonlar.
- **5 ta o‘yin rejimi**:
  - *Eshitib tanlang* — ruscha sonni eshitib, to‘g‘ri raqamni tanlang.
  - *Sonni tanib oling* — raqamni ko‘rib, ruscha yozilishini tanlang.
  - *Talaffuz qiling* — mikrofonga sonni ruscha ayting (Speech Recognition).
  - *Yozib ko‘ring* — raqamning ruscha yozilishini yozing.
  - *Aralash mashq* — barcha turlardan tasodifiy savollar.
- **Aqlli qiyinlik tizimi**: sonlar bilan ishlash, xato qilingan sonlarni ko‘proq takrorlash,
  modullarni bosqichma-bosqich ochish.
- **O‘qituvchi paneli**: mashqni boshqarish, diapazon tanlash, qiyinlik va savollar sonini
  belgilash, natijalarni kuzatish, progressni tozalash.
- **Statistika paneli**: jami savollar, to‘g‘ri javoblar, aniqlik, davomiy kunlar (streak),
  ochilgan modullar, zaif guruhlar, so‘nggi natijalar.
- **Ovoz tizimi**: `ru-RU` ovozi bilan brauzer sintezi (har bir son uchun eshitish tugmasi).
- **Qorong‘i/yorug‘ rejimi**, silliq animatsiyalar, moslashuvchan (responsive) dizayn.
- **Mahalliy saqlash**: barcha statistika `localStorage` da saqlanadi.

## Texnologiyalar

React + TypeScript · Tailwind CSS · Lucide iconlar · Framer Motion · Vite.
Backend/supa baza yo‘q, to‘lovli API yo‘q, autentifikatsiya yo‘q.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # ishlab chiqarish uchun yig‘ish
npm run preview  # yig‘ilgan versiyani ko‘rish
```

## Qisqa foydalanish

1. **Bosh sahifa** — statistikangiz va modullar holati.
2. **O‘rganish** — modul tanlang, har bir sonning ruscha yozilishi, talaffuzi va
   o‘zbekcha ma’nosini o‘rganing, eshitish tugmasini bosing.
3. **Mashq** — o‘yin rejimini tanlang, sozlamalarni (modul, qiyinlik, savollar soni)
   belgilang va o‘ynang.
4. **O‘qituvchi** — mashqni boshqaring va o‘quvchi natijalarini kuzating.

> Eslatma: mikrofon (talaffuz qilish) faqat qo‘llab-quvvatlovchi brauzerlarda ishlaydi
> (masalan, Chrome/Edge). Qo‘llab-quvvatlamasa, o‘zingizni baholash tugmalari chiqadi.
