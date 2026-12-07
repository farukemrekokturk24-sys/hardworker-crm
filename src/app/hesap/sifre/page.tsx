import { redirect } from "next/navigation";
import { KeyRound, ShieldCheck, LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Card } from "@/components/ui/primitives";
import { PasswordForm } from "@/components/account/password-form";
import { logoutAction } from "@/app/panel/(crm)/actions";
import { getSession } from "@/lib/auth";
import { isBroker } from "@/lib/permissions";

export const metadata = {
  title: "Şifrenizi belirleyin",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

/**
 * Geçici şifreyle ilk giriş. Hesabı açan kişi (ör. emlakçıyı ekleyen
 * danışman) geçici şifreyi görmüştür; kullanıcı kendi şifresini belirlemeden
 * hiçbir panel sayfası açılmaz.
 */
export default async function ZorunluSifrePage() {
  const s = await getSession();
  if (!s) redirect("/panel/giris");
  if (!s.mustChangePassword) redirect(isBroker(s.role) ? "/emlakci" : "/panel");

  return (
    <div className="crm-theme min-h-dvh bg-bg grid place-items-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <Logo size="md" />
        <div>
          <h1 className="crm-h1 flex items-center gap-2">
            <KeyRound size={22} className="text-brand" /> Kendi şifrenizi belirleyin
          </h1>
          <p className="crm-sub mt-1.5">
            Merhaba {s.name.split(" ")[0]}, size verilen şifre geçicidir. Devam
            etmek için yalnızca sizin bileceğiniz yeni bir şifre belirleyin.
          </p>
        </div>

        <Card className="p-5 sm:p-6">
          <PasswordForm mevcutEtiketi="Size verilen geçici şifre" />
        </Card>

        <div className="flex items-start gap-3 rounded-xl bg-surface-2 px-4 py-3.5">
          <ShieldCheck size={18} className="text-brand shrink-0 mt-0.5" />
          <p className="text-[0.8125rem] text-muted leading-relaxed">
            Şifreniz geri döndürülemez biçimde saklanır; hesabınızı açan kişi
            dahil kimse yeni şifrenizi göremez. Şifre değişince bu hesapla
            açılmış diğer oturumlar kapanır.
          </p>
        </div>

        <form action={logoutAction}>
          <button
            type="submit"
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink transition-colors"
          >
            <LogOut size={15} /> Çıkış yap
          </button>
        </form>
      </div>
    </div>
  );
}
