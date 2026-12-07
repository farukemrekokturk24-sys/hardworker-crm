import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { can, BROKER_ROLES } from "@/lib/permissions";
import { leadKapsami, maskele } from "@/lib/lead-gizlilik";
import { LEAD_STATUS_LABELS, LEAD_SOURCE_LABELS } from "@/lib/constants";
import { prettyPhone } from "@/lib/utils";

/**
 * Lead ve acente listelerini Excel'de açılabilir dosya olarak indirir.
 *
 * CSV üretilir ve başına BOM konur; Excel dosyayı Türkçe karakterlerle
 * doğru açar. Ayraç olarak noktalı virgül kullanılır (Türkçe Excel'in
 * varsayılanı). Dış servis ya da ek paket gerekmez.
 */

function csvAlan(v: unknown): string {
  const t = v === null || v === undefined ? "" : String(v);
  return `"${t.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
}

function csvYap(basliklar: string[], satirlar: unknown[][]): string {
  const govde = [basliklar, ...satirlar]
    .map((r) => r.map(csvAlan).join(";"))
    .join("\r\n");
  return "﻿" + govde; // BOM — Excel'in UTF-8'i tanıması için
}

function tarih(d: Date | null | undefined): string {
  return d ? new Date(d).toLocaleString("tr-TR") : "";
}

export async function GET(req: NextRequest) {
  const s = await getSession();
  if (!s || s.mustChangePassword) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const tur = req.nextUrl.searchParams.get("tur") ?? "leadler";

  if (tur === "acenteler") {
    if (!can(s.role, "brokers") && !can(s.role, "*")) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const brokerlar = await prisma.user.findMany({
      where: {
        role: { in: [...BROKER_ROLES] },
        // Danışman yalnızca sorumlusu olduğu acenteleri indirir.
        ...(s.role === "AGENT"
          ? { OR: [{ accountManagerId: s.uid }, { parentBroker: { accountManagerId: s.uid } }] }
          : {}),
      },
      include: {
        accountManager: { select: { name: true } },
        introducedBy: { select: { name: true } },
        parentBroker: { select: { name: true, company: true } },
        shareLinks: { select: { clicks: true, dwellSeconds: true } },
        _count: { select: { referredLeads: true } },
      },
      orderBy: { name: "asc" },
    });

    const satirlar = brokerlar.map((b) => {
      const tiklama = b.shareLinks.reduce((t, l) => t + l.clicks, 0);
      const sure = b.shareLinks.reduce((t, l) => t + l.dwellSeconds, 0);
      return [
        b.name,
        b.company ?? "",
        b.role === "BROKER_OWNER" ? "Ana hesap" : b.parentBroker ? `Alt kullanıcı (${b.parentBroker.company || b.parentBroker.name})` : "Tekil",
        b.email,
        b.phone ? prettyPhone(b.phone) : "",
        b.introducedBy?.name ?? "",
        b.accountManager?.name ?? "",
        b.shareLinks.length,
        tiklama,
        Math.round(sure / 60),
        b._count.referredLeads,
        b.active ? "Aktif" : "Pasif",
        tarih(b.lastLogin),
      ];
    });

    const csv = csvYap(
      ["Acente", "Firma", "Hesap türü", "E-posta", "Telefon", "Getiren", "Sorumlu danışman",
       "Link sayısı", "Açılma", "Toplam kalış (dk)", "Getirdiği lead", "Durum", "Son giriş"],
      satirlar
    );
    return yanit(csv, "hardworker-acenteler");
  }

  // ── Lead listesi ────────────────────────────────────────────────────
  if (!can(s.role, "leads") && !can(s.role, "*")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  // Satış danışmanı yalnızca kapsamındaki lead'leri indirir; emlakçı
  // müşterilerinin kimliği dosyaya da maskeli yazılır.
  const leadler = await prisma.lead.findMany({
    where: { deletedAt: null, ...leadKapsami(s) },
    include: {
      project: { select: { name: true } },
      assignedTo: { select: { name: true } },
      referredBy: { select: { name: true, company: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  const satirlar = leadler.map((ham) => {
    const l = maskele(ham, s);
    return [
    l.refNo,
    l.name,
    l.gizli ? "" : prettyPhone(l.phone),
    l.email ?? "",
    l.country ?? "",
    LEAD_STATUS_LABELS[l.status] ?? l.status,
    LEAD_SOURCE_LABELS[l.source] ?? l.source,
    l.project?.name ?? "",
    l.assignedTo?.name ?? "",
    l.referredBy?.company || l.referredBy?.name || "",
    l.budgetMin ?? "",
    l.budgetMax ?? "",
    tarih(l.followUpAt),
    tarih(l.createdAt),
    tarih(l.lastActivityAt),
    ];
  });

  const csv = csvYap(
    ["Ref", "Ad Soyad", "Telefon", "E-posta", "Ülke", "Aşama", "Kaynak",
     "Proje", "Sorumlu danışman", "Getiren acente", "Bütçe alt", "Bütçe üst",
     "Takip tarihi", "Kayıt", "Son hareket"],
    satirlar
  );
  return yanit(csv, "hardworker-leadler");
}

function yanit(csv: string, ad: string) {
  const g = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${ad}-${g}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
