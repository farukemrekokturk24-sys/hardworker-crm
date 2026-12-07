import "server-only";
import { cache } from "react";
import { randomInt } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { getAuthSecret } from "./secret";
import { STAFF_COOKIE as COOKIE } from "./cookies";

export { STAFF_COOKIE } from "./cookies";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 gün

export type SessionUser = {
  uid: string;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
  /** Oturum sürümü — şifre değişince eski oturumlar geçersiz olur. */
  sv?: number;
  /** Geçici şifreyle girildi; panele girmeden önce şifre değiştirilmeli. */
  mustChangePassword?: boolean;
};

/** Zorunlu şifre değiştirme sayfası */
export const SIFRE_DEGISTIR_YOLU = "/hesap/sifre";

export function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

/**
 * Geçici şifre üretir. Karışan karakterler (0/O, 1/l/I) kullanılmaz; ilk
 * girişte değiştirilmesi zorunlu olduğu için okunaklı olması yeterlidir.
 * Şifre yalnızca üretildiği anda bir kez gösterilir, hiçbir yerde düz metin
 * olarak saklanmaz.
 */
export function geciciSifre(uzunluk = 10): string {
  const harfler = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < uzunluk; i++) s += harfler[randomInt(harfler.length)];
  return s;
}

async function sign(user: SessionUser) {
  const { mustChangePassword: _m, ...payload } = user;
  void _m;
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(await getAuthSecret());
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, await getAuthSecret());
    if (!payload.uid) return null;
    return {
      uid: payload.uid as string,
      name: payload.name as string,
      email: payload.email as string,
      role: payload.role as string,
      avatar: (payload.avatar as string | undefined) ?? null,
      sv: typeof payload.sv === "number" ? payload.sv : 0,
    };
  } catch {
    return null;
  }
}

/**
 * Oturumu çözer ve veritabanıyla doğrular.
 *
 * İmza tek başına yetmez: kullanıcı pasifleştirildiyse ya da şifresi
 * değiştirildiyse/sıfırlandıysa eski oturum hemen geçersiz olmalı. Aksi hâlde
 * geçici şifreyle bir kez giren kişi (örn. emlakçının şifresini bilen
 * danışman) şifre değiştirildikten sonra da hesapta kalabilirdi.
 * Rol de her istekte veritabanından okunur. İstek başına bir kez çalışır.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await verifyToken(token);
  if (!s) return null;

  const u = await prisma.user.findUnique({
    where: { id: s.uid },
    select: {
      active: true, sessionVersion: true, mustChangePassword: true,
      role: true, name: true, email: true, avatar: true,
    },
  });
  if (!u || !u.active || u.sessionVersion !== (s.sv ?? 0)) return null;

  return {
    ...s,
    role: u.role,
    name: u.name,
    email: u.email,
    avatar: u.avatar,
    mustChangePassword: u.mustChangePassword,
  };
});

/**
 * Oturum zorunlu. Geçici şifreyle girilmişse şifre değiştirme sayfasına
 * yönlendirir — bu sayede hiçbir sayfa ya da işlem, şifre değiştirilmeden
 * müşteri verisi gösteremez.
 */
export async function requireSession(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHORIZED");
  if (s.mustChangePassword) redirect(SIFRE_DEGISTIR_YOLU);
  return s;
}

/** Oturum çerezini güncel kullanıcı bilgisiyle yeniden yazar. */
export async function oturumuYenile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  await oturumYaz({
    uid: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    sv: user.sessionVersion,
  });
}

async function oturumYaz(sessionUser: SessionUser) {
  (await cookies()).set(COOKIE, await sign(sessionUser), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function login(
  email: string,
  password: string
): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash))) {
    return { ok: false, error: "E-posta veya şifre hatalı." };
  }

  const sessionUser: SessionUser = {
    uid: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    sv: user.sessionVersion,
    mustChangePassword: user.mustChangePassword,
  };

  await oturumYaz(sessionUser);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() },
  });
  await logActivity(user.id, "login", "user", user.id, `${user.name} giriş yaptı`);

  return { ok: true, user: sessionUser };
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function logActivity(
  userId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  summary?: string,
  meta?: Record<string, unknown>
) {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        entity,
        entityId: entityId ?? null,
        summary: summary ?? null,
        meta: meta ? (meta as never) : undefined,
      },
    });
  } catch {
    /* log hatası akışı bozmaz */
  }
}

/** İstekten IP + user agent çıkarır (lead kaynağı için) */
export async function requestMeta() {
  const h = await headers();
  return {
    ipAddress:
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      h.get("x-real-ip") ??
      null,
    userAgent: h.get("user-agent"),
    referrer: h.get("referer"),
  };
}
