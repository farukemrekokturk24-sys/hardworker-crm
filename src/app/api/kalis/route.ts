import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Sunum linkiyle gelen ziyaretçinin sayfada kalma süresini biriktirir.
 * Dış servis kullanılmaz; sinyal yalnızca bu uç noktaya gider.
 *
 * İstemci sendBeacon ile { visitKey, seconds } yollar. Süre mutlak değer
 * olarak yazılır (artırılmaz), böylece tekrar gönderim şişirmez.
 */

const ENUST_SANIYE = 60 * 60; // tek ziyaret için makul üst sınır

export async function POST(req: NextRequest) {
  try {
    const veri = (await req.json()) as { visitKey?: string; seconds?: number };
    const visitKey = typeof veri.visitKey === "string" ? veri.visitKey : "";
    const saniye = Math.max(0, Math.min(Math.round(Number(veri.seconds) || 0), ENUST_SANIYE));

    if (!visitKey || saniye <= 0) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const ziyaret = await prisma.shareLinkVisit.findUnique({
      where: { visitKey },
      select: { id: true, linkId: true, seconds: true },
    });
    if (!ziyaret) return NextResponse.json({ ok: false }, { status: 404 });

    // Yalnızca artış kadar toplama eklenir.
    const fark = saniye - ziyaret.seconds;
    if (fark <= 0) return NextResponse.json({ ok: true });

    await prisma.$transaction([
      prisma.shareLinkVisit.update({
        where: { id: ziyaret.id },
        data: { seconds: saniye },
      }),
      prisma.shareLink.update({
        where: { id: ziyaret.linkId },
        data: { dwellSeconds: { increment: fark } },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
