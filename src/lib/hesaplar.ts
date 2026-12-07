import "server-only";
import { prisma } from "./prisma";
import { geciciSifre, hashPassword, logActivity } from "./auth";
import { slugify } from "./utils";

/*
 * Hesap açma yardımcıları. Bu dosya bilinçli olarak "use server" DEĞİLDİR:
 * buradaki fonksiyonlar yetki kontrolünü çağıran server action'a bırakır,
 * bu yüzden istemciden doğrudan çağrılabilir uç nokta olmamalıdır.
 */

export function siteAdresi(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  );
}

/** Emlakçı için okunabilir, benzersiz paylaşım kodu üretir (ör. "ayse-4f2a"). */
export async function nextShareCode(name: string): Promise<string> {
  const base =
    slugify(name).split("-").slice(0, 2).join("-").slice(0, 18) || "emlakci";
  for (let i = 0; i < 20; i++) {
    const code = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const taken = await prisma.user.findUnique({ where: { shareCode: code } });
    if (!taken) return code;
  }
  return `emlakci-${Date.now().toString(36)}`;
}

/**
 * Yeni hesap açılınca bir kez gösterilen giriş bilgileri. Şifre geçicidir,
 * ilk girişte değiştirilmesi zorunludur ve hiçbir yerde düz metin saklanmaz.
 */
export type GirisBilgisi = {
  name: string;
  email: string;
  password: string;
  /** Panel giriş linki — müşteriye gönderilmez */
  loginUrl: string;
  /** Müşteriye gönderilecek sunum linki (yalnız emlakçı) */
  shareUrl?: string | null;
};

/**
 * Emlakçı hesabı açar (tekil emlakçı, acente ana hesabı ya da bir ana hesabın
 * alt kullanıcısı). Şifre sistem tarafından geçici olarak üretilir, yalnızca
 * bu yanıtta bir kez döner ve ilk girişte değiştirilmesi zorunludur. Hesabı
 * açan kişi şifreyi sonradan göremez ve sıfırlayamaz — sıfırlama yalnızca
 * direktördedir. Böylece danışman emlakçının hesabına girip müşterilerini
 * göremez.
 */
export async function emlakciHesabiAc(
  input: {
    name: string;
    email: string;
    phone?: string | null;
    company?: string | null;
    role: "BROKER" | "BROKER_OWNER";
    accountManagerId?: string | null;
    introducedById?: string | null;
    parentBrokerId?: string | null;
  },
  acanId: string
): Promise<{ ok: true; credentials: GirisBilgisi } | { ok: false; error: string }> {
  const email = input.email.toLowerCase().trim();
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "Ad soyad gerekli." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Geçerli bir e-posta girin." };
  if (await prisma.user.findUnique({ where: { email } })) {
    return { ok: false, error: "Bu e-posta zaten kayıtlı." };
  }

  const password = geciciSifre();
  const shareCode = await nextShareCode(name);
  await prisma.user.create({
    data: {
      name,
      email,
      phone: input.phone || null,
      company: input.company || null,
      role: input.role,
      accountManagerId: input.accountManagerId || null,
      introducedById: input.introducedById || null,
      parentBrokerId: input.role === "BROKER" ? input.parentBrokerId || null : null,
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      shareCode,
    },
  });
  await logActivity(acanId, "created", "user", null, `${name} (emlakçı) eklendi`);

  const site = siteAdresi();
  return {
    ok: true,
    credentials: {
      name,
      email,
      password,
      loginUrl: `${site}/emlakci/giris`,
      shareUrl: `${site}/projeler?ref=${shareCode}`,
    },
  };
}
