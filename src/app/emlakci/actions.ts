"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireSession, logActivity } from "@/lib/auth";
import { kayitEkle } from "@/lib/leads";
import { ekipIdleri, leadNo } from "@/lib/lead-gizlilik";
import { isBroker } from "@/lib/permissions";
import { isValidPhone } from "@/lib/utils";
import { emlakciHesabiAc, type GirisBilgisi } from "@/lib/hesaplar";

export type BrokerState = {
  ok?: boolean;
  error?: string;
  /** Hata olmayan bilgi (ör. "Kayıt onaya düştü") */
  message?: string;
  credentials?: GirisBilgisi;
};

/** Oturumun emlakçı (ya da önizleyen yönetici) olduğunu doğrular. */
async function requireBroker() {
  const s = await requireSession();
  if (!isBroker(s.role) && s.role !== "SUPER_ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return s;
}

/**
 * Emlakçının müşterisini kaydeder; lead doğrudan emlakçıya bağlanır.
 *
 * Ad ya da telefon sistemde başka bir kayıtla eşleşirse kayıt ne reddedilir
 * ne de doğrudan eklenir: direktör onayına düşer. Emlakçı yalnızca "Kayıt
 * onaya düştü" mesajını görür; kaydın kime ait olduğu söylenmez.
 */
export async function addBrokerCustomer(
  _prev: BrokerState,
  formData: FormData
): Promise<BrokerState> {
  const s = await requireBroker();

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const projectId = String(formData.get("projectId") ?? "");

  if (name.length < 2) return { error: "Müşteri adını girin." };
  if (!isValidPhone(phone)) return { error: "Geçerli bir telefon numarası girin." };

  const sonuc = await kayitEkle(
    {
      name,
      phone,
      email: String(formData.get("email") ?? "").trim() || null,
      country: String(formData.get("country") ?? "").trim() || null,
      purpose: String(formData.get("purpose") ?? "") || null,
      message: String(formData.get("note") ?? "").trim() || null,
      projectId: projectId || null,
      source: "REFERRAL",
      referredById: s.uid,
    },
    { ...s, ekip: await ekipIdleri(s) }
  );

  revalidatePath("/emlakci");
  if (sonuc.durum === "ONAYDA") {
    return {
      ok: true,
      message:
        "Kayıt onaya düştü. Ofis kontrol edip onayladığında müşterileriniz arasında görünecek.",
    };
  }
  if (sonuc.durum === "KENDI") {
    return { error: `Bu müşteri zaten kayıtlarınızda (No. ${leadNo(sonuc.lead.no)}).` };
  }
  return { ok: true, message: `Müşteri kaydedildi (No. ${leadNo(sonuc.lead.no)}).` };
}

/** Proje için takip edilebilir sunum linki üretir. */
export async function createShareLink(
  projectId: string | null,
  label?: string
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const s = await requireBroker();

  const token = randomBytes(6).toString("base64url");
  await prisma.shareLink.create({
    data: { token, userId: s.uid, projectId: projectId || null, label: label || null },
  });

  revalidatePath("/emlakci");
  return { ok: true, token };
}

export async function deleteShareLink(id: string): Promise<BrokerState> {
  const s = await requireBroker();
  const link = await prisma.shareLink.findUnique({ where: { id } });
  if (!link || link.userId !== s.uid) return { error: "Link bulunamadı." };
  await prisma.shareLink.delete({ where: { id } });
  revalidatePath("/emlakci");
  return { ok: true };
}

/** Emlakçının kendi (ana hesapsa ekibinin) müşterisine not düşmesi. */
export async function addBrokerNote(
  _prev: BrokerState,
  formData: FormData
): Promise<BrokerState> {
  const s = await requireBroker();
  const leadId = String(formData.get("leadId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!leadId || !body) return { error: "Not boş olamaz." };

  const lead = await prisma.lead.findFirst({
    where: { id: leadId, deletedAt: null, referredById: { in: await ekipIdleri(s) } },
    select: { id: true },
  });
  if (!lead) return { error: "Bu müşteri size ait değil." };

  await prisma.$transaction([
    prisma.leadNote.create({ data: { leadId, userId: s.uid, body } }),
    prisma.lead.update({ where: { id: leadId }, data: { lastActivityAt: new Date() } }),
  ]);

  revalidatePath("/emlakci");
  return { ok: true };
}

/**
 * Acente ana hesabı kendi danışmanına kullanıcı açar. Alt kullanıcının
 * kendi referans linki olur; alt kullanıcılar birbirlerinin müşterilerini
 * görmez, ana hesap hepsini görür. Şifre geçicidir ve bir kez gösterilir.
 */
export async function addTeamMember(
  _prev: BrokerState,
  formData: FormData
): Promise<BrokerState> {
  const s = await requireSession();
  if (s.role !== "BROKER_OWNER") return { error: "Bu işlem yalnızca acente ana hesabındadır." };

  const ana = await prisma.user.findUnique({
    where: { id: s.uid },
    select: { company: true, accountManagerId: true, introducedById: true },
  });

  const r = await emlakciHesabiAc(
    {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? "").trim() || null,
      company: ana?.company ?? null,
      role: "BROKER",
      accountManagerId: ana?.accountManagerId ?? null,
      introducedById: ana?.introducedById ?? null,
      parentBrokerId: s.uid,
    },
    s.uid
  );
  if (!r.ok) return { error: r.error };

  await logActivity(s.uid, "created", "user", null, `${r.credentials.name} ekibe eklendi`);
  revalidatePath("/emlakci");
  return { ok: true, credentials: r.credentials };
}
