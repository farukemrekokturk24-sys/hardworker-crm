import "server-only";
import { prisma } from "./prisma";
import { normalizePhone, prettyPhone } from "./utils";
import { bildir, direktorler, ofisYoneticileri, type BildirimTuru } from "./notify";
import { isBroker, isDirector } from "./permissions";
import { leadEtiketi, musteriAcik, type Izleyici } from "./lead-gizlilik";

/** HW-2026-0042 — yıl bazlı sıralı referans */
export async function nextLeadRef(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `HW-${year}-`;
  const son = await prisma.lead.findFirst({
    where: { refNo: { startsWith: prefix } },
    orderBy: { refNo: "desc" },
    select: { refNo: true },
  });
  const n = son ? Number(son.refNo.slice(prefix.length)) || 0 : 0;
  return `${prefix}${String(n + 1).padStart(4, "0")}`;
}

export async function nextDealRef(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.deal.count({
    where: { refNo: { startsWith: `DEAL-${year}-` } },
  });
  return `DEAL-${year}-${String(count + 1).padStart(4, "0")}`;
}

/**
 * Mükerrer kontrolü için sadeleştirilmiş ad: küçük harf, Türkçe harfsiz,
 * tek boşluk. Onaylanmış ikinci kayıtlardaki " 02" eki atılır; böylece
 * "Kemal Bilgi 02" de "Kemal Bilgi" ile eşleşir.
 * (Migration'daki SQL karşılığıyla aynı kuralı izler.)
 */
export function adAnahtari(name: string): string {
  const tr: Record<string, string> = {
    Ç: "c", Ğ: "g", İ: "i", I: "i", Ö: "o", Ş: "s", Ü: "u",
    ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u",
    Â: "a", Î: "i", Û: "u", â: "a", î: "i", û: "u",
  };
  return name
    .replace(/[ÇĞİIÖŞÜçğıöşüÂÎÛâîû]/g, (c) => tr[c] ?? c)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ [0-9]{2}$/, "");
}

/**
 * Lead puanı — satış ekibinin önceliklendirmesi için.
 * Bütçe, ilgilenilen proje, iletişim bilgisi zenginliği ve davranış sinyalleri.
 */
export function scoreLead(input: {
  email?: string | null;
  budgetMax?: number | null;
  projectId?: string | null;
  unitId?: string | null;
  purpose?: string | null;
  viewCount?: number;
}): { score: number; temp: "HOT" | "WARM" | "COLD" } {
  // Telefon numarası bırakmak tek başına güçlü bir niyet sinyalidir.
  let s = 40;
  if (input.email) s += 10;
  if (input.projectId) s += 10;
  if (input.unitId) s += 15;
  if (input.purpose === "YATIRIM") s += 10;
  if (input.budgetMax && input.budgetMax >= 150000) s += 15;
  else if (input.budgetMax && input.budgetMax >= 90000) s += 8;
  s += Math.min(input.viewCount ?? 0, 10) * 2;
  s = Math.max(0, Math.min(100, s));
  return { score: s, temp: s >= 70 ? "HOT" : s >= 45 ? "WARM" : "COLD" };
}

/* ================================================================ Bildirim */

type BildirimLead = {
  id: string;
  no: number;
  name: string;
  phone: string;
  referredById: string | null;
  createdById: string | null;
};

/**
 * Lead hakkında birden çok kişiye bildirim bırakır; her alıcı yalnızca
 * görmeye yetkili olduğu kimliği görür (direktör ad + telefon, danışman
 * "Lead 013"). Bildirim metni veritabanına alıcıya özel yazılır, böylece
 * maskelenmemiş veri hiçbir zaman yetkisiz kişinin satırına düşmez.
 */
export async function leadBildirimi(
  aliciIdleri: (string | null | undefined)[],
  lead: BildirimLead,
  kind: BildirimTuru,
  yap: (k: { ad: string; telefon: string | null; acik: boolean }) => {
    title: string;
    body?: string | null;
  }
) {
  const idler = [...new Set(aliciIdleri.filter(Boolean) as string[])];
  if (!idler.length) return;
  const alicilar = await prisma.user.findMany({
    where: { id: { in: idler }, active: true },
    select: { id: true, role: true },
  });
  await Promise.all(
    alicilar.map((u) => {
      const acik = musteriAcik(lead, { uid: u.id, role: u.role });
      const metin = yap({
        ad: acik ? lead.name : leadEtiketi(lead.no),
        telefon: acik ? prettyPhone(lead.phone) : null,
        acik,
      });
      return bildir({
        userId: u.id,
        kind,
        title: metin.title,
        body: metin.body ?? null,
        href: isBroker(u.role) ? "/emlakci" : `/panel/leadler/${lead.id}`,
        leadId: lead.id,
      });
    })
  );
}

/** Emlakçının sorumlu danışmanı ve (alt kullanıcıysa) ana hesabı. */
async function emlakciCevresi(brokerId: string | null | undefined) {
  if (!brokerId) return null;
  return prisma.user.findUnique({
    where: { id: brokerId },
    select: {
      id: true, name: true, company: true, accountManagerId: true, parentBrokerId: true,
      parentBroker: { select: { accountManagerId: true, company: true, name: true } },
    },
  });
}

/* ============================================================ Lead açılışı */

export type YeniLeadGirdisi = {
  name: string;
  phone: string;
  email?: string | null;
  country?: string | null;
  source?: string;
  projectId?: string | null;
  unitId?: string | null;
  purpose?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  message?: string | null;
  referredById?: string | null;
  createdById?: string | null;
  assignedToId?: string | null;
  interestedTypes?: string[] | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  referrer?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

/**
 * Yeni lead açar; aşama geçmişi, sistem kaydı ve bildirimleri yazar.
 * Mükerrer kontrolü çağıran tarafından yapılmış olmalı.
 */
async function leadAc(input: YeniLeadGirdisi, opts?: { baslik?: string; detay?: string }) {
  const phone = normalizePhone(input.phone);
  const { score, temp } = scoreLead(input);

  const lead = await prisma.lead.create({
    data: {
      refNo: await nextLeadRef(),
      name: input.name.trim(),
      nameKey: adAnahtari(input.name),
      phone,
      email: input.email || null,
      country: input.country || null,
      source: input.source ?? "PRICE_GATE",
      status: "NEW",
      score,
      temp,
      projectId: input.projectId || null,
      unitId: input.unitId || null,
      purpose: input.purpose || null,
      budgetMin: input.budgetMin ?? null,
      budgetMax: input.budgetMax ?? null,
      message: input.message || null,
      referredById: input.referredById || null,
      createdById: input.createdById || null,
      assignedToId: input.assignedToId || null,
      interestedTypes: input.interestedTypes ? (input.interestedTypes as never) : undefined,
      utmSource: input.utmSource ?? null,
      utmMedium: input.utmMedium ?? null,
      utmCampaign: input.utmCampaign ?? null,
      referrer: input.referrer ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    },
  });

  await prisma.$transaction([
    prisma.leadStatusHistory.create({
      data: { leadId: lead.id, toStatus: "NEW", userId: input.createdById ?? null },
    }),
    prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        userId: input.createdById ?? null,
        type: "SYSTEM",
        title: opts?.baslik ?? "Lead oluşturuldu",
        detail: opts?.detay ?? `Kaynak: ${input.source ?? "PRICE_GATE"}`,
      },
    }),
  ]);

  // Ofise, emlakçının sorumlu danışmanına ve emlakçı tarafına bildirim.
  const cevre = await emlakciCevresi(lead.referredById);
  const acente = cevre?.parentBroker?.company || cevre?.company || cevre?.name;
  await leadBildirimi(
    [
      ...(await ofisYoneticileri()),
      cevre?.accountManagerId,
      cevre?.parentBroker?.accountManagerId,
    ].filter((id) => id !== input.createdById),
    lead,
    "NEW_LEAD",
    ({ ad, telefon }) => ({
      title: `Yeni müşteri adayı: ${ad}`,
      body: [telefon, acente ? `${acente} üzerinden` : null].filter(Boolean).join(" · ") || null,
    })
  );
  if (lead.referredById && lead.referredById !== input.createdById) {
    await leadBildirimi(
      [lead.referredById, cevre?.parentBrokerId],
      lead,
      "NEW_LEAD",
      ({ ad, telefon }) => ({ title: `${ad} kaydınıza eklendi`, body: telefon })
    );
  }

  return lead;
}

/* =========================================================== Çakışma onayı */

export type Eslesme = {
  lead: {
    id: string; no: number; name: string; phone: string;
    referredById: string | null; createdById: string | null;
    assignedToId: string | null;
  };
  neden: "PHONE" | "NAME" | "BOTH";
};

/**
 * Ad ya da telefonla mevcut bir lead bulur. Telefonlar ülke koduyla tek
 * biçime çevrilmiş hâlde karşılaştırılır. Telefon eşleşmesi önceliklidir.
 */
export async function eslesmeBul(
  input: { name: string; phone: string },
  opts?: { yalnizTelefon?: boolean }
): Promise<Eslesme | null> {
  const phone = normalizePhone(input.phone);
  const key = adAnahtari(input.name);
  const adIleAra = !opts?.yalnizTelefon && key.length >= 3;

  const adaylar = await prisma.lead.findMany({
    where: {
      deletedAt: null,
      OR: [{ phone }, ...(adIleAra ? [{ nameKey: key }] : [])],
    },
    select: {
      id: true, no: true, name: true, phone: true, nameKey: true,
      referredById: true, createdById: true, assignedToId: true,
    },
    orderBy: { createdAt: "asc" },
    take: 20,
  });
  if (!adaylar.length) return null;

  const telefonla = adaylar.find((l) => l.phone === phone);
  const adla = adIleAra ? adaylar.find((l) => l.nameKey === key) : undefined;
  const hedef = telefonla ?? adla!;
  const neden =
    telefonla && telefonla.nameKey === key && adIleAra
      ? "BOTH"
      : telefonla
        ? "PHONE"
        : "NAME";
  const { nameKey: _k, ...lead } = hedef;
  void _k;
  return { lead, neden };
}

export const ESLESME_ETIKET: Record<string, string> = {
  PHONE: "Telefon numarası aynı",
  NAME: "Ad soyad aynı",
  BOTH: "Ad soyad ve telefon aynı",
};

/** Onay bekleyen kayıt açar; aynı kişinin aynı numarayla bekleyen kaydı varsa onu döner. */
async function onayaAl(
  input: YeniLeadGirdisi,
  eslesme: Eslesme
): Promise<{ id: string }> {
  const phone = normalizePhone(input.phone);
  const bekleyen = await prisma.pendingLead.findFirst({
    where: {
      status: "PENDING",
      phone,
      createdById: input.createdById ?? null,
      referredById: input.referredById ?? null,
    },
    select: { id: true },
  });
  if (bekleyen) return bekleyen;

  const kayit = await prisma.pendingLead.create({
    data: {
      name: input.name.trim(),
      phone,
      email: input.email || null,
      country: input.country || null,
      purpose: input.purpose || null,
      message: input.message || null,
      source: input.source ?? "REFERRAL",
      projectId: input.projectId || null,
      createdById: input.createdById ?? null,
      referredById: input.referredById ?? null,
      matchedLeadId: eslesme.lead.id,
      matchReason: eslesme.neden,
    },
  });

  // Yalnızca direktöre gider; kayıt kime ait, başkası görmez.
  const ekleyen = input.createdById
    ? await prisma.user.findUnique({
        where: { id: input.createdById },
        select: { name: true, company: true },
      })
    : null;
  const kim = ekleyen
    ? ekleyen.company ? `${ekleyen.name} (${ekleyen.company})` : ekleyen.name
    : "Site formu";
  await Promise.all(
    (await direktorler()).map((userId) =>
      bildir({
        userId,
        kind: "APPROVAL",
        title: `Onay bekleyen kayıt: ${kayit.name}`,
        body: `${kim} ekledi · ${ESLESME_ETIKET[eslesme.neden]}`,
        href: "/panel/onaylar",
      })
    )
  );

  return kayit;
}

export type KayitSonucu =
  | { durum: "OLUSTU"; lead: { id: string; no: number } }
  | { durum: "ONAYDA" }
  | { durum: "KENDI"; lead: { id: string; no: number } };

/**
 * Danışmanın ya da emlakçının elle eklediği müşteri.
 *
 * Ad ya da telefon mevcut bir kayıtla eşleşirse sistem kaydı ne reddeder ne
 * de doğrudan ekler: kayıt "Onay bekliyor" durumuna alınır ve direktöre
 * bildirim gider. Ekleyen kişi yalnızca "Kayıt onaya düştü" mesajını görür;
 * kaydın kime ait olduğu gösterilmez. Eşleşen kayıt zaten ekleyenin kendi
 * kaydıysa bu söylenir (kendi verisidir, sızıntı değildir).
 */
export async function kayitEkle(
  input: YeniLeadGirdisi,
  ekleyen: Izleyici & { ekip?: string[] }
): Promise<KayitSonucu> {
  const eslesme = await eslesmeBul(input);

  if (!eslesme) {
    const lead = await leadAc(
      { ...input, createdById: ekleyen.uid },
      isBroker(ekleyen.role)
        ? { baslik: "Emlakçı tarafından eklendi", detay: "Emlakçı kendi müşterisini kaydetti." }
        : { baslik: "Lead panelden oluşturuldu", detay: `Kaynak: ${input.source ?? "MANUAL"}` }
    );
    return { durum: "OLUSTU", lead };
  }

  const m = eslesme.lead;
  const kendi = isBroker(ekleyen.role)
    ? !!m.referredById && (ekleyen.ekip ?? [ekleyen.uid]).includes(m.referredById)
    : isDirector(ekleyen.role) ||
      ((m.createdById === ekleyen.uid || m.assignedToId === ekleyen.uid) &&
        musteriAcik(m, ekleyen));
  if (kendi) return { durum: "KENDI", lead: m };

  await onayaAl({ ...input, createdById: ekleyen.uid }, eslesme);
  return { durum: "ONAYDA" };
}

/**
 * Siteden gelen kayıt (fiyat kapısı, iletişim, randevu, asistan).
 *
 * Aynı numara tekrar kayıt olursa yeni lead açılmaz; mevcut kayıt
 * zenginleştirilir. Ancak ziyaretçi bir emlakçının linkiyle geldiyse ve
 * numara başka bir sahipte (ya da ofiste) kayıtlıysa sahiplik sessizce
 * değişmez: ikinci kayıt direktör onayına düşer.
 */
export async function upsertLead(input: YeniLeadGirdisi) {
  const phone = normalizePhone(input.phone);
  const eslesme = await eslesmeBul({ name: input.name, phone }, { yalnizTelefon: true });

  if (!eslesme) {
    const lead = await leadAc({ ...input, phone });
    return { lead, isNew: true, duplicate: false };
  }

  const existing = await prisma.lead.findUniqueOrThrow({ where: { id: eslesme.lead.id } });
  const cakisma = !!input.referredById && input.referredById !== existing.referredById;
  const { score, temp } = scoreLead(input);

  const updated = await prisma.lead.update({
    where: { id: existing.id },
    data: {
      // İsim yalnızca boşsa (numarayla açılmış kayıt) doldurulur.
      ...(existing.name === prettyPhone(existing.phone) && input.name && !cakisma
        ? { name: input.name, nameKey: adAnahtari(input.name) }
        : {}),
      email: existing.email ?? input.email ?? null,
      country: existing.country ?? input.country ?? null,
      projectId: input.projectId ?? existing.projectId,
      unitId: input.unitId ?? existing.unitId,
      purpose: input.purpose ?? existing.purpose,
      budgetMin: input.budgetMin ?? existing.budgetMin,
      budgetMax: input.budgetMax ?? existing.budgetMax,
      interestedTypes: input.interestedTypes
        ? (input.interestedTypes as never)
        : (existing.interestedTypes as never),
      score: Math.max(existing.score, score),
      temp: existing.score >= score ? existing.temp : temp,
      lastActivityAt: new Date(),
    },
  });

  await prisma.leadActivity.create({
    data: {
      leadId: updated.id,
      type: "SYSTEM",
      title: cakisma ? "Tekrar kayıt — direktör onayı bekliyor" : "Siteye tekrar kayıt oldu",
      detail: cakisma
        ? "Müşteri başka bir sunum linkinden yeniden kayıt oldu; sahiplik değişmedi."
        : input.message ?? "Fiyat listesi yeniden görüntülendi.",
    },
  });

  if (cakisma) await onayaAl({ ...input, phone, createdById: null }, eslesme);

  return { lead: updated, isNew: false, duplicate: cakisma };
}

/**
 * Onaylanan ikinci kayıt ayrı lead olarak açılır; ilk kayıt silinmez.
 * Aynı adlı kayıtlar sıra ekiyle ayrılır: "Kemal Bilgi 02", "Kemal Bilgi 03".
 */
async function siraliAd(name: string): Promise<string> {
  const temel = name.trim().replace(/ [0-9]{2}$/, "");
  const ayni = await prisma.lead.count({ where: { nameKey: adAnahtari(temel) } });
  if (ayni === 0) return temel;
  return `${temel} ${String(Math.max(ayni + 1, 2)).padStart(2, "0")}`;
}

/** Direktör kararı: onayla → ayrı lead açılır; reddet → kayıt açılmaz. */
export async function onayKarari(
  pendingId: string,
  karar: "APPROVED" | "REJECTED",
  direktor: Izleyici
): Promise<{ ok: true; leadId?: string } | { ok: false; error: string }> {
  if (!isDirector(direktor.role)) return { ok: false, error: "Yetkiniz yok." };

  const p = await prisma.pendingLead.findUnique({ where: { id: pendingId } });
  if (!p || p.status !== "PENDING") return { ok: false, error: "Kayıt bulunamadı ya da karar verilmiş." };

  // Aynı kayda iki kez karar verilmesini önle (iki sekme / çift tık).
  const kilit = await prisma.pendingLead.updateMany({
    where: { id: p.id, status: "PENDING" },
    data: { status: karar, decidedById: direktor.uid, decidedAt: new Date() },
  });
  if (kilit.count === 0) return { ok: false, error: "Bu kayda zaten karar verildi." };

  let leadId: string | undefined;
  if (karar === "APPROVED") {
    const ekleyen = p.createdById
      ? await prisma.user.findUnique({ where: { id: p.createdById }, select: { role: true } })
      : null;
    const lead = await leadAc(
      {
        name: await siraliAd(p.name),
        phone: p.phone,
        email: p.email,
        country: p.country,
        purpose: p.purpose,
        message: p.message,
        source: p.source,
        projectId: p.projectId,
        referredById: p.referredById,
        createdById: p.createdById,
        // Danışmanın eklediği kayıt, doğrudan eklemede olduğu gibi kendisine atanır.
        assignedToId: ekleyen?.role === "AGENT" ? p.createdById : null,
      },
      {
        baslik: "Direktör onayıyla ayrı kayıt olarak açıldı",
        detay: ekleyen && isBroker(ekleyen.role)
          ? "Emlakçı tarafından eklendi; mevcut bir kayıtla eşleştiği için onaya düşmüştü."
          : "Mevcut bir kayıtla eşleştiği için onaya düşmüştü.",
      }
    );
    leadId = lead.id;
    await prisma.pendingLead.update({ where: { id: p.id }, data: { resultLeadId: lead.id } });
  }

  // Ekleyen sonucu görür; reddedilen kayıt hakkında ayrıntı verilmez.
  const hedef = p.createdById ?? p.referredById;
  if (hedef) {
    const u = await prisma.user.findUnique({ where: { id: hedef }, select: { role: true } });
    await bildir({
      userId: hedef,
      kind: "APPROVAL",
      title:
        karar === "APPROVED"
          ? `${p.name} kaydınız onaylandı`
          : `${p.name} kaydınız onaylanmadı`,
      body:
        karar === "APPROVED"
          ? "Kayıt listenize eklendi."
          : "Bu müşteri için yeni kayıt açılmadı. Ayrıntı için ofisle görüşebilirsiniz.",
      href: u && isBroker(u.role) ? "/emlakci" : leadId ? `/panel/leadler/${leadId}` : "/panel/leadler",
      leadId: leadId ?? null,
    });
  }

  return { ok: true, leadId };
}
