"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  decidePendingLead, approveLeadDelete, rejectLeadDelete,
} from "@/app/panel/(crm)/actions";

/** Çakışan kayıt için Onayla / Reddet düğmeleri. */
export function PendingDecision({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const karar = (k: "APPROVED" | "REJECTED") => {
    const soru =
      k === "APPROVED"
        ? `"${name}" ayrı bir lead olarak açılsın mı? İlk kayıt olduğu gibi kalır.`
        : `"${name}" kaydı reddedilsin mi? Kayıt açılmaz, ekleyen kişi sonucu görür.`;
    if (!confirm(soru)) return;
    start(async () => {
      const r = await decidePendingLead(id, k);
      if (r?.error) setErr(r.error);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={() => karar("APPROVED")} disabled={pending}>
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Ayrı kayıt olarak onayla
      </Button>
      <Button size="sm" variant="outline" onClick={() => karar("REJECTED")} disabled={pending}>
        <X size={14} /> Reddet
      </Button>
      {err && <span className="text-xs font-medium text-rose-600">{err}</span>}
    </div>
  );
}

/** Silme isteği için Sil / Reddet düğmeleri. */
export function DeleteDecision({ leadId, label }: { leadId: string; label: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => {
          if (!confirm(`${label} silinsin mi?`)) return;
          start(async () => {
            const r = await approveLeadDelete(leadId);
            if (r?.error) setErr(r.error);
          });
        }}
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Silmeyi onayla
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await rejectLeadDelete(leadId);
            if (r?.error) setErr(r.error);
          })
        }
      >
        <X size={14} /> Reddet, kayıt kalsın
      </Button>
      {err && <span className="text-xs font-medium text-rose-600">{err}</span>}
    </div>
  );
}
