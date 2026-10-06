// Demo clinic data used by the seed and as a fallback when settings are missing.
// Everything here can be changed later from Admin → Sozlamalar.

export const DEFAULT_SETTINGS = {
  clinicName: "DentaCare",
  phone: "+998712001020",
  telegramUsername: "dentacare_uz",
  instagram: "dentacare.uz",
  address: {
    uz: "Toshkent sh., Yunusobod tumani, Amir Temur koʻchasi, 107",
    ru: "г. Ташкент, Юнусабадский район, ул. Амира Темура, 107",
    en: "107 Amir Temur St., Yunusabad district, Tashkent",
  },
  workingHours: {
    uz: "Du–Sha: 09:00–18:00 · Yakshanba: dam olish",
    ru: "Пн–Сб: 09:00–18:00 · Воскресенье: выходной",
    en: "Mon–Sat: 09:00–18:00 · Sunday: closed",
  },
  mapUrl: "https://yandex.uz/maps/?text=Amir%20Temur%20107%20Tashkent",
  mapEmbedUrl: "https://yandex.uz/map-widget/v1/?ll=69.2797%2C41.3385&z=15&pt=69.2797%2C41.3385%2Cpm2blm",
  stats: [
    { value: "8+", label: { uz: "Yillik tajriba", ru: "Лет опыта", en: "Years of experience" } },
    { value: "5 000+", label: { uz: "Mamnun mijozlar", ru: "Довольных пациентов", en: "Happy patients" } },
    { value: "8", label: { uz: "Xizmat turlari", ru: "Видов услуг", en: "Services" } },
    { value: "24/7", label: { uz: "Onlayn qabul", ru: "Онлайн-запись", en: "Online booking" } },
  ],
  autoConfirm: false,
  slotStepMin: 30,
  bookingHorizonDays: 30,
  minLeadMinutes: 120,
  cancelCutoffHours: 3,
  reminderHours: [24, 2],
};

export type ClinicStat = { value: string; label: { uz: string; ru: string; en?: string } };
