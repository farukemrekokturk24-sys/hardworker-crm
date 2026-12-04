import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { REF_COOKIE } from "@/lib/cookies";
import { bildir } from "@/lib/notify";
import { randomUUID } from "crypto";

/**
 * Emlakçı sunum linki: /s/<token>
 *
 * Açılma sayısını artırır, ziyaretçiyi emlakçıya bağlayan çerezi yazar ve
 * ilgili proje sayfasına yönlendirir. Böylece performans raporundaki
 * "açılma" rakamı gerçek tıklamaları yansıtır.
 */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;

  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: {
      project: { select: { slug: true, name: true } },
      user: { select: { id: true, shareCode: true, active: true, accountManagerId: true } },
    },
  });

  const target = new URL(
    link?.project?.slug ? `/projeler/${link.project.slug}` : "/projeler",
    req.nextUrl.origin
  );

  if (!link) {
    return NextResponse.redirect(new URL("/projeler", req.nextUrl.origin));
  }

  // Bu açılış için anonim bir ziyaret anahtarı: kalış süresi buna yazılır.
  const visitKey = randomUUID();

  // Sayaç hatası yönlendirmeyi engellememeli
  try {
    await prisma.shareLink.update({
      where: { id: link.id },
      data: { clicks: { increment: 1 }, lastOpenedAt: new Date() },
    });
    await prisma.shareLinkVisit.create({
      data: {
        linkId: link.id,
        visitKey,
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: req.headers.get("user-agent") ?? null,
      },
    });
    // Emlakçıya ve sorumlu danışmanına panel içi bildirim.
    const proje = link.project?.name ? ` — ${link.project.name}` : "";
    await bildir({
      userId: link.user.id,
      kind: "LINK_OPENED",
      title: `Gönderdiğiniz link açıldı${proje}`,
      body: link.label ? `Link: ${link.label}` : "Müşteriniz sunum linkini açtı.",
      href: "/emlakci",
    });
    if (link.user.accountManagerId) {
      await bildir({
        userId: link.user.accountManagerId,
        kind: "LINK_OPENED",
        title: `Acente linki açıldı${proje}`,
        body: link.label ?? "Sorumlusu olduğunuz acentenin linki açıldı.",
        href: "/panel/emlakcilar",
      });
    }
  } catch {
    /* yoksay */
  }

  const res = NextResponse.redirect(target);

  // Kalış süresi ölçümü için ziyaret anahtarı — yalnızca bu oturum boyunca.
  res.cookies.set("hw_visit", visitKey, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 2,
  });

  if (link.user.active && link.user.shareCode) {
    res.cookies.set(REF_COOKIE, link.user.shareCode, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 60,
    });
  }

  return res;
}
