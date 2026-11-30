import type {
  Currency,
  DemandStatus,
  Language,
  LivestockGender,
  LivestockPurpose,
  LivestockSpecies,
  LivestockStatus,
  UpdateCategory,
  UserRole,
} from './types';

export const USD_RATE_UZS = 12850;

export const UZBEKISTAN_REGIONS = [
  'Toshkent viloyati',
  'Toshkent shahri',
  'Samarqand',
  'Farg\'ona',
  'Andijon',
  'Namangan',
  'Qashqadaryo',
  'Surxondaryo',
  'Buxoro',
  'Navoiy',
  'Jizzax',
  'Sirdaryo',
  'Xorazm',
  'Qoraqalpog\'iston',
];

export const SPECIES_LIST: LivestockSpecies[] = [
  'qoramol',
  'qoy',
  'echki',
  'ot',
  'tuya',
  'parranda',
];

export function formatMoney(amountUzs: number, currency: Currency, lang: Language): string {
  const safe = Number.isFinite(amountUzs) ? Math.max(0, amountUzs) : 0;
  if (currency === 'USD') {
    const usd = Math.round(safe / USD_RATE_UZS);
    return `$${usd.toLocaleString('en-US')}`;
  }
  const formatted = Math.round(safe).toLocaleString('ru-RU');
  return lang === 'uz' ? `${formatted} so'm` : `${formatted} сум`;
}

export function formatShortDate(val: unknown, lang: Language): string {
  if (!val) return '';
  let date: Date;
  if (val instanceof Date) {
    date = val;
  } else if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    date = (val as { toDate: () => Date }).toDate();
  } else {
    date = new Date(String(val));
  }
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(lang === 'uz' ? 'uz-UZ' : 'ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const SPECIES_LABELS: Record<LivestockSpecies, { uz: string; ru: string }> = {
  qoramol: { uz: 'Qoramol', ru: 'КРС (Коровы и быки)' },
  qoy: { uz: "Qo'y / Qo'chqor", ru: 'Овцы и бараны' },
  echki: { uz: 'Echki', ru: 'Козы' },
  ot: { uz: 'Ot', ru: 'Лошади' },
  tuya: { uz: 'Tuya', ru: 'Верблюды' },
  parranda: { uz: 'Parranda', ru: 'Птица' },
};

export const PURPOSE_LABELS: Record<LivestockPurpose, { uz: string; ru: string }> = {
  sotuvda: { uz: 'Hozir sotuvda', ru: 'В продаже сейчас' },
  soyish_gosht: { uz: "Go'shtga / So'yishga", ru: 'На мясо / убой' },
  boqilmoqda: { uz: 'Yemlanib boqilmoqda', ru: 'На откорме' },
};

export const STATUS_LABELS: Record<LivestockStatus, { uz: string; ru: string }> = {
  active: { uz: 'Sotuvda', ru: 'Активно' },
  fattening: { uz: 'Yemlanmoqda', ru: 'На откорме' },
  sold: { uz: 'Sotildi', ru: 'Продано' },
};

export const GENDER_LABELS: Record<LivestockGender, { uz: string; ru: string }> = {
  erkak: { uz: 'Erkak (Buqa / Qo\'chqor)', ru: 'Самец' },
  urgochi: { uz: "Urg'ochi (Sigir / Sovliq)", ru: 'Самка' },
};

export const ROLE_LABELS: Record<UserRole, { uz: string; ru: string }> = {
  fermer: { uz: 'Fermer xo\'jaligi', ru: 'Фермерское хозяйство' },
  olib_sotar: { uz: 'Chorva olib-sotari', ru: 'Трейдер скота' },
  xaridor: { uz: 'Xaridor / Qassob', ru: 'Покупатель / Мясник' },
};

export const UPDATE_CATEGORY_LABELS: Record<UpdateCategory, { uz: string; ru: string }> = {
  yemlash: { uz: 'Yemlash ratsioni', ru: 'Рацион откорма' },
  vazn: { uz: 'Vazn nazorati', ru: 'Контроль веса' },
  emlash: { uz: 'Veterinariya / Emlash', ru: 'Ветеринария' },
  umumiy: { uz: 'Molxona yangiligi', ru: 'Новость хозяйства' },
};

export const DEMAND_LABELS: Record<DemandStatus, { uz: string; ru: string }> = {
  faol: { uz: 'Talab yuqori', ru: 'Высокий спрос' },
  ortacha: { uz: "O'rtacha bozor", ru: 'Средний рынок' },
  sust: { uz: 'Savdo sust', ru: 'Низкий спрос' },
};

export const T = {
  uz: {
    navMarket: 'Chorva Bozori',
    navBarn: 'Elektron Molxonam',
    navPulse: 'Bozor Narxlari',
    navStats: 'Statistika',
    signIn: 'Google orqali kirish',
    signOut: 'Chiqish',
    heroTitle: "O'zbekistonning raqamli elektron molxona va chorva savdo maydoni",
    heroSubtitle: "Fermerlar va olib-sotarlar o'z molxonasini yuritadi, yemlash jarayoni va videolarini ulashadi. Xaridorlar narx taklif qiladi — eng maqbul narxda sotiladi.",
    heroCtaMarket: "Mollarni ko'rish",
    heroCtaBarn: 'Molxona ochish',
    metricActiveHead: 'Faol chorva boshlari',
    metricAvgLive: "O'rtacha tirik vazn (1 kg)",
    metricBarns: 'Elektron molxonalar',
    metricReports: 'Jonli bozor xabarlari',
    searchPlaceholder: "Zot, molxona, viloyat yoki sarlavha bo'yicha qidiring...",
    allSpecies: 'Barcha turlar',
    allPurposes: 'Barcha maqsadlar',
    allRegions: 'Barcha viloyatlar',
    askingPrice: "Boshlang'ich narx",
    highestBid: 'Eng yuqori taklif',
    noBidsYet: 'Hali taklif yo\'q',
    bidsCount: 'ta taklif',
    weight: 'Tirik vazn',
    age: 'Yoshi',
    months: 'oy',
    breed: 'Zoti',
    purpose: 'Maqsadi',
    feedingPlan: 'Yemlash va boqish rejimi',
    dailyGain: 'Kunlik vazn qo\'shishi',
    viewDetails: "Ko'rish va narx taklif qilish",
    makeOfferTitle: 'Narx taklif qilish',
    yourOfferUzs: "Taklifingiz (so'mda)",
    offerNotePlaceholder: "Izoh yoki aloqa uchun eslatma (masalan: bugun kelib ko'rib olaman)...",
    submitOffer: 'Narx taklifini yuborish',
    signInToBid: "Haqiqiy narx taklif qilish uchun Google orqali kiring",
    ownListingNote: "Bu sizning molingiz. Kelgan takliflarni Elektron Molxonam bo'limidan boshqaring.",
    soldBanner: "Ushbu mol sotilgan",
    soldFor: "Sotilgan narx",
    watchVideo: "Videoni ko'rish",
    barnDiaryTitle: "Molxona kundaligi va yemlash yangiliklari",
    noDiaryEntries: "Ushbu mol bo'yicha hali yemlash yangiliklari kiritilmagan.",
    barnHeaderSubtitle: "Podangizni boshqaring, yemlash jarayonini yozib boring va xaridorlar takliflarini qabul qiling.",
    addLivestockBtn: "+ Yangi mol qo'shish",
    postUpdateBtn: '+ Yangilik yuklash',
    tabHerd: 'Poda ro\'yxati',
    tabBids: 'Kelgan takliflar',
    tabDiary: 'Molxona yangiliklari',
    tabMyBids: 'Mening takliflarim',
    recordOfflineBid: '+ Tashqi xaridor taklifi',
    acceptBestOffer: 'Shu narxda sotish',
    rejectOffer: 'Rad etish',
    pending: 'Kutilmoqda',
    accepted: 'Qabul qilindi (Sotildi)',
    rejected: 'Rad etildi',
    onlineBid: 'Onlayn taklif',
    offlineBid: 'Qayd etilgan taklif',
    marketPulseTitle: 'Jonli Mol Bozori Narxlari va Yangiliklari',
    marketPulseSubtitle: "Viloyatlar va tuman mol bozorlaridagi bugungi tirik vazn, go'sht narxlari va savdo holati — bevosita olib-sotarlardan.",
    addReportBtn: '+ Bozor narxini kiritish',
    colMarket: 'Bozor va Viloyat',
    colSpecies: 'Chorva turi',
    colLiveKg: 'Tirik vazn (1 kg)',
    colMeatKg: "Go'sht (1 kg)",
    colAvgHead: "O'rtacha 1 bosh",
    colDemand: 'Bozor holati',
    statsTitle: 'Profil va Sotuv Statistikasi',
    statsSubtitle: "Barcha yakunlangan sotuvlar, daromad dinamikasi va elektron molxona sozlamalari.",
    kpiTotalRevenue: 'Jami sotuv aylanmasi',
    kpiSoldCount: 'Sotilgan mollar',
    kpiAvgPrice: "O'rtacha sotuv narxi",
    kpiActiveHerd: 'Molxonadagi faol poda',
    salesHistoryTitle: 'Yakunlangan sotuvlar arxivi',
    noSalesYet: "Hali yakunlangan sotuvlar yo'q. Kelgan narx takliflaridan birini qabul qilganingizda statistika avtomatik shakllanadi.",
    profileSettingsTitle: 'Elektron Molxona Profili',
    saveProfile: 'Saqlash',
    saving: 'Saqlanmoqda...',
    cancel: 'Bekor qilish',
    delete: "O'chirish",
    edit: 'Tahrirlash',
    showcaseLabel: 'Namuna',
    liveLabel: 'Jonli',
    quickSeedBtn: "Namunaviy 3 ta mol qo'shish",
    emptyHerdTitle: "Elektron molxonangizda hali mollar yo'q",
    emptyHerdDesc: "Birinchi molingizni qo'shing yoki tezkor boshlash uchun namunaviy mollarni yuklang.",
    pricePerKg: "1 kg ga to'g'ri keladi",
    footerNote: "ChorvaLive.uz — O'zbekiston chorvadorlari va olib-sotarlarining ochiq raqamli platformasi.",
  },
  ru: {
    navMarket: 'Скотный рынок',
    navBarn: 'Мой хлев',
    navPulse: 'Цены рынков',
    navStats: 'Статистика',
    signIn: 'Войти через Google',
    signOut: 'Выйти',
    heroTitle: 'Цифровой электронный хлев и торговая площадка скота Узбекистана',
    heroSubtitle: 'Фермеры и трейдеры ведут учет поголовья, публикуют рацион откорма и видео. Покупатели предлагают цену — продажа закрывается по лучшей ставке.',
    heroCtaMarket: 'Смотреть скот',
    heroCtaBarn: 'Открыть свой хлев',
    metricActiveHead: 'Активных голов скота',
    metricAvgLive: 'Средний живой вес (1 кг)',
    metricBarns: 'Электронных хлевов',
    metricReports: 'Сводок с рынков',
    searchPlaceholder: 'Поиск по породе, хозяйству, региону или названию...',
    allSpecies: 'Все виды',
    allPurposes: 'Все назначения',
    allRegions: 'Все регионы',
    askingPrice: 'Начальная цена',
    highestBid: 'Лучшее предложение',
    noBidsYet: 'Предложений пока нет',
    bidsCount: 'предл.',
    weight: 'Живой вес',
    age: 'Возраст',
    months: 'мес.',
    breed: 'Порода',
    purpose: 'Назначение',
    feedingPlan: 'Рацион и режим откорма',
    dailyGain: 'Суточный привес',
    viewDetails: 'Подробнее и предложить цену',
    makeOfferTitle: 'Предложить цену',
    yourOfferUzs: 'Ваша цена (в сумах)',
    offerNotePlaceholder: 'Комментарий покупателя (например: готов забрать сегодня)...',
    submitOffer: 'Отправить предложение',
    signInToBid: 'Войдите через Google, чтобы отправить реальное предложение',
    ownListingNote: 'Это ваше животное. Управляйте ставками в разделе «Мой хлев».',
    soldBanner: 'Животное продано',
    soldFor: 'Цена продажи',
    watchVideo: 'Смотреть видео',
    barnDiaryTitle: 'Дневник хозяйства и новости откорма',
    noDiaryEntries: 'По этому животному пока нет записей об откорме.',
    barnHeaderSubtitle: 'Управляйте поголовьем, фиксируйте откорм и принимайте лучшие предложения покупателей.',
    addLivestockBtn: '+ Добавить скот',
    postUpdateBtn: '+ Новость хлева',
    tabHerd: 'Поголовье',
    tabBids: 'Входящие ставки',
    tabDiary: 'Новости хлева',
    tabMyBids: 'Мои ставки',
    recordOfflineBid: '+ Внешнее предложение',
    acceptBestOffer: 'Продать по этой цене',
    rejectOffer: 'Отклонить',
    pending: 'Ожидает',
    accepted: 'Принято (Продано)',
    rejected: 'Отклонено',
    onlineBid: 'Онлайн ставка',
    offlineBid: 'Записанная ставка',
    marketPulseTitle: 'Живые цены и новости скотных рынков',
    marketPulseSubtitle: 'Актуальные цены на живой вес, мясо и состояние торговли на базарах Узбекистана напрямую от трейдеров.',
    addReportBtn: '+ Добавить сводку рынка',
    colMarket: 'Рынок и Регион',
    colSpecies: 'Вид скота',
    colLiveKg: 'Живой вес (1 кг)',
    colMeatKg: 'Мясо (1 кг)',
    colAvgHead: 'Средняя за голову',
    colDemand: 'Спрос',
    statsTitle: 'Профиль и статистика продаж',
    statsSubtitle: 'Архив завершенных сделок, динамика выручки и настройки электронного хлева.',
    kpiTotalRevenue: 'Общая выручка',
    kpiSoldCount: 'Продано голов',
    kpiAvgPrice: 'Средняя цена сделки',
    kpiActiveHerd: 'Активно в хлеву',
    salesHistoryTitle: 'Архив завершенных продаж',
    noSalesYet: 'Завершенных продаж пока нет. Примите лучшее предложение покупателя, чтобы сделка попала в статистику.',
    profileSettingsTitle: 'Настройки электронного хлева',
    saveProfile: 'Сохранить',
    saving: 'Сохранение...',
    cancel: 'Отмена',
    delete: 'Удалить',
    edit: 'Изменить',
    showcaseLabel: 'Пример',
    liveLabel: 'В базе',
    quickSeedBtn: 'Добавить 3 примера скота',
    emptyHerdTitle: 'В вашем электронном хлеву пока нет животных',
    emptyHerdDesc: 'Добавьте первое животное вручную или загрузите 3 готовых примера для быстрого старта.',
    pricePerKg: 'за 1 кг живого веса',
    footerNote: 'ChorvaLive.uz — открытая цифровая платформа фермеров и скотоводов Узбекистана.',
  },
} as const;
