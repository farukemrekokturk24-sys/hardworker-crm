"use server";

import { redirect } from "next/navigation";
import { login, SIFRE_DEGISTIR_YOLU } from "@/lib/auth";
import { isBroker } from "@/lib/permissions";

export type LoginState = { error?: string };

export async function loginAction(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/panel");

  if (!email || !password) {
    return { error: "E-posta ve şifre gerekli." };
  }

  const result = await login(email, password);
  if (!result.ok) return { error: result.error };

  // Geçici şifreyle girildiyse önce kendi şifresini belirler.
  if (result.user.mustChangePassword) redirect(SIFRE_DEGISTIR_YOLU);

  // Dış emlakçılar kendi paneline, şirket ekibi CRM'e gider. Yanlış giriş
  // ekranı kullanılsa bile kişi kendi paneline düşer.
  const broker = isBroker(result.user.role);
  const home = broker ? "/emlakci" : "/panel";
  const uygun = broker ? next.startsWith("/emlakci") : next.startsWith("/panel");
  redirect(uygun && !next.startsWith("/panel/giris") && !next.startsWith("/emlakci/giris") ? next : home);
}
