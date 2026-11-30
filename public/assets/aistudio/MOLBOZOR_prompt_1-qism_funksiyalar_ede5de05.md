# MOLBOZOR — 1-QISM: ASOSIY FUNKSIYALAR VA MA'LUMOTLAR BAZASI

(Bu 1-qism. Dizayn, xavfsizlik va texnik talablar 2-qismda beriladi. Ikkalasini ketma-ket bering.)

---

## ROL VA MAQSAD

Sen senior full-stack arxitektor va backend muhandisisan. Menga **"MOLBOZOR" (ish nomi)** nomli to'liq, ishlashga tayyor onlayn platforma yarat. Bu platforma chorva mollari (qoramol, qo'y, echki, ot, tuya va boshqalar) savdosi uchun **raqamli mol bozori va elektron molxona tizimi**dir.

Ishlash tartibi: avval qisqa arxitektura rejasini ber, keyin bosqichma-bosqich (1-bosqich: auth + DB, 2-bosqich: molxona, 3-bosqich: sotuv va takliflar, ...) ishlaydigan kod yoz. Har bosqich oxirida test va ishga tushirish yo'riqnomasini ber va keyingisiga o'tishdan oldin mendan tasdiq so'ra. Noaniq joylarda faraz qilib, uni aniq yozib qo'y. Xavfsizlik va dizayn talablari 2-qismda keladi, lekin arxitekturani shunga mos qilib loyihala.

---

## 1. FOYDALANUVCHI ROLLARI

1. **Fermer (molxona egasi):** mollarini boqadi, sotadi.
2. **Olib-sotar (savdogar):** mol sotib oladi, qayta sotadi, bozor narxlarini kiritadi.
3. **Xaridor (oddiy odam):** mol sotib oladi (qurbonlik, go'sht, sut va h.k. uchun).
4. **Admin/Moderator:** kontentni tekshiradi, nizolarni hal qiladi, foydalanuvchilarni bloklaydi.
5. **Veterinar (ixtiyoriy, kengaytma):** mol sog'lig'ini tasdiqlaydi, "Veterinar tasdiqlagan" belgisi beradi.

Bir foydalanuvchi bir nechta rolga ega bo'lishi mumkin (masalan, fermer + xaridor). Rol ro'yxatdan o'tishda tanlanadi, keyin profildan qo'shimcha rol so'rash mumkin.

---

## 2. RO'YXATDAN O'TISH VA KIRISH (SMS TASDIQLASH)

- Telefon raqam (+998) orqali ro'yxatdan o'tish, **SMS OTP** (6 xonali, 3 daqiqa amal qiladi, bir martalik). SMS provayderi: Eskiz.uz yoki Playmobile (adapter pattern, osongina almashtiriladigan; test rejimi bilan).
- Ro'yxatdan o'tishda: ism, familiya, viloyat/tuman, rol tanlash, parol (yoki faqat OTP bilan kirish).
- OTP uchun rate limit (1 raqamga soatiga 5 ta SMS, IP bo'yicha ham cheklov), noto'g'ri urinishlarda vaqtinchalik blok, CAPTCHA.
- Sessiya: qisqa muddatli access token + refresh token (httpOnly, Secure, SameSite cookie), qurilmalar ro'yxati va "barcha qurilmalardan chiqish".
- Ixtiyoriy 2FA (sotuvchilar va admin uchun majburiy).
- Olib-sotar va fermer uchun **"Tasdiqlangan profil"** jarayoni: pasport/ID rasmi va molxona manzili (admin tekshiradi, maxfiy saqlanadi).

---

## 3. ELEKTRON MOLXONA (Fermer/Olib-sotarning shaxsiy bo'limi)

**3.1. Molxona profili:** nomi, manzil (xarita), tavsif, muqova rasmi, ish yillari, mol turlari, aloqa.

**3.2. Mol kartochkasi (har bir mol uchun):**
- Yagona ID va birka (quloq biykasi) raqami, tur, zot (Simmental, Golshtin, Qora-ola, Hisori, Jaydari, Qorako'l, Saanen va h.k.), jinsi, tug'ilgan sana/taxminiy yosh
- Vazn tarixi (grafik), bo'yi, rangi, belgilari
- Sog'liq holati, emlashlar jadvali, davolashlar, veterinariya ma'lumotnomasi (fayl yuklash)
- Maqsad: go'sht / sut / nasl / qurbonlik
- Sut sigirlari uchun: kunlik sut miqdori, yog'lilik, tug'ish sanasi, **homiladorlik va taxminiy tug'ish sanasi**
- Ota-ona ma'lumoti (nasl shajarasi)
- Xarid narxi va xarajatlar (foyda hisobi uchun)
- Holati: *Boqilmoqda / Sotuvga qo'yilgan / Band qilingan / Sinov muddatida / Sotilgan / Nobud bo'lgan*

**3.3. Boqish va parvarish jurnali:** har bir mol yoki guruh uchun ozuqa turi (yem, pichan, silos, omuxta), miqdor, narx, sana; xarajat avtomatik hisoblanadi. Ozuqa rejasini eslatma sifatida sozlash.

**3.4. Yangiliklar/Lenta:** fermer o'z molxonasida rasm va video bilan yangilik joylaydi ("bugun bo'rdoqiga olindi", "vazni 40 kg oshdi"). Xaridorlar molxonaga **obuna** bo'lib kuzatadi. Bu mol rivojini ko'rib ishonch hosil qilish imkonini beradi.

**3.5. Ommaviy/yopiq sozlamalar:** qaysi mollar va ma'lumotlar ommaga ko'rinishini fermer o'zi belgilaydi.

**3.6. Hisobotlar:** mol soni (tur bo'yicha), umumiy xarajat, daromad, foyda/zarar, har bir mol bo'yicha rentabellik; Excel/PDF eksport.

---

## 4. SOTUV VA TAKLIF (NARX BAHOLASH) TIZIMI

1. Sotuvchi molni **e'lon** qiladi: kamida 3 ta rasm, ixtiyoriy video (qisqa, 60 soniya), vazn, boshlang'ich narx, "kelishiladi" opsiyasi, joylashuv, yetkazib berish imkoniyati.
2. Xaridorlar va olib-sotarlar **narx taklifi (offer/bid)** beradi. Sotuvchi barcha takliflarni ko'radi: taklif miqdori, taklif beruvchining reytingi va tarixi.
3. **Taklif muddati:** sotuvchi e'lon muddatini belgilaydi (masalan 3 kun). Muddat tugagach sotuvchi **eng yaxshi narxni tanlaydi** (yoki qarshi taklif beradi). Jonli yangilanish (WebSocket).
4. **Ichki chat** (rasm/ovoz yuborish bilan); telefon raqam faqat kelishuvdan keyin ochiladi (firibgarlikdan himoya).
5. Kelishuv statuslari: Taklif → Qabul qilindi → Band qilindi (zalog) → Topshirildi → **Sinov haftasi** → Yakunlandi / Nizo.

### 4.1. SINOV HAFTASI (muhim qoida)
- Har bir sotuvdan keyin xaridorga **kamida 7 kunlik sinov muddati** beriladi.
- Sog'in sigir va tug'adigan mollar uchun: xaridor sutni sog'ib ko'radi, sut miqdori/sifati va sog'liq holatini **sinov jurnaliga** yozadi (sana, sut miqdori, rasm/video).
- Sinov davrida **to'lov himoyasi (escrow)**: pul platforma orqali ushlab turiladi (Click/Payme/Uzcard uchun tayyor arxitektura), sinov tugagach va xaridor tasdiqlagach sotuvchiga o'tkaziladi. Agar to'lov integratsiyasi hozircha bo'lmasa, "kelishuv + tasdiqlash" oqimini yarat va escrow'ni keyingi bosqichga qoldir.
- Xaridor muammo topsa (yashirin kasallik, va'da qilingan sut chiqmasligi), **nizo ochadi**, dalil yuklaydi, sotuvchi javob beradi, admin hal qiladi (qaytarish, narxni qisman kamaytirish, rad etish).
- Sinov tugagach xaridor "Tasdiqlayman" bosadi yoki 7 kundan keyin avtomatik tasdiqlanadi (nizo ochilmagan bo'lsa).

---

## 5. BAHOLASH VA ISHONCH TIZIMI

- Faqat **yakunlangan kelishuvdan keyin** xaridor sotuvchini baholaydi (1-5 yulduz + izoh + rasm). Sotuvchi ham xaridorni baholaydi.
- Soxta baholarga qarshi: bitta kelishuvga bitta baho, faqat haqiqiy tranzaksiya ishtirokchilari baholay oladi, shubhali naqshlarni aniqlash.
- Molxona reytingi: o'rtacha ball, sharhlar soni, muvaffaqiyatli kelishuvlar soni, nizolar ulushi, javob berish tezligi.
- Nishonlar: "Tasdiqlangan", "Ishonchli savdogar", "Yil fermeri" va h.k.
- Reyting bo'yicha qidiruvda saralash va filtr.

---

## 6. BOZOR NARXLARI VA YANGILIKLAR

- **Olib-sotarlar** har kuni/haftada **bozor narxlarini kiritadi**: bozor nomi (viloyat/shahar bo'yicha), mol turi, tirik vazn narxi (so'm/kg), bosh narxi, talab holati (yuqori/o'rtacha/past), izoh va bozor suratlari.
- Moderatsiya: yangi narx boshqa foydalanuvchilar tomonidan "tasdiqlanadi/shubhali" deb belgilanadi, g'alati narxlar (outlier) avtomatik belgilanadi.
- **Narx grafiklari:** kunlik/haftalik/oylik dinamika, viloyatlar taqqoslash, mavsumiy o'zgarish (Qurbon hayiti oldidan narx o'sishi).
- **Bozor yangiliklari lentasi:** olib-sotarlar matn/rasm/video bilan bozordagi ahvolni yozadi.
- Foydalanuvchi kerakli mol turi va hududga **narx bildirishnomasi** (alert) o'rnatadi.

---

## 7. E'LONLAR TAXTASI (ODDIY ODAMLAR UCHUN)

- Oddiy foydalanuvchi o'z mollarini yoki **"Olaman" talab e'loni**ni qo'yishi mumkin.
- Maxsus bo'lim: **"Qaysi olib-sotar yaxshi narxga oladi?"** Foydalanuvchi o'z molini (rasm, vazn, hudud) joylaydi, olib-sotarlar narx taklif qiladi. Bu teskari auksion: sotuvchi eng yuqori taklifni tanlaydi.
- Olib-sotarlar o'z "sotib olish narxlari"ni e'lon qilishi mumkin ("Bugun 1 kg tirik vazn 55 000 so'mdan olamiz").
- Filtr: viloyat/tuman, tur, zot, vazn, narx, reyting, veterinar tasdig'i.
- E'lon muddati, "yuqoriga ko'tarish", saqlab qo'yish (sevimlilar), shikoyat qilish tugmasi.

---

## 8. STATISTIKA VA PROFIL PANELI

Har bir foydalanuvchi o'z profilida **dashboard** ko'radi:
- Fermer: mol soni, tur bo'yicha taqsimot, oylik xarajat/daromad, sotuvlar tarixi, o'rtacha sotuv narxi, ko'rishlar va takliflar soni, reyting dinamikasi.
- Olib-sotar: xaridlar/sotuvlar, foyda, aylanma, kiritgan narxlar soni, ishonch reytingi.
- Xaridor: xaridlar tarixi, sevimlilar, obunalar, narx alertlari.
- Admin: foydalanuvchilar, tranzaksiyalar, nizolar, shikoyatlar, firibgarlik signallari.

Grafiklar: chiziqli, ustunli, doiraviy; davr filtri; PDF/Excel eksport.

---

## 9. MA'LUMOTLAR BAZASI

Quyidagi jadvallarni (munosabatlari, indekslari va cheklovlari bilan) loyihala: `users`, `roles`, `otp_codes`, `sessions`, `farms`, `animals`, `animal_weights`, `animal_health_records`, `animal_feed_logs`, `farm_posts`, `media`, `listings`, `offers`, `deals`, `trial_logs`, `disputes`, `reviews`, `market_places`, `market_prices`, `market_news`, `wanted_ads`, `follows`, `favorites`, `price_alerts`, `notifications`, `messages`, `reports`, `audit_logs`.

---

## 10. BU QISMNING NATIJASI

1. Arxitektura diagrammasi va papka tuzilmasi
2. DB sxemasi (migratsiyalar bilan)
3. Backend API (barcha modullar uchun)
4. SMS integratsiyasi (test rejimi bilan)
5. `.env.example`, ishga tushirish yo'riqnomasi, seed ma'lumotlar (demo molxonalar, mollar, narxlar)

Boshlash uchun: avval arxitektura rejasini va texnologiya tanlovini ber, mendan tasdiq so'ra.
