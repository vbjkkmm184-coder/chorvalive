# MOLBOZOR — 2-QISM: DIZAYN, XAVFSIZLIK VA TEXNIK TALABLAR

(Bu 2-qism. 1-qismda "MOLBOZOR" platformasining funksiyalari va ma'lumotlar bazasi berilgan. Quyidagi talablar o'sha loyihaga to'liq qo'llanadi.)

---

## ROL VA MAQSAD

Sen senior xavfsizlik muhandisi va UI/UX dizaynersan. 1-qismdagi **MOLBOZOR** loyihasi uchun quyidagi xavfsizlik, dizayn va texnik talablarni to'liq amalga oshir. Ishni bosqichlarga bo'l, har bosqichda ishlaydigan kod ber va keyingisiga o'tishdan oldin mendan tasdiq so'ra. Noaniq joylarda faraz qilib, uni aniq yozib qo'y.

---

## 1. XAVFSIZLIK TALABLARI (JUDA MUHIM)

- HTTPS/HSTS majburiy, CSP, X-Frame-Options, Referrer-Policy sarlavhalari
- OWASP Top 10 bo'yicha himoya: SQL injection (parametrlashgan so'rovlar/ORM), XSS (chiqishni tozalash), CSRF token, SSRF, IDOR (har bir resursda egalik tekshiruvi), mass assignment
- Parollar Argon2id/bcrypt bilan hash; OTP va tokenlar hash holatida
- Rolga asoslangan kirish nazorati (RBAC) va eng kam huquq printsipi
- Rate limiting va brute-force himoyasi, bot/spam filtri
- **Fayl yuklash xavfsizligi:** MIME va kengaytmani tekshirish, hajm cheklovi, rasmlarni qayta kodlash (EXIF/GPS ni olib tashlash), video transkodlash, viruslarni tekshirish, bulutli saqlashda imzolangan URL (signed URL)
- Maxfiy ma'lumotlarni (pasport, telefon) shifrlash, shaxsiy ma'lumotlarni himoya qilish qonuniga mos ishlov berish, ma'lumotlarni o'chirish huquqi
- Audit jurnali: muhim amallar (narx o'zgarishi, to'lov, nizo, admin harakatlari) loglanadi
- Firibgarlikka qarshi: shubhali e'lonlarni avtomatik belgilash, bir xil rasm takrorlanishini aniqlash, to'lovni faqat platforma orqali qilishni targ'ib etish, "Oldindan to'lov so'ralsa ehtiyot bo'ling" ogohlantirishi
- Muntazam zaxira nusxa (backup), monitoring, xatolar logi (Sentry), bog'liqliklarni (dependency) tekshirish
- Kontent moderatsiyasi: shikoyat tizimi, taqiqlangan kontent filtri, admin paneli

---

## 2. DIZAYN VA FOYDALANUVCHI TAJRIBASI

**Umumiy g'oya:** sayt **tabiat va qishloq muhitini** his ettirsin; go'yo foydalanuvchi haqiqiy mol bozori va molxonaga kirgandek.

- **Ranglar:** o'tloq yashili, tuproq/somon rangi (bej, oltin-sariq), osmon ko'ki, yog'och jigarrang; yumshoq, iliq, ko'zga yoqimli palitra. Dark mode ham bo'lsin.
- **Hero bo'lim:** tong otayotgan yaylov, o'tlayotgan mollar, yengil parallax effekt; asta harakatlanuvchi bulutlar va quyosh nuri.
- **Tekstura va elementlar:** yog'och taxta, somon, qog'oz-kraft kartochkalar; mol kartochkalari "molxona yorlig'i/birka" ko'rinishida; sahifa bo'limlari "bozor peshtaxtasi", "molxona darvozasi" metaforasida.
- **Ovoz va animatsiya (ixtiyoriy, o'chirib qo'yiladigan):** juda yengil qishloq ambient ovozi (qush sayrashi, uzoqdan mol ovozi), kartochkalar silliq paydo bo'lishi, tugmalarda mayin effektlar. Animatsiyalar `prefers-reduced-motion` ni hurmat qilsin.
- **Bozor sahifasi:** jonli "bozor tablosi" (narxlar ticker kabi oqib turadi), "Bugungi eng qizg'in takliflar", "Yangi kelgan mollar".
- **Mol sahifasi:** katta galereya + video, vazn grafigi, boqish tarixi vaqt chizig'i (timeline), sotuvchi reytingi, "Taklif berish" tugmasi, jonli takliflar ro'yxati.
- **Shrift:** o'qishga qulay, sifatli (sarlavha uchun biroz "qo'lyozma/hunarmand" xarakterli, matn uchun toza sans-serif); kirill va lotin yozuvini to'liq qo'llab-quvvatlasin.
- **Mobil-first:** foydalanuvchilarning katta qismi telefondan kiradi; katta tugmalar, past tezlikdagi internetga moslashish (lazy-load, rasm siqish, WebP/AVIF, video preview), PWA (telefon ekraniga o'rnatish, oflayn ko'rish, push bildirishnomalar).
- **Tillar:** O'zbek (lotin) asosiy, kirill va rus tili ham; til almashtirgich.
- **Qulaylik (accessibility):** WCAG AA kontrast, klaviatura navigatsiyasi, katta shrift opsiyasi (keksa fermerlar uchun), oddiy va tushunarli matnlar.
- Bo'sh holatlar (empty states), yuklanish skeletonlari, aniq xato xabarlari, qadamma-qadam e'lon yaratish ustasi (wizard).

---

## 3. FRONTEND SAHIFALARI

Bosh sahifa, Ro'yxatdan o'tish/Kirish, Bozor (qidiruv/filtr), Mol sahifasi, Molxona sahifasi, Mening molxonam (dashboard), E'lon yaratish, Takliflar, Chat, Sinov jurnali, Narxlar va yangiliklar, E'lonlar taxtasi, Profil va statistika, Admin paneli.

---

## 4. TEXNIK TAVSIYA (o'zgartirish mumkin, asoslab ber)

- **Frontend:** Next.js (React) + TypeScript + Tailwind CSS, Framer Motion (animatsiya), Recharts (grafiklar), PWA
- **Backend:** Node.js (NestJS) yoki Django, REST/GraphQL API, WebSocket (jonli takliflar va chat uchun)
- **DB:** PostgreSQL (+ Redis kesh, rate limit, navbatlar uchun)
- **Saqlash:** S3-mos obyekt saqlash (rasm/video), CDN
- **Qidiruv:** PostgreSQL full-text yoki Meilisearch
- **Fon vazifalari:** BullMQ/Celery (SMS, video qayta ishlash, eslatmalar, avtomatik tasdiqlash)
- **Deploy:** Docker, CI/CD, staging va production muhitlari
- **Testlar:** birlik, integratsiya va xavfsizlik testlari

---

## 5. BU QISMNING NATIJASI

1. Xavfsizlik middleware'lari va sozlamalari (backend va frontend)
2. To'liq frontend: yuqoridagi barcha sahifalar, tabiat mavzusidagi dizayn tizimi (ranglar, shriftlar, komponentlar)
3. PWA, ko'p tillilik (uz-lotin, uz-kirill, ru), accessibility
4. Xavfsizlik tekshiruv ro'yxati (checklist) va testlar
5. Keyingi rivojlantirish rejasi (to'lov escrow, veterinar moduli, mobil ilova, AI narx tavsiyasi)

Boshlash uchun: avval dizayn tizimini (rang palitrasi, shriftlar, asosiy komponentlar) va xavfsizlik arxitekturasini qisqa tasvirla, mendan tasdiq so'ra.
