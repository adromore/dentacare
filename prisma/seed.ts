// Demo data for development and client demos.
// Run: npm run db:seed  (wipes clinic data, keeps the schema)
import "dotenv/config";
import { PrismaClient, type AppointmentStatus, type BookingSource } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { DEFAULT_SETTINGS } from "../src/server/defaults";
import { hashPassword } from "../src/server/auth/password";
import { addDays, dateKeyToDbDate, fromLocal, todayKey, weekdayOf } from "../src/lib/time";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const unsplash = (id: string) => `https://images.unsplash.com/${id}?w=480&h=480&fit=crop&crop=faces&q=80&auto=format`;

const SERVICES = [
  {
    slug: "tish-tozalash",
    category: "hygiene",
    image: "/illustrations/cleaning.svg",
    priceType: "FIXED" as const,
    price: 350_000,
    durationMin: 40,
    name: { uz: "Tish tozalash", ru: "Чистка зубов" },
    short: { uz: "Professional gigiyena", ru: "Профессиональная гигиена" },
    description: {
      uz: "Ultratovush va Air Flow yordamida tish toshlari va karashni olib tashlash, tishlarni silliqlash va ftorlash. Har 6 oyda tavsiya etiladi.",
      ru: "Удаление зубного камня и налёта ультразвуком и Air Flow, полировка и фторирование. Рекомендуется каждые 6 месяцев.",
    },
    benefits: {
      uz: ["Tish toshlarini tozalash", "Ogʻiz gigiyenasini yaxshilash", "Toza va sogʻlom tabassum"],
      ru: ["Удаление зубного камня", "Улучшение гигиены полости рта", "Чистая и здоровая улыбка"],
    },
  },
  {
    slug: "plomba",
    category: "therapy",
    image: "/illustrations/filling.svg",
    priceType: "FROM" as const,
    price: 300_000,
    durationMin: 60,
    name: { uz: "Plomba qoʻyish", ru: "Пломбирование" },
    short: { uz: "Kariesni davolash", ru: "Лечение кариеса" },
    description: {
      uz: "Kariesni ogʻriqsiz davolash va tish rangiga mos zamonaviy fotopolimer plomba qoʻyish.",
      ru: "Безболезненное лечение кариеса и установка современной светоотверждаемой пломбы в цвет зуба.",
    },
    benefits: {
      uz: ["Ogʻriqsiz anesteziya", "Tish rangiga mos material", "Uzoq muddatli natija"],
      ru: ["Безболезненная анестезия", "Материал в цвет зуба", "Долговечный результат"],
    },
  },
  {
    slug: "implantatsiya",
    category: "surgery",
    image: "/illustrations/implant.svg",
    priceType: "FROM" as const,
    price: 4_500_000,
    durationMin: 90,
    name: { uz: "Tish implantatsiyasi", ru: "Имплантация зубов" },
    short: { uz: "Yoʻqolgan tishni tiklash", ru: "Восстановление утраченного зуба" },
    description: {
      uz: "Yoʻqolgan tish oʻrniga titan implant va tabiiy koʻrinishdagi koronka oʻrnatish. Rentgen va davolash rejasi bilan.",
      ru: "Установка титанового импланта и коронки естественного вида на месте утраченного зуба. С рентгеном и планом лечения.",
    },
    benefits: {
      uz: ["Sertifikatlangan implantlar", "Tabiiy koʻrinish", "Umrbod kafolat"],
      ru: ["Сертифицированные импланты", "Естественный вид", "Пожизненная гарантия"],
    },
  },
  {
    slug: "ortodontiya",
    category: "orthodontics",
    image: "/illustrations/braces.svg",
    priceType: "FROM" as const,
    price: 3_500_000,
    durationMin: 60,
    name: { uz: "Ortodontiya (Breket)", ru: "Ортодонтия (брекеты)" },
    short: { uz: "Tishlarni tekislash", ru: "Выравнивание зубов" },
    description: {
      uz: "Metall, keramik va safir breket tizimlari hamda elayner yordamida tishlar qatorini tekislash va prikusni toʻgʻrilash.",
      ru: "Выравнивание зубного ряда и исправление прикуса металлическими, керамическими, сапфировыми брекетами и элайнерами.",
    },
    benefits: {
      uz: ["Chiroyli va tekis tishlar", "Toʻgʻri prikus", "Bolalar va kattalar uchun"],
      ru: ["Красивые ровные зубы", "Правильный прикус", "Для детей и взрослых"],
    },
  },
  {
    slug: "oqartirish",
    category: "aesthetic",
    image: "/illustrations/whitening.svg",
    priceType: "FIXED" as const,
    price: 1_200_000,
    durationMin: 60,
    name: { uz: "Tishlarni oqartirish", ru: "Отбеливание зубов" },
    short: { uz: "4–8 tonga oqroq", ru: "Светлее на 4–8 тонов" },
    description: {
      uz: "Klinikada xavfsiz professional oqartirish — bir seansda tishlar bir necha tonga oqaradi.",
      ru: "Безопасное профессиональное отбеливание в клинике — зубы светлее на несколько тонов за один сеанс.",
    },
    benefits: {
      uz: ["Bir seansda natija", "Emal uchun xavfsiz", "Yorqin tabassum"],
      ru: ["Результат за один сеанс", "Безопасно для эмали", "Сияющая улыбка"],
    },
  },
  {
    slug: "estetik-stomatologiya",
    category: "aesthetic",
    image: "/illustrations/aesthetic.svg",
    priceType: "FROM" as const,
    price: 1_800_000,
    durationMin: 90,
    name: { uz: "Estetik stomatologiya", ru: "Эстетическая стоматология" },
    short: { uz: "Vinir va restavratsiya", ru: "Виниры и реставрация" },
    description: {
      uz: "Vinirlar, badiiy restavratsiya va tabassum dizayni — shakli va rangi mukammal tishlar.",
      ru: "Виниры, художественная реставрация и дизайн улыбки — идеальная форма и цвет зубов.",
    },
    benefits: {
      uz: ["Tabassum dizayni", "Keramik vinirlar", "Tabiiy natija"],
      ru: ["Дизайн улыбки", "Керамические виниры", "Естественный результат"],
    },
  },
  {
    slug: "bolalar-stomatologiyasi",
    category: "kids",
    image: "/illustrations/kids.svg",
    priceType: "FROM" as const,
    price: 200_000,
    durationMin: 30,
    name: { uz: "Bolalar stomatologiyasi", ru: "Детская стоматология" },
    short: { uz: "Qoʻrqmasdan davolanamiz", ru: "Лечим без страха" },
    description: {
      uz: "Sut tishlarini davolash, germetizatsiya va profilaktika. Bolalar uchun doʻstona muhit va oʻyin shaklidagi yondashuv.",
      ru: "Лечение молочных зубов, герметизация и профилактика. Дружелюбная атмосфера и игровой подход.",
    },
    benefits: {
      uz: ["Doʻstona muhit", "Ogʻriqsiz davolash", "Profilaktika maslahatlari"],
      ru: ["Дружелюбная атмосфера", "Лечение без боли", "Советы по профилактике"],
    },
  },
  {
    slug: "konsultatsiya",
    category: "diagnostics",
    image: "/illustrations/consultation.svg",
    priceType: "FREE" as const,
    price: 0,
    durationMin: 30,
    name: { uz: "Konsultatsiya", ru: "Консультация" },
    short: { uz: "Koʻrik va davolash rejasi", ru: "Осмотр и план лечения" },
    description: {
      uz: "Shifokor koʻrigi, muammo tashxisi va aniq narxlar bilan davolash rejasi. Birinchi konsultatsiya bepul.",
      ru: "Осмотр врача, диагностика и план лечения с точными ценами. Первая консультация бесплатно.",
    },
    benefits: {
      uz: ["Shifokor koʻrigi", "Davolash rejasi", "Narxlar boʻyicha maslahat"],
      ru: ["Осмотр врача", "План лечения", "Консультация по ценам"],
    },
  },
];

type Week = Record<number, [string, string, string?, string?]>;
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const weekdays = (days: number[], start: string, end: string, breakStart?: string, breakEnd?: string): Week =>
  Object.fromEntries(days.map((d) => [d, [start, end, breakStart, breakEnd]]));

const DOCTORS = [
  {
    name: "Dr. Akmaljon Rashidov",
    photo: unsplash("photo-1729162128021-f37dca3ff30d"),
    specialty: { uz: "Implantolog, jarroh", ru: "Имплантолог, хирург" },
    bio: {
      uz: "Dental implantatsiya va murakkab jarrohlik amaliyotlari boʻyicha mutaxassis. 1500 dan ortiq implant oʻrnatgan.",
      ru: "Специалист по дентальной имплантации и сложным хирургическим операциям. Установил более 1500 имплантов.",
    },
    experienceYears: 8,
    rating: 4.9,
    reviewsCount: 124,
    services: ["implantatsiya", "plomba", "konsultatsiya"],
    week: weekdays([1, 2, 3, 4, 5], "09:00", "18:00", "13:00", "14:00"),
  },
  {
    name: "Dr. Malika Karimova",
    photo: unsplash("photo-1770134223774-13b735e29201"),
    specialty: { uz: "Ortodont", ru: "Ортодонт" },
    bio: {
      uz: "Breket tizimlari va elaynerlar boʻyicha mutaxassis. Bolalar va kattalar prikusini toʻgʻrilaydi.",
      ru: "Специалист по брекет-системам и элайнерам. Исправляет прикус у детей и взрослых.",
    },
    experienceYears: 6,
    rating: 4.8,
    reviewsCount: 98,
    services: ["ortodontiya", "estetik-stomatologiya", "konsultatsiya"],
    week: weekdays([1, 3, 5, 6], "10:00", "17:00", "13:00", "14:00"),
  },
  {
    name: "Dr. Sardor Bekov",
    photo: unsplash("photo-1667133295308-9ef24f71952e"),
    specialty: { uz: "Terapevt", ru: "Терапевт" },
    bio: {
      uz: "Kariesni davolash, kanal davolash, professional gigiyena va oqartirish boʻyicha tajribali shifokor.",
      ru: "Опытный врач по лечению кариеса и каналов, профессиональной гигиене и отбеливанию.",
    },
    experienceYears: 7,
    rating: 4.7,
    reviewsCount: 86,
    services: ["tish-tozalash", "plomba", "oqartirish", "estetik-stomatologiya", "konsultatsiya"],
    week: weekdays([2, 3, 4, 5, 6], "09:00", "18:00", "12:30", "13:30"),
  },
  {
    name: "Dr. Nilufar Ismoilova",
    photo: unsplash("photo-1593636677199-11450abb6e7b"),
    specialty: { uz: "Bolalar stomatologi", ru: "Детский стоматолог" },
    bio: {
      uz: "Bolalar bilan ishlashni sevadi. Kichik bemorlar ham qoʻrqmasdan davolanadi.",
      ru: "Любит работать с детьми. Даже маленькие пациенты лечатся без страха.",
    },
    experienceYears: 5,
    rating: 4.9,
    reviewsCount: 112,
    services: ["bolalar-stomatologiyasi", "tish-tozalash", "plomba", "konsultatsiya"],
    week: weekdays([1, 2, 3, 4, 5, 6], "09:00", "15:00"),
  },
];

const CLIENTS = [
  { name: "Ali Karimov", phone: "+998901234567", telegramId: "100000001", telegramUsername: "alikarimov" },
  { name: "Madina Soliyeva", phone: "+998907654321", telegramUsername: "madina_s" },
  { name: "Bekzod Normatov", phone: "+998935553311" },
  { name: "Dilshod Mirzayev", phone: "+998971112233", telegramUsername: "dilshod_m" },
  { name: "Nargiza Azimova", phone: "+998946667788" },
  { name: "Sarvar Rahimov", phone: "+998998887766", telegramUsername: "sarvar_r" },
  { name: "Kamola Yusupova", phone: "+998903334455" },
  { name: "Javohir Saidov", phone: "+998951239876", telegramUsername: "javohir" },
  { name: "Zarina Qodirova", phone: "+998889990011" },
  { name: "Otabek Xolmatov", phone: "+998337776655" },
];

// Deterministic pseudo-random so the demo looks the same on every seed.
let state = 20261006;
const rand = () => ((state = (state * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codes = new Set<string>();
const newCode = () => {
  for (;;) {
    const code = "DC-" + Array.from({ length: 5 }, () => pick([...CODE_ALPHABET])).join("");
    if (!codes.has(code)) return codes.add(code), code;
  }
};

async function main() {
  console.log("Seeding DentaCare demo data…");
  await prisma.notification.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.doctorTimeOff.deleteMany();
  await prisma.doctorSchedule.deleteMany();
  await prisma.doctorService.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.service.deleteMany();
  await prisma.client.deleteMany();
  await prisma.authToken.deleteMany();

  await prisma.settings.upsert({
    where: { id: 1 },
    update: DEFAULT_SETTINGS,
    create: { id: 1, ...DEFAULT_SETTINGS },
  });

  const email = (process.env.ADMIN_EMAIL ?? "admin@dentacare.uz").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set ADMIN_PASSWORD (8+ characters) in .env before seeding");
  await prisma.admin.upsert({
    where: { email },
    update: { passwordHash: hashPassword(password) },
    create: { email, name: "Administrator", passwordHash: hashPassword(password) },
  });

  const services = new Map<string, { id: string; durationMin: number }>();
  for (const [i, s] of SERVICES.entries()) {
    const row = await prisma.service.create({
      data: {
        slug: s.slug,
        category: s.category,
        imageUrl: s.image,
        priceType: s.priceType,
        price: s.price,
        durationMin: s.durationMin,
        name: s.name,
        shortDescription: s.short,
        description: s.description,
        benefits: s.benefits,
        sortOrder: i,
      },
    });
    services.set(s.slug, { id: row.id, durationMin: row.durationMin });
  }

  const doctors: { id: string; services: string[]; week: Week }[] = [];
  for (const [i, d] of DOCTORS.entries()) {
    const row = await prisma.doctor.create({
      data: {
        name: d.name,
        photoUrl: d.photo,
        specialty: d.specialty,
        bio: d.bio,
        experienceYears: d.experienceYears,
        rating: d.rating,
        reviewsCount: d.reviewsCount,
        sortOrder: i,
        services: { create: d.services.map((slug) => ({ serviceId: services.get(slug)!.id })) },
        schedules: {
          create: Object.entries(d.week).map(([weekday, [start, end, bs, be]]) => ({
            weekday: Number(weekday),
            startMin: toMin(start),
            endMin: toMin(end),
            breakStartMin: bs ? toMin(bs) : null,
            breakEndMin: be ? toMin(be) : null,
          })),
        },
      },
    });
    doctors.push({ id: row.id, services: d.services, week: d.week });
  }

  const clients = [];
  for (const c of CLIENTS) clients.push(await prisma.client.create({ data: c }));

  // Appointments: 12 days back, today, 6 days ahead.
  const today = todayKey();
  const nowMs = Date.now();
  let count = 0;
  for (let offset = -12; offset <= 6; offset++) {
    const day = addDays(today, offset);
    for (const doctor of doctors) {
      const hours = doctor.week[weekdayOf(day)];
      if (!hours) continue;
      const [start, end, bs, be] = hours;
      const busy: [number, number][] = [];
      const perDay = 1 + Math.floor(rand() * 3);
      for (let n = 0; n < perDay; n++) {
        const slug = pick(doctor.services);
        const service = services.get(slug)!;
        const candidates: number[] = [];
        for (let t = toMin(start); t + service.durationMin <= toMin(end); t += 30) {
          const fin = t + service.durationMin;
          if (bs && be && t < toMin(be) && fin > toMin(bs)) continue;
          if (busy.some(([a, b]) => t < b && fin > a)) continue;
          candidates.push(t);
        }
        if (!candidates.length) break;
        const t = pick(candidates);
        busy.push([t, t + service.durationMin]);

        const startsAt = fromLocal(day, t);
        const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
        const r = rand();
        let status: AppointmentStatus;
        if (endsAt.getTime() < nowMs) status = r < 0.8 ? "COMPLETED" : r < 0.9 ? "NO_SHOW" : "CANCELLED";
        else status = r < 0.6 ? "CONFIRMED" : "NEW";
        const client = pick(clients);
        const source: BookingSource = pick(["TELEGRAM", "TELEGRAM", "WEB", "ADMIN"]);
        await prisma.appointment.create({
          data: {
            code: newCode(),
            clientId: client.id,
            doctorId: doctor.id,
            serviceId: service.id,
            startsAt,
            endsAt,
            status,
            source,
            patientName: client.name,
            patientPhone: client.phone,
            telegramUsername: client.telegramUsername,
            bookedByTelegramId: source === "TELEGRAM" ? client.telegramId : null,
            cancelledBy: status === "CANCELLED" ? pick(["CLIENT", "CLINIC"] as const) : null,
            confirmedAt: status === "NEW" ? null : new Date(startsAt.getTime() - 2 * 86_400_000),
            createdAt: new Date(Math.min(startsAt.getTime() - 3 * 86_400_000, nowMs - 3_600_000)),
          },
        });
        count++;
      }
    }
  }

  const consultations = [
    { client: clients[4], day: addDays(today, 1), time: "10:00", status: "NEW" as const, comment: "Tishim ogʻriyapti" },
    { client: clients[6], day: addDays(today, 2), time: "15:30", status: "NEW" as const, comment: null },
    { client: clients[8], day: addDays(today, 3), time: "11:00", status: "CONFIRMED" as const, comment: "Breket haqida maslahat" },
    { client: clients[9], day: addDays(today, -4), time: "09:30", status: "COMPLETED" as const, comment: null },
  ];
  for (const c of consultations) {
    await prisma.consultation.create({
      data: {
        clientId: c.client.id,
        name: c.client.name,
        phone: c.client.phone,
        preferredDate: dateKeyToDbDate(c.day),
        preferredTime: c.time,
        comment: c.comment,
        status: c.status,
        source: pick(["TELEGRAM", "WEB"] as const),
      },
    });
  }

  console.log(`✔ ${SERVICES.length} services, ${DOCTORS.length} doctors, ${clients.length} clients, ${count} appointments, ${consultations.length} consultations`);
  console.log(`✔ Admin: ${email} (password from ADMIN_PASSWORD in .env)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
