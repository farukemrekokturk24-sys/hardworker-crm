"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, ShieldAlert } from "lucide-react";
import type { GirisBilgisi } from "@/lib/hesaplar";

/** Kopyalanacak metin — emlakçıya WhatsApp/e-posta ile iletilmek üzere. */
function metin(c: GirisBilgisi) {
  const satirlar = [
    `Merhaba ${c.name.split(" ")[0]},`,
    "",
    "Hardworker panel giriş bilgileriniz:",
    `Panel giriş linki: ${c.loginUrl}`,
    `E-posta: ${c.email}`,
    `Geçici şifre: ${c.password}`,
    "",
    "İlk girişte kendi şifrenizi belirlemeniz istenecek.",
  ];
  if (c.shareUrl) {
    satirlar.push(
      "",
      "Müşterilerinize göndereceğiniz sunum linki (panel giriş linkinden farklıdır):",
      c.shareUrl
    );
  }
  return satirlar.join("\n");
}

/**
 * Yeni açılan hesabın giriş bilgileri. Geçici şifre yalnızca bu kartta, bir
 * kez görünür; sayfa yenilenince bir daha gösterilmez. Panel giriş linki ile
 * müşteriye gönderilecek sunum linki ayrı adlandırılır.
 */
export function CredentialsCard({
  credentials: c,
  onClose,
}: {
  credentials: GirisBilgisi;
  onClose?: () => void;
}) {
  const [kopyalandi, setKopyalandi] = useState(false);

  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(metin(c));
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2200);
    } catch {
      window.prompt("Giriş bilgilerini kopyalayın:", metin(c));
    }
  };

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
      <p className="flex items-center gap-2 font-semibold text-ink">
        <KeyRound size={16} className="text-emerald-700" /> {c.name} için hesap hazır
      </p>
      <dl className="grid gap-2 text-sm">
        <Satir k="Panel giriş linki" v={c.loginUrl} />
        <Satir k="E-posta" v={c.email} />
        <Satir k="Geçici şifre" v={c.password} mono />
        {c.shareUrl && <Satir k="Sunum linki (müşteriye)" v={c.shareUrl} />}
      </dl>
      <p className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
        <ShieldAlert size={14} className="shrink-0 mt-px" />
        Geçici şifre yalnızca şimdi görünür ve ilk girişte değiştirilmesi
        zorunludur. Unutulursa yalnızca direktör sıfırlayabilir.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={kopyala}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-ink px-3.5 text-[0.8125rem] font-medium text-white hover:bg-black transition-colors"
        >
          {kopyalandi ? <Check size={15} /> : <Copy size={15} />}
          {kopyalandi ? "Kopyalandı" : "Giriş bilgilerini kopyala"}
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-[0.8125rem] font-medium text-ink-soft hover:bg-surface-2 transition-colors"
          >
            Tamam
          </button>
        )}
      </div>
    </div>
  );
}

function Satir({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-3 min-w-0">
      <dt className="sm:w-44 shrink-0 text-muted">{k}</dt>
      <dd className={mono ? "font-mono font-semibold text-ink tracking-wide" : "min-w-0 break-all text-ink"}>
        {v}
      </dd>
    </div>
  );
}
