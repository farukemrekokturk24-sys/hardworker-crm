"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession, logout, logActivity, geciciSifre, hashPassword } from "@/lib/auth";
import { assertCan, can, isBroker, isDirector } from "@/lib/permissions";
import { nextDealRef, kayitEkle, onayKarari } from "@/lib/leads";
import { assertLeadErisimi, leadEtiketi } from "@/lib/lead-gizlilik";
import { bildir, direktorler } from "@/lib/notify";
import { LEAD_STATUS_LABELS, STATUS_REASON_REQUIRED } from "@/lib/constants";
import {
  emlakciHesabiAc, nextShareCode, siteAdresi, type GirisBilgisi,
} from "@/lib/hesaplar";

export type { GirisBilgisi };

export type ActionState = {
  ok?: boolean;
  error?: string;
  /** Hata olmayan bilgi mesajı (ör. "Kayıt onaya düştü") */
  message?: string;
  credentials?: GirisBilgisi;
};


export async function logoutAction() {
  await logout();
  redirect("/panel/giris");
}

/* =========================================================== LEAD'LER */

/**
 * Lead aşamasını değiştirir. "Pasif / Olumsuz"a alırken neden zorunludur
 * (cevap vermedi, fiyatı yüksek buldu…); neden aşama geçmişine yazılır.
 */
export async function updateLeadStatus(leadId: string, status: string, note?: string) {
  const s = await requireSession();
  assertCan(s.role, "leads");
  await assertLeadErisimi(s, leadId);

  if (!LEAD_STATUS_LABELS[status]) return { error: "Geçersiz aşama." };
  const neden = (note ?? "").trim();
  if ((STATUS_REASON_REQUIRED as readonly string[]).includes(status) && neden.length < 3) {
    return { error: "Pasif / Olumsuz için nedeni yazın." };
  }

  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return { error: "Lead bulunamadı." };
  if (lead.status === status) return { ok: true };

  await prisma.$transaction([
    prisma.lead.update({
      where: { id: leadId },
      data: {
        status,
        lastActivityAt: new Date(),
        convertedAt: status === "WON" ? new Date() : lead.convertedAt,
      },
    }),
    prisma.leadStatusHistory.create({
      data: {
        leadId, fromStatus: lead.status, toStatus: status, userId: s.uid,
        note: neden || null,
      },
    }),
  ]);

  // Kayıt özetine müşteri adı yazılmaz; lead numarası yeterli.
  await logActivity(s.uid, "status_changed", "lead", leadId, `${leadEtiketi(lead.no)}: ${lead.status} → ${status}`);
  revalidatePath("/panel/leadler");
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

export async function assignLead(leadId: string, userId: string | null) {
  const s = await requireSession();
  assertCan(s.role, "leads.assign");
  if (userId) {
    const hedef = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, active: true } });
    if (!hedef?.active || isBroker(hedef.role)) return { error: "Geçersiz danışman." };
  }

  await prisma.lead.update({
    where: { id: leadId },
    data: { assignedToId: userId, lastActivityAt: new Date() },
  });
  await logActivity(s.uid, "updated", "lead", leadId, "Sorumlu değiştirildi");
  revalidatePath("/panel/leadler");
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

export async function updateLeadTemp(leadId: string, temp: string) {
  const s = await requireSession();
  assertCan(s.role, "leads");
  await assertLeadErisimi(s, leadId);
  if (!["HOT", "WARM", "COLD"].includes(temp)) return { error: "Geçersiz değer." };
  await prisma.lead.update({ where: { id: leadId }, data: { temp } });
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

export async function addLeadNote(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "leads");

  const leadId = String(formData.get("leadId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!leadId || !body) return { error: "Not boş olamaz." };
  await assertLeadErisimi(s, leadId);

  await prisma.$transaction([
    prisma.leadNote.create({ data: { leadId, userId: s.uid, body } }),
    prisma.lead.update({ where: { id: leadId }, data: { lastActivityAt: new Date() } }),
  ]);
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

export async function addLeadActivity(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "leads");

  const leadId = String(formData.get("leadId") ?? "");
  const type = String(formData.get("type") ?? "CALL");
  const title = String(formData.get("title") ?? "").trim();
  const detail = String(formData.get("detail") ?? "").trim();
  const outcome = String(formData.get("outcome") ?? "").trim();

  if (!leadId || !title) return { error: "Başlık gerekli." };
  await assertLeadErisimi(s, leadId);

  await prisma.$transaction([
    prisma.leadActivity.create({
      data: {
        leadId, userId: s.uid, type, title,
        detail: detail || null,
        outcome: outcome || null,
      },
    }),
    prisma.lead.update({ where: { id: leadId }, data: { lastActivityAt: new Date() } }),
  ]);
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

const leadSchema = z.object({
  name: z.string().trim().min(2, "Ad gerekli."),
  phone: z.string().trim().min(7, "Telefon gerekli."),
  email: z.string().trim().optional(),
  country: z.string().trim().optional(),
  source: z.string().optional(),
  projectId: z.string().optional(),
  purpose: z.string().optional(),
  budgetMin: z.string().optional(),
  budgetMax: z.string().optional(),
  assignedToId: z.string().optional(),
  message: z.string().optional(),
});

/**
 * Panelden elle lead ekleme. Ad ya da telefon mevcut bir kayıtla eşleşirse
 * kayıt direktör onayına düşer; danışmana eşleşen kaydın kime ait olduğu
 * gösterilmez.
 */
export async function createLead(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "leads");

  const parsed = leadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Form hatalı." };
  }
  const d = parsed.data;

  // Danışman lead'i yalnızca kendine atayabilir; atama yetkisi olan seçer.
  const assignedToId = can(s.role, "leads.assign")
    ? d.assignedToId || null
    : s.role === "AGENT" ? s.uid : null;

  const sonuc = await kayitEkle(
    {
      name: d.name,
      phone: d.phone,
      email: d.email || null,
      country: d.country || null,
      source: d.source || "MANUAL",
      projectId: d.projectId || null,
      purpose: d.purpose || null,
      budgetMin: d.budgetMin ? Number(d.budgetMin) : null,
      budgetMax: d.budgetMax ? Number(d.budgetMax) : null,
      assignedToId,
      message: d.message || null,
    },
    s
  );

  if (sonuc.durum === "ONAYDA") {
    await logActivity(s.uid, "created", "pending_lead", null, "Kayıt direktör onayına düştü");
    return {
      ok: true,
      message:
        "Kayıt onaya düştü. Bu müşteri sistemdeki bir kayıtla eşleşti; direktör onaylayınca listenize eklenecek.",
    };
  }
  if (sonuc.durum === "KENDI") {
    return { error: `Bu müşteri zaten kayıtlı: ${leadEtiketi(sonuc.lead.no)}.` };
  }

  await logActivity(s.uid, "created", "lead", sonuc.lead.id, `${leadEtiketi(sonuc.lead.no)} eklendi`);
  revalidatePath("/panel/leadler");
  redirect(`/panel/leadler/${sonuc.lead.id}`);
}

/**
 * Lead silme yalnızca direktördedir. Diğer roller silme isteği gönderir;
 * istek direktöre bildirim olarak düşer.
 */
export async function deleteLead(leadId: string): Promise<ActionState> {
  const s = await requireSession();
  if (!isDirector(s.role)) return { error: "Lead silmek için direktör onayı gerekir." };
  const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { no: true } });
  if (!lead) return { error: "Lead bulunamadı." };
  await prisma.lead.update({
    where: { id: leadId },
    data: { deletedAt: new Date(), deleteRequestedAt: null },
  });
  await logActivity(s.uid, "deleted", "lead", leadId, `${leadEtiketi(lead.no)} silindi`);
  revalidatePath("/panel/leadler");
  revalidatePath("/panel/onaylar");
  redirect("/panel/leadler");
}

/** Danışmanın silme isteği — direktör onaylayana kadar lead yerinde kalır. */
export async function requestLeadDelete(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "leads");
  const leadId = String(formData.get("leadId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 3) return { error: "Silme nedenini yazın." };
  await assertLeadErisimi(s, leadId);

  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { no: true, deleteRequestedAt: true },
  });
  if (!lead) return { error: "Lead bulunamadı." };
  if (lead.deleteRequestedAt) return { ok: true, message: "Silme isteği zaten direktörde." };

  await prisma.lead.update({
    where: { id: leadId },
    data: { deleteRequestedAt: new Date(), deleteRequestedById: s.uid, deleteReason: reason },
  });
  await prisma.leadActivity.create({
    data: { leadId, userId: s.uid, type: "SYSTEM", title: "Silme isteği gönderildi", detail: reason },
  });
  await Promise.all(
    (await direktorler()).map((userId) =>
      bildir({
        userId,
        kind: "DELETE_REQUEST",
        title: `Silme isteği: ${leadEtiketi(lead.no)}`,
        body: `${s.name}: ${reason}`,
        href: "/panel/onaylar",
        leadId,
      })
    )
  );
  await logActivity(s.uid, "updated", "lead", leadId, `${leadEtiketi(lead.no)} için silme isteği`);
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true, message: "Silme isteği direktöre iletildi." };
}

/** Direktör silme isteğini reddeder; lead olduğu gibi kalır. */
export async function rejectLeadDelete(leadId: string): Promise<ActionState> {
  const s = await requireSession();
  if (!isDirector(s.role)) return { error: "Yetkiniz yok." };
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { no: true, deleteRequestedById: true },
  });
  if (!lead) return { error: "Lead bulunamadı." };
  await prisma.lead.update({
    where: { id: leadId },
    data: { deleteRequestedAt: null, deleteRequestedById: null, deleteReason: null },
  });
  await prisma.leadActivity.create({
    data: { leadId, userId: s.uid, type: "SYSTEM", title: "Silme isteği reddedildi" },
  });
  if (lead.deleteRequestedById) {
    await bildir({
      userId: lead.deleteRequestedById,
      kind: "DELETE_REQUEST",
      title: `${leadEtiketi(lead.no)} silinmedi`,
      body: "Direktör silme isteğini onaylamadı; kayıt listede kalıyor.",
      href: `/panel/leadler/${leadId}`,
      leadId,
    });
  }
  revalidatePath("/panel/onaylar");
  return { ok: true };
}

/** Direktör silme isteğini onaylar (yumuşak silme). */
export async function approveLeadDelete(leadId: string): Promise<ActionState> {
  const s = await requireSession();
  if (!isDirector(s.role)) return { error: "Yetkiniz yok." };
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    select: { no: true, deleteRequestedById: true },
  });
  if (!lead) return { error: "Lead bulunamadı." };
  await prisma.lead.update({ where: { id: leadId }, data: { deletedAt: new Date() } });
  await logActivity(s.uid, "deleted", "lead", leadId, `${leadEtiketi(lead.no)} silme isteği onaylandı`);
  if (lead.deleteRequestedById) {
    await bildir({
      userId: lead.deleteRequestedById,
      kind: "DELETE_REQUEST",
      title: `${leadEtiketi(lead.no)} silindi`,
      body: "Direktör silme isteğinizi onayladı.",
      href: "/panel/leadler",
    });
  }
  revalidatePath("/panel/onaylar");
  revalidatePath("/panel/leadler");
  return { ok: true };
}

/** Çakışan kayıt için direktör kararı. */
export async function decidePendingLead(
  pendingId: string,
  karar: "APPROVED" | "REJECTED"
): Promise<ActionState> {
  const s = await requireSession();
  const r = await onayKarari(pendingId, karar, s);
  if (!r.ok) return { error: r.error };
  await logActivity(
    s.uid, "updated", "pending_lead", pendingId,
    karar === "APPROVED" ? "Çakışan kayıt onaylandı" : "Çakışan kayıt reddedildi"
  );
  revalidatePath("/panel/onaylar");
  revalidatePath("/panel/leadler");
  return { ok: true };
}

/* ========================================================== RANDEVULAR */

export async function createAppointment(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "appointments");

  const leadId = String(formData.get("leadId") ?? "");
  const startsAt = String(formData.get("startsAt") ?? "");
  if (!leadId || !startsAt) return { error: "Lead ve tarih gerekli." };
  await assertLeadErisimi(s, leadId);

  await prisma.appointment.create({
    data: {
      leadId,
      projectId: String(formData.get("projectId") ?? "") || null,
      unitId: String(formData.get("unitId") ?? "") || null,
      userId: String(formData.get("userId") ?? "") || s.uid,
      type: String(formData.get("type") ?? "VIEWING"),
      startsAt: new Date(startsAt),
      location: String(formData.get("location") ?? "") || null,
      notes: String(formData.get("notes") ?? "") || null,
    },
  });

  await prisma.lead.update({
    where: { id: leadId },
    data: { lastActivityAt: new Date() },
  });

  revalidatePath("/panel/randevular");
  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

/** Randevunun lead'i izleyicinin kapsamında mı. */
async function randevuErisimi(s: { uid: string; role: string }, id: string) {
  const a = await prisma.appointment.findUnique({ where: { id }, select: { leadId: true } });
  if (!a) throw new Error("NOT_FOUND");
  await assertLeadErisimi(s, a.leadId);
  return a;
}

export async function updateAppointmentStatus(id: string, status: string) {
  const s = await requireSession();
  assertCan(s.role, "appointments");
  const a = await randevuErisimi(s, id);
  await prisma.appointment.update({ where: { id }, data: { status } });
  revalidatePath("/panel/randevular");
  revalidatePath(`/panel/leadler/${a.leadId}`);
  revalidatePath("/panel", "layout");
  return { ok: true };
}

export async function deleteAppointment(id: string) {
  const s = await requireSession();
  assertCan(s.role, "appointments");
  await randevuErisimi(s, id);
  await prisma.appointment.delete({ where: { id } });
  revalidatePath("/panel/randevular");
  return { ok: true };
}

/* ============================================================ SATIŞLAR */

export async function createDeal(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "deals");

  const leadId = String(formData.get("leadId") ?? "");
  const unitId = String(formData.get("unitId") ?? "");
  const agreedPrice = Number(formData.get("agreedPrice") ?? 0);
  if (!leadId || !unitId || !agreedPrice) {
    return { error: "Lead, daire ve anlaşılan fiyat gerekli." };
  }
  await assertLeadErisimi(s, leadId);

  const unit = await prisma.unit.findUnique({ where: { id: unitId } });
  if (!unit) return { error: "Daire bulunamadı." };
  if (unit.status === "SOLD") return { error: "Bu daire zaten satılmış." };

  const downPaymentPct = Number(formData.get("downPaymentPct") ?? 35);
  const installmentMonths = Number(formData.get("installmentMonths") ?? 36);
  const downPayment = Math.round((agreedPrice * downPaymentPct) / 100);
  const listPrice = unit.price ?? agreedPrice;

  const deal = await prisma.deal.create({
    data: {
      refNo: await nextDealRef(),
      leadId,
      projectId: unit.projectId,
      unitId,
      agentId: s.uid,
      listPrice,
      agreedPrice,
      currency: unit.currency,
      discountPct: listPrice > 0 ? Math.round(((listPrice - agreedPrice) / listPrice) * 1000) / 10 : 0,
      downPaymentPct,
      downPayment,
      installmentMonths,
      status: "RESERVATION",
      reservedAt: new Date(),
      notes: String(formData.get("notes") ?? "") || null,
    },
  });

  // Taksit planını üret
  const remaining = agreedPrice - downPayment;
  const monthly = installmentMonths > 0 ? Math.round(remaining / installmentMonths) : 0;
  await prisma.installment.createMany({
    data: [
      {
        dealId: deal.id, no: 0, label: "Peşinat",
        amount: downPayment, dueDate: new Date(), status: "PENDING",
      },
      ...Array.from({ length: installmentMonths }, (_, i) => {
        const due = new Date();
        due.setMonth(due.getMonth() + i + 1);
        return {
          dealId: deal.id, no: i + 1, label: `${i + 1}. Taksit`,
          amount: monthly, dueDate: due, status: "PENDING",
        };
      }),
    ],
  });

  await prisma.$transaction([
    prisma.unit.update({ where: { id: unitId }, data: { status: "RESERVED" } }),
    prisma.lead.update({
      where: { id: leadId },
      data: { status: "RESERVED", temp: "HOT", lastActivityAt: new Date() },
    }),
    prisma.leadStatusHistory.create({
      data: { leadId, toStatus: "RESERVED", userId: s.uid },
    }),
  ]);

  await logActivity(s.uid, "created", "deal", deal.id, `${deal.refNo} rezervasyonu açıldı`);
  revalidatePath("/panel/satislar");
  revalidatePath("/panel/daireler");
  redirect(`/panel/satislar/${deal.id}`);
}

export async function updateDealStatus(dealId: string, status: string) {
  const s = await requireSession();
  assertCan(s.role, "deals");

  const deal = await prisma.deal.findUnique({ where: { id: dealId } });
  if (!deal) return { error: "Satış bulunamadı." };

  const now = new Date();
  const data: Record<string, unknown> = { status };
  if (status === "CONTRACT") data.contractAt = now;
  if (status === "COMPLETED") data.completedAt = now;
  if (status === "CANCELLED") data.cancelledAt = now;

  await prisma.deal.update({ where: { id: dealId }, data });

  // Daire durumu satış durumunu izler
  const unitStatus =
    status === "CANCELLED" ? "AVAILABLE" : status === "RESERVATION" ? "RESERVED" : "SOLD";
  await prisma.unit.update({ where: { id: deal.unitId }, data: { status: unitStatus } });

  if (status === "COMPLETED") {
    await prisma.$transaction([
      prisma.lead.update({
        where: { id: deal.leadId },
        data: { status: "WON", convertedAt: now },
      }),
      prisma.leadStatusHistory.create({
        data: { leadId: deal.leadId, toStatus: "WON", userId: s.uid },
      }),
    ]);
  }

  await logActivity(s.uid, "status_changed", "deal", dealId, `${deal.refNo} → ${status}`);
  revalidatePath("/panel/satislar");
  revalidatePath(`/panel/satislar/${dealId}`);
  revalidatePath("/panel/daireler");
  return { ok: true };
}

export async function markInstallmentPaid(installmentId: string, amount?: number) {
  const s = await requireSession();
  assertCan(s.role, "deals");

  const inst = await prisma.installment.findUnique({ where: { id: installmentId } });
  if (!inst) return { error: "Taksit bulunamadı." };

  const paid = amount ?? inst.amount;
  await prisma.installment.update({
    where: { id: installmentId },
    data: {
      paidAmount: paid,
      paidAt: new Date(),
      status: paid >= inst.amount ? "PAID" : "PARTIAL",
    },
  });

  revalidatePath(`/panel/satislar/${inst.dealId}`);
  return { ok: true };
}

/* ============================================================= DAİRELER */

export async function updateUnit(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "units.edit");

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Daire bulunamadı." };

  const priceRaw = String(formData.get("price") ?? "").trim();

  await prisma.unit.update({
    where: { id },
    data: {
      price: priceRaw ? Number(priceRaw) : null,
      status: String(formData.get("status") ?? "AVAILABLE"),
      notes: String(formData.get("notes") ?? "") || null,
    },
  });

  await logActivity(s.uid, "updated", "unit", id, "Daire güncellendi");
  revalidatePath("/panel/daireler");
  return { ok: true };
}

export async function bulkUpdateUnitStatus(unitIds: string[], status: string) {
  const s = await requireSession();
  assertCan(s.role, "units.edit");
  await prisma.unit.updateMany({ where: { id: { in: unitIds } }, data: { status } });
  await logActivity(s.uid, "updated", "unit", null, `${unitIds.length} daire → ${status}`);
  revalidatePath("/panel/daireler");
  return { ok: true };
}

/** Yüzdelik zam/indirim — seçili dairelere uygulanır */
export async function bulkAdjustPrices(unitIds: string[], percent: number) {
  const s = await requireSession();
  assertCan(s.role, "units.edit");

  const units = await prisma.unit.findMany({
    where: { id: { in: unitIds }, price: { not: null } },
    select: { id: true, price: true },
  });

  await prisma.$transaction(
    units.map((u) =>
      prisma.unit.update({
        where: { id: u.id },
        data: { price: Math.round((u.price ?? 0) * (1 + percent / 100)) },
      })
    )
  );

  await logActivity(s.uid, "updated", "unit", null, `${units.length} daire fiyatı %${percent} güncellendi`);
  revalidatePath("/panel/daireler");
  return { ok: true };
}

/* ============================================================= GÖREVLER */

export async function createTask(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "tasks");

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Görev başlığı gerekli." };

  const due = String(formData.get("dueDate") ?? "");
  const leadId = String(formData.get("leadId") ?? "") || null;
  // Danışman yalnızca kapsamındaki bir lead'e görev bağlayabilir.
  if (leadId) await assertLeadErisimi(s, leadId);
  await prisma.task.create({
    data: {
      title,
      detail: String(formData.get("detail") ?? "") || null,
      dueDate: due ? new Date(due) : null,
      priority: String(formData.get("priority") ?? "NORMAL"),
      leadId,
      assignedToId: String(formData.get("assignedToId") ?? "") || s.uid,
      createdById: s.uid,
    },
  });

  revalidatePath("/panel/gorevler");
  revalidatePath("/panel");
  return { ok: true };
}

export async function toggleTask(id: string) {
  await requireSession();
  const t = await prisma.task.findUnique({ where: { id } });
  if (!t) return { error: "Görev bulunamadı." };
  await prisma.task.update({
    where: { id },
    data: { done: !t.done, doneAt: !t.done ? new Date() : null },
  });
  revalidatePath("/panel/gorevler");
  revalidatePath("/panel");
  return { ok: true };
}

export async function deleteTask(id: string) {
  await requireSession();
  await prisma.task.delete({ where: { id } });
  revalidatePath("/panel/gorevler");
  return { ok: true };
}

/* ============================================================ MESAJLAR */

export async function markMessageHandled(id: string) {
  await requireSession();
  await prisma.contactMessage.update({ where: { id }, data: { handled: true } });
  revalidatePath("/panel/mesajlar");
  return { ok: true };
}

/* ============================================================ PROJELER */

export async function updateProject(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "projects");

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Proje bulunamadı." };

  const featuresRaw = String(formData.get("features") ?? "");

  await prisma.project.update({
    where: { id },
    data: {
      name: String(formData.get("name") ?? ""),
      tagline: String(formData.get("tagline") ?? "") || null,
      descriptionTr: String(formData.get("descriptionTr") ?? "") || null,
      status: String(formData.get("status") ?? "ONGOING"),
      published: formData.get("published") === "on",
      featured: formData.get("featured") === "on",
      city: String(formData.get("city") ?? "") || null,
      district: String(formData.get("district") ?? "") || null,
      address: String(formData.get("address") ?? "") || null,
      deliveryLabel: String(formData.get("deliveryLabel") ?? "") || null,
      downPaymentPct: formData.get("downPaymentPct")
        ? Number(formData.get("downPaymentPct"))
        : null,
      installmentMonths: formData.get("installmentMonths")
        ? Number(formData.get("installmentMonths"))
        : null,
      paymentTermsTr: String(formData.get("paymentTermsTr") ?? "") || null,
      seoTitle: String(formData.get("seoTitle") ?? "") || null,
      seoDescription: String(formData.get("seoDescription") ?? "") || null,
      features: featuresRaw
        ? (featuresRaw.split("\n").map((l) => l.trim()).filter(Boolean) as never)
        : undefined,
    },
  });

  await logActivity(s.uid, "updated", "project", id, "Proje güncellendi");
  revalidatePath("/panel/projeler");
  revalidatePath("/projeler");
  return { ok: true };
}

export async function setProjectCover(projectId: string, url: string) {
  const s = await requireSession();
  assertCan(s.role, "projects");
  await prisma.project.update({ where: { id: projectId }, data: { coverImage: url } });
  revalidatePath(`/panel/projeler/${projectId}`);
  revalidatePath("/projeler");
  return { ok: true };
}

export async function deleteProjectImage(imageId: string) {
  const s = await requireSession();
  assertCan(s.role, "projects");
  const img = await prisma.projectImage.findUnique({ where: { id: imageId } });
  await prisma.projectImage.delete({ where: { id: imageId } });
  if (img) revalidatePath(`/panel/projeler/${img.projectId}`);
  return { ok: true };
}

/* ========================================================= KULLANICILAR */

/** Şirket içi kullanıcı (yönetici) ya da emlakçı (yetkili personel) ekler. */
export async function createUser(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();

  const role = String(formData.get("role") ?? "AGENT");
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;

  // Emlakçı (acente) hesabını satış danışmanı da açabilir; şirket içi
  // kullanıcı açmak yalnızca yöneticinin yetkisindedir.
  if (isBroker(role)) {
    assertCan(s.role, "brokers.create");
    // Danışman yalnızca kendisini sorumlu olarak atayabilir.
    const accountManagerId =
      s.role === "AGENT" ? s.uid : String(formData.get("accountManagerId") ?? "") || null;
    const parentBrokerId = String(formData.get("parentBrokerId") ?? "") || null;
    let company = String(formData.get("company") ?? "").trim() || null;
    let manager = accountManagerId;
    if (parentBrokerId) {
      const ana = await prisma.user.findUnique({
        where: { id: parentBrokerId },
        select: { role: true, company: true, accountManagerId: true },
      });
      if (ana?.role !== "BROKER_OWNER") return { error: "Seçilen ana hesap bulunamadı." };
      if (s.role === "AGENT" && ana.accountManagerId !== s.uid) {
        return { error: "Bu acente sizin sorumluluğunuzda değil." };
      }
      company = company ?? ana.company;
      manager = ana.accountManagerId ?? manager;
    }
    const r = await emlakciHesabiAc(
      {
        name, email, phone, company,
        role: role === "BROKER_OWNER" ? "BROKER_OWNER" : "BROKER",
        accountManagerId: manager,
        introducedById: String(formData.get("introducedById") ?? "") || s.uid,
        parentBrokerId,
      },
      s.uid
    );
    if (!r.ok) return { error: r.error };
    revalidatePath("/panel/kullanicilar");
    revalidatePath("/panel/emlakcilar");
    return { ok: true, credentials: r.credentials };
  }

  assertCan(s.role, "*");
  if (!email || !name) return { error: "Ad ve e-posta gerekli." };
  if (await prisma.user.findUnique({ where: { email } })) {
    return { error: "Bu e-posta zaten kayıtlı." };
  }

  const password = geciciSifre();
  await prisma.user.create({
    data: {
      name, email, phone, role,
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
    },
  });

  await logActivity(s.uid, "created", "user", null, `${name} eklendi`);
  revalidatePath("/panel/kullanicilar");
  return {
    ok: true,
    credentials: { name, email, password, loginUrl: `${siteAdresi()}/panel/giris` },
  };
}

/** Kullanıcının adı, rolü ve iletişim bilgilerini günceller. Şifre burada değişmez. */
export async function updateUser(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "*");

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const role = String(formData.get("role") ?? "AGENT");

  if (!id || !name || !email) return { error: "Ad ve e-posta gerekli." };

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return { error: "Kullanıcı bulunamadı." };

  // Son süper yöneticinin rolü düşürülemez; panele kimse giremez hâle gelir.
  if (target.role === "SUPER_ADMIN" && role !== "SUPER_ADMIN") {
    const admins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", active: true },
    });
    if (admins <= 1) {
      return { error: "Son süper yöneticinin rolü değiştirilemez." };
    }
  }

  const clash = await prisma.user.findFirst({
    where: { email, id: { not: id } },
    select: { id: true },
  });
  if (clash) return { error: "Bu e-posta başka bir kullanıcıda kayıtlı." };

  const broker = isBroker(role);
  const parentBrokerId =
    role === "BROKER" ? String(formData.get("parentBrokerId") ?? "") || null : null;
  if (parentBrokerId === id) return { error: "Hesap kendi ana hesabı olamaz." };
  if (parentBrokerId) {
    const ana = await prisma.user.findUnique({ where: { id: parentBrokerId }, select: { role: true } });
    if (ana?.role !== "BROKER_OWNER") return { error: "Seçilen ana hesap bulunamadı." };
  }

  const data: Record<string, unknown> = {
    name,
    email,
    role,
    phone: String(formData.get("phone") ?? "") || null,
    company: String(formData.get("company") ?? "") || null,
    accountManagerId: broker ? String(formData.get("accountManagerId") ?? "") || null : null,
    introducedById: broker ? String(formData.get("introducedById") ?? "") || null : null,
    parentBrokerId,
  };

  // Emlakçıya paylaşım kodu üret
  if (broker && !target.shareCode) {
    data.shareCode = await nextShareCode(name);
  }
  // Rol değişince açık oturum yeni yetkilerle yeniden açılmalı.
  if (role !== target.role) data.sessionVersion = { increment: 1 };

  await prisma.user.update({ where: { id }, data });
  // Ana hesap rolünden çıkan kullanıcının ekibi tekil emlakçıya döner.
  if (target.role === "BROKER_OWNER" && role !== "BROKER_OWNER") {
    await prisma.user.updateMany({ where: { parentBrokerId: id }, data: { parentBrokerId: null } });
  }
  await logActivity(s.uid, "updated", "user", id, `${name} güncellendi`);
  revalidatePath("/panel/kullanicilar");
  revalidatePath("/panel/emlakcilar");
  return { ok: true };
}

/**
 * Direktörün "Şifre sıfırla" düğmesi. Yeni geçici şifre üretir, bir kez
 * gösterir; kullanıcının açık oturumları kapanır ve ilk girişte şifre
 * değiştirmesi istenir. Şifreler okunabilir biçimde hiçbir yerde saklanmaz.
 */
export async function resetUserPassword(userId: string): Promise<ActionState> {
  const s = await requireSession();
  if (!isDirector(s.role)) return { error: "Şifre sıfırlama yalnızca direktördedir." };

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { error: "Kullanıcı bulunamadı." };

  const password = geciciSifre();
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      sessionVersion: { increment: 1 },
    },
  });
  await logActivity(s.uid, "updated", "user", userId, `${target.name} için şifre sıfırlandı`);

  const site = siteAdresi();
  return {
    ok: true,
    credentials: {
      name: target.name,
      email: target.email,
      password,
      loginUrl: isBroker(target.role) ? `${site}/emlakci/giris` : `${site}/panel/giris`,
      shareUrl: target.shareCode ? `${site}/projeler?ref=${target.shareCode}` : null,
    },
  };
}

/** Kullanıcıyı siler. Kayıtları (lead, satış) silinmez; ilişki boşa düşer. */
export async function deleteUser(userId: string): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "*");

  if (userId === s.uid) return { error: "Kendi hesabınızı silemezsiniz." };

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { error: "Kullanıcı bulunamadı." };

  if (target.role === "SUPER_ADMIN") {
    const admins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", active: true },
    });
    if (admins <= 1) return { error: "Son süper yönetici silinemez." };
  }

  await prisma.user.delete({ where: { id: userId } });
  await logActivity(s.uid, "deleted", "user", userId, `${target.name} silindi`);
  revalidatePath("/panel/kullanicilar");
  return { ok: true };
}

export async function toggleUserActive(userId: string) {
  const s = await requireSession();
  assertCan(s.role, "*");
  if (userId === s.uid) return { error: "Kendi hesabınızı kapatamazsınız." };
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) return { error: "Kullanıcı bulunamadı." };
  // Pasifleştirilen kullanıcının açık oturumu da kapanır.
  await prisma.user.update({
    where: { id: userId },
    data: { active: !u.active, sessionVersion: { increment: 1 } },
  });
  revalidatePath("/panel/kullanicilar");
  return { ok: true };
}

/* ============================================================= AYARLAR */

export async function saveSetting(key: string, value: unknown) {
  const s = await requireSession();
  assertCan(s.role, "*");
  await prisma.setting.upsert({
    where: { key },
    create: { key, value: value as never },
    update: { value: value as never },
  });
  revalidatePath("/panel/ayarlar");
  revalidatePath("/", "layout");
  return { ok: true };
}

/* upsertLead burada yeniden dışa aktarılmaz: "use server" dosyasından dışa
   aktarılan her fonksiyon oturumsuz çağrılabilen bir uç noktaya dönüşür. */

/* ----------------------------------------------------- Takip hatırlatması */

/** Lead'e "şu tarihte ara" notu ve tarihi yazar. */
export async function setFollowUp(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const s = await requireSession();
  assertCan(s.role, "leads");

  const leadId = String(formData.get("leadId") ?? "");
  const tarih = String(formData.get("followUpAt") ?? "");
  const not = String(formData.get("followUpNote") ?? "").trim();

  if (!leadId) return { error: "Lead bulunamadı." };
  await assertLeadErisimi(s, leadId);

  // Boş tarih hatırlatmayı kaldırır.
  if (!tarih) {
    await prisma.lead.update({
      where: { id: leadId },
      data: { followUpAt: null, followUpNote: null, followUpDoneAt: null },
    });
    revalidatePath(`/panel/leadler/${leadId}`);
    return { ok: true };
  }

  const d = new Date(tarih);
  if (Number.isNaN(d.getTime())) return { error: "Geçerli bir tarih seçin." };

  await prisma.lead.update({
    where: { id: leadId },
    data: { followUpAt: d, followUpNote: not || null, followUpDoneAt: null },
  });
  await prisma.leadActivity.create({
    data: {
      leadId,
      userId: s.uid,
      type: "SYSTEM",
      title: "Takip hatırlatması kuruldu",
      detail: `${d.toLocaleDateString("tr-TR")}${not ? ` — ${not}` : ""}`,
    },
  });

  revalidatePath(`/panel/leadler/${leadId}`);
  return { ok: true };
}

/** Hatırlatmayı tamamlandı işaretler. */
export async function completeFollowUp(leadId: string) {
  const s = await requireSession();
  assertCan(s.role, "leads");
  await assertLeadErisimi(s, leadId);
  await prisma.lead.update({
    where: { id: leadId },
    data: { followUpDoneAt: new Date() },
  });
  revalidatePath(`/panel/leadler/${leadId}`);
}
