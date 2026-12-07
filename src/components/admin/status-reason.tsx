"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, textareaClass } from "@/components/ui/primitives";
import { LEAD_STATUS_LABELS, STATUS_REASON_REQUIRED } from "@/lib/constants";

const IPUCU: Record<string, string> = {
  PASSIVE: "Örn. aramalara dönmedi, fiyatı yüksek buldu, şimdilik düşünmüyor…",
  LOST: "Örn. başka bir projeden aldı, satın almaktan vazgeçti…",
};

/**
 * Pasif / Olumsuz ya da Kaybedildi'ye alırken nedenin yazıldığı küçük
 * pencere. Pasif / Olumsuz için neden zorunludur; neden aşama geçmişinde
 * görünür ve yeni proje kampanyalarında müşteriye dönerken işe yarar.
 */
export function StatusReasonDialog({
  status,
  onConfirm,
  onCancel,
}: {
  status: string;
  onConfirm: (note: string) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const zorunlu = (STATUS_REASON_REQUIRED as readonly string[]).includes(status);

  const gonder = async () => {
    if (zorunlu && note.trim().length < 3) {
      setError("Nedeni kısaca yazın.");
      return;
    }
    setPending(true);
    const hata = await onConfirm(note.trim());
    setPending(false);
    if (hata) setError(hata);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-dark/50 backdrop-blur-sm anim-fade" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${LEAD_STATUS_LABELS[status]} nedeni`}
        className="relative w-full sm:max-w-md card rounded-t-3xl sm:rounded-2xl anim-slide-up sm:anim-scale safe-b"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border">
          <h3 className="font-bold text-ink">{LEAD_STATUS_LABELS[status]} — neden?</h3>
          <button
            onClick={onCancel}
            aria-label="Kapat"
            className="h-9 w-9 rounded-lg grid place-items-center text-muted hover:text-ink hover:bg-surface-2 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <Field label="Neden" required={zorunlu}>
            <textarea
              autoFocus
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={IPUCU[status]}
              className={textareaClass}
            />
          </Field>
          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onCancel}>Vazgeç</Button>
            <Button type="button" onClick={gonder} disabled={pending}>
              {pending && <Loader2 size={15} className="animate-spin" />}
              Kaydet
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
