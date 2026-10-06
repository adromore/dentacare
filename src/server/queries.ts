// Read models for customer-facing pages: localized, serializable DTOs.
import { prisma } from "./db";
import { getSettings } from "./settings";
import { canClientModify } from "./booking";
import { dictionaries, type Locale } from "@/i18n/dictionaries";
import { tr, trList } from "@/lib/localized";
import { formatPrice, type PriceTypeValue } from "@/lib/format";
import { dbDateToKey, formatTime, toDateKey } from "@/lib/time";
import type { Appointment, Consultation, Doctor, Service } from "@/generated/prisma/client";

export type ServiceDTO = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  imageUrl: string | null;
  category: string;
  priceType: PriceTypeValue;
  price: number;
  priceLabel: string;
  durationMin: number;
};

export type ServiceDetailDTO = ServiceDTO & { description: string; benefits: string[] };

export type DoctorDTO = {
  id: string;
  name: string;
  photoUrl: string | null;
  specialty: string;
  bio: string;
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  serviceIds: string[];
};

export type AppointmentDTO = {
  id: string;
  code: string;
  status: string;
  dateKey: string;
  time: string;
  endTime: string;
  startsAtIso: string;
  isPast: boolean;
  canModify: boolean;
  service: { id: string; slug: string; name: string; imageUrl: string | null; priceLabel: string };
  doctor: { id: string; name: string; photoUrl: string | null; specialty: string };
};

export type ConsultationDTO = { id: string; status: string; dateKey: string; time: string; isPast: boolean };

export function toServiceDTO(s: Service, locale: Locale): ServiceDTO {
  return {
    id: s.id,
    slug: s.slug,
    name: tr(s.name, locale),
    shortDescription: tr(s.shortDescription, locale),
    imageUrl: s.imageUrl,
    category: s.category,
    priceType: s.priceType,
    price: s.price,
    priceLabel: formatPrice(s.priceType, s.price, dictionaries[locale]),
    durationMin: s.durationMin,
  };
}

export function toDoctorDTO(d: Doctor & { services?: { serviceId: string }[] }, locale: Locale): DoctorDTO {
  return {
    id: d.id,
    name: d.name,
    photoUrl: d.photoUrl,
    specialty: tr(d.specialty, locale),
    bio: tr(d.bio, locale),
    experienceYears: d.experienceYears,
    rating: d.rating,
    reviewsCount: d.reviewsCount,
    serviceIds: d.services?.map((x) => x.serviceId) ?? [],
  };
}

export async function getServices(locale: Locale): Promise<ServiceDTO[]> {
  const rows = await prisma.service.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return rows.map((s) => toServiceDTO(s, locale));
}

export async function getServiceDetail(slug: string, locale: Locale) {
  const s = await prisma.service.findFirst({
    where: { slug, isActive: true },
    include: {
      doctors: {
        where: { doctor: { isActive: true } },
        include: { doctor: { include: { services: { select: { serviceId: true } } } } },
      },
    },
  });
  if (!s) return null;
  const service: ServiceDetailDTO = {
    ...toServiceDTO(s, locale),
    description: tr(s.description, locale),
    benefits: trList(s.benefits, locale),
  };
  const doctors = s.doctors
    .map((x) => x.doctor)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((d) => toDoctorDTO(d, locale));
  return { service, doctors };
}

export async function getDoctors(locale: Locale): Promise<DoctorDTO[]> {
  const rows = await prisma.doctor.findMany({
    where: { isActive: true },
    include: { services: { where: { service: { isActive: true } }, select: { serviceId: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map((d) => toDoctorDTO(d, locale));
}

type AppointmentWithRelations = Appointment & { service: Service; doctor: Doctor };

export async function toAppointmentDTOs(rows: AppointmentWithRelations[], locale: Locale): Promise<AppointmentDTO[]> {
  const settings = await getSettings();
  const now = Date.now();
  return rows.map((a) => ({
    id: a.id,
    code: a.code,
    status: a.status,
    dateKey: toDateKey(a.startsAt),
    time: formatTime(a.startsAt),
    endTime: formatTime(a.endsAt),
    startsAtIso: a.startsAt.toISOString(),
    isPast: a.endsAt.getTime() < now || !["NEW", "CONFIRMED"].includes(a.status),
    canModify: canClientModify(a, settings.cancelCutoffHours, now),
    service: {
      id: a.service.id,
      slug: a.service.slug,
      name: tr(a.service.name, locale),
      imageUrl: a.service.imageUrl,
      priceLabel: formatPrice(a.service.priceType, a.service.price, dictionaries[locale]),
    },
    doctor: { id: a.doctor.id, name: a.doctor.name, photoUrl: a.doctor.photoUrl, specialty: tr(a.doctor.specialty, locale) },
  }));
}

export function toConsultationDTO(c: Consultation): ConsultationDTO {
  const dateKey = dbDateToKey(c.preferredDate);
  return {
    id: c.id,
    status: c.status,
    dateKey,
    time: c.preferredTime,
    isPast: dateKey < toDateKey(new Date()) || ["COMPLETED", "CANCELLED"].includes(c.status),
  };
}
