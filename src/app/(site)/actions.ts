"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { upsertLead } from "@/lib/leads";
import { signVisitor, getVisitor, trackView } from "@/lib/visitor";
import { requestMeta } from "@/lib/auth";
import { isValidPhone, normalizePhone, prettyPhone } from "@/lib/utils";
import { cookies } from "next/headers";
import { REF_COOKIE } from "@/lib/cookies";

/** Sunum linkiyle gelen ziyaretçiyi getiren emlakçıyı bulur. */
async function referrerId(): Promise<string | null> {
  const code = (await cookies()).get(REF_COOKIE)?.value;
  if (!code) return null;
  const broker = await prisma.user.findUnique({
    where: { shareCode: code },
    select: { id: true, active: true },
  });
  return broker?.active ? broker.id : null;
}

// Fiyat listesini açmak için tek zorunlu alan telefon numarasıdır.
const registerSchema = z.object({
  phone: z.string().trim().refine(isValidPhone, "Geçerli bir telefon numarası girin."),
  name: z.string().trim().optional(),
  projectId: z.string().optional().or(z.literal("")),
  unitId: z.string().optional().or(z.literal("")),
});

export type RegisterState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

/** "Fiyat görmek için kayıt ol" — lead açar ve ziyaretçi oturumu başlatır. */
export async function registerForPrices(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (typeof k === "string" && !fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return { ok: false, fieldErrors, error: "Lütfen formu kontrol edin." };
  }

  const d = parsed.data;
  const meta = await requestMeta();

  // İsim verilmediyse CRM listesinde ayırt edilebilsin diye numara kullanılır.
  const displayName = d.name?.trim() || prettyPhone(d.phone);

  try {
    const { lead } = await upsertLead({
      name: displayName,
      phone: d.phone,
      projectId: d.projectId || null,
      unitId: d.unitId || null,
      source: "PRICE_GATE",
      referredById: await referrerId(),
      message: "Fiyat listesini görmek için numarasını bıraktı.",
      utmSource: raw.utm_source || null,
      utmMedium: raw.utm_medium || null,
      utmCampaign: raw.utm_campaign || null,
      referrer: meta.referrer,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    await signVisitor({ lid: lead.id, name: lead.name, phone: lead.phone });
    await trackView({
      projectId: d.projectId || null,
      unitId: d.unitId || null,
      action: "PRICE_UNLOCK",
    });

    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    console.error("registerForPrices", e);
    return { ok: false, error: "Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin." };
  }
}

/* ------------------------------------------------- Ana sayfa talep formu */

// Ana sayfadaki kısa talep formu: ad, telefon ve ilgilenilen proje.
const talepSchema = z.object({
  name: z.string().trim().min(2, "Adınızı yazın."),
  phone: z.string().trim().refine(isValidPhone, "Geçerli bir telefon numarası girin."),
  projectId: z.string().optional().or(z.literal("")),
  note: z.string().trim().max(400).optional().or(z.literal("")),
});

/**
 * Siteden gelen bilgi talebi — doğrudan CRM'e lead olarak düşer.
 * Aynı numara daha önce kaydedilmişse upsertLead mevcut kaydı günceller,
 * mükerrer lead oluşmaz.
 */
export async function requestInfo(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = talepSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (typeof k === "string" && !fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return { ok: false, fieldErrors, error: "Lütfen formu kontrol edin." };
  }

  const d = parsed.data;
  const meta = await requestMeta();

  let projeAdi = "";
  if (d.projectId) {
    const p = await prisma.project.findUnique({
      where: { id: d.projectId },
      select: { name: true },
    });
    projeAdi = p?.name ?? "";
  }

  try {
    await upsertLead({
      name: d.name,
      phone: d.phone,
      projectId: d.projectId || null,
      source: "CONTACT_FORM",
      referredById: await referrerId(),
      message:
        "Ana sayfadaki talep formundan bilgi istedi." +
        (projeAdi ? ` İlgilendiği proje: ${projeAdi}.` : "") +
        (d.note ? ` Notu: ${d.note}` : ""),
      referrer: meta.referrer,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    revalidatePath("/panel/leadler");
    return { ok: true };
  } catch (e) {
    console.error("requestInfo", e);
    return { ok: false, error: "Talebiniz gönderilemedi. Lütfen tekrar deneyin." };
  }
}

/* ------------------------------------------------------------- İletişim */

const contactSchema = z.object({
  name: z.string().trim().min(2, "Adınızı girin."),
  phone: z.string().trim().refine(isValidPhone, "Geçerli bir telefon numarası girin."),
  email: z.string().trim().email("Geçerli bir e-posta girin.").optional().or(z.literal("")),
  subject: z.string().trim().optional(),
  message: z.string().trim().min(5, "Mesajınızı yazın."),
});

export async function sendContactMessage(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = contactSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (typeof k === "string" && !fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return { ok: false, fieldErrors, error: "Lütfen formu kontrol edin." };
  }

  const d = parsed.data;
  const meta = await requestMeta();

  try {
    const { lead } = await upsertLead({
      name: d.name,
      phone: d.phone,
      email: d.email || null,
      source: "CONTACT_FORM",
      referredById: await referrerId(),
      message: d.message,
      referrer: meta.referrer,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    await prisma.contactMessage.create({
      data: {
        name: d.name,
        phone: normalizePhone(d.phone),
        email: d.email || null,
        subject: d.subject || null,
        message: d.message,
        leadId: lead.id,
      },
    });

    return { ok: true };
  } catch (e) {
    console.error("sendContactMessage", e);
    return { ok: false, error: "Mesaj gönderilemedi. Lütfen tekrar deneyin." };
  }
}

/* -------------------------------------------------------- Randevu talebi */

export async function requestAppointment(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  if (!raw.name?.trim() || !isValidPhone(raw.phone ?? "")) {
    return { ok: false, error: "Ad ve geçerli bir telefon numarası gerekli." };
  }
  const meta = await requestMeta();
  try {
    const { lead } = await upsertLead({
      name: raw.name,
      phone: raw.phone,
      email: raw.email || null,
      projectId: raw.projectId || null,
      source: "CONTACT_FORM",
      referredById: await referrerId(),
      message: `Proje gezisi talebi${raw.note ? ` — ${raw.note}` : ""}`,
      referrer: meta.referrer,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    await prisma.appointment.create({
      data: {
        leadId: lead.id,
        projectId: raw.projectId || null,
        type: "VIEWING",
        status: "SCHEDULED",
        startsAt: raw.date ? new Date(raw.date) : new Date(Date.now() + 2 * 86400000),
        notes: raw.note || "Siteden gelen gezi talebi",
      },
    });
    await prisma.lead.update({
      where: { id: lead.id },
      data: { status: "VIEWING", temp: "HOT", score: Math.max(75, 0) },
    });
    return { ok: true };
  } catch (e) {
    console.error("requestAppointment", e);
    return { ok: false, error: "Talep gönderilemedi. Lütfen tekrar deneyin." };
  }
}

/** Ziyaretçi bir daireye baktığında kaydeder (satışa sinyal). */
export async function logUnitView(projectId: string, unitId?: string) {
  const v = await getVisitor();
  if (!v) return;
  await trackView({ projectId, unitId: unitId ?? null, action: "VIEW" });
}
