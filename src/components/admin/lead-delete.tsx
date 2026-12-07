"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2, Trash2, Send, Clock3 } from "lucide-react";
import { Card, CardHeader, Field, textareaClass } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import {
  deleteLead, requestLeadDelete, type ActionState,
} from "@/app/panel/(crm)/actions";
import { formatDateTime } from "@/lib/utils";

/**
 * Lead silme. Direktör doğrudan siler; diğer roller nedeniyle birlikte
 * silme isteği gönderir ve istek direktöre bildirim olarak düşer.
 * Satılan, kaybedilen ve pasif müşteriler yeni proje kampanyaları için
 * listede kalır — silme yalnızca hatalı/deneme kayıtları içindir.
 */
export function LeadDeleteControl({
  leadId,
  director,
  request,
}: {
  leadId: string;
  director: boolean;
  request: { at: string; by: string | null; reason: string | null } | null;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(requestLeadDelete, {});
  const [silPending, startSil] = useTransition();
  const [silHata, setSilHata] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader
        title="Kaydı sil"
        subtitle={
          director
            ? "Hatalı ya da deneme kayıtları için. Satılan, kaybedilen ve pasif müşteriler kampanyalar için listede kalmalı."
            : "Silme direktör onayıyla yapılır."
        }
      />
      <div className="p-5 pt-0 space-y-3">
        {request && (
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
            <Clock3 size={16} className="shrink-0 mt-0.5" />
            <p>
              <strong>Silme isteği direktörde.</strong>{" "}
              {request.by && `${request.by} · `}
              {formatDateTime(request.at)}
              {request.reason && <span className="block mt-1">Neden: {request.reason}</span>}
            </p>
          </div>
        )}

        {director ? (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={silPending}
              onClick={() => {
                if (!confirm("Bu lead silinsin mi? Kayıt listeden kalkar.")) return;
                startSil(async () => {
                  const r = await deleteLead(leadId);
                  if (r?.error) setSilHata(r.error);
                });
              }}
            >
              {silPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Lead&apos;i sil
            </Button>
            {silHata && <p className="text-xs font-medium text-rose-600">{silHata}</p>}
          </>
        ) : request || state.ok ? (
          state.message && <p className="text-sm font-medium text-emerald-700">{state.message}</p>
        ) : open ? (
          <form action={action} className="space-y-3">
            <input type="hidden" name="leadId" value={leadId} />
            <Field label="Silme nedeni" required>
              <textarea
                name="reason"
                rows={2}
                required
                minLength={3}
                placeholder="Örn. deneme kaydı, yanlış numara…"
                className={textareaClass}
              />
            </Field>
            {state.error && <p className="text-xs font-medium text-rose-600">{state.error}</p>}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                Vazgeç
              </Button>
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Direktöre gönder
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            <Trash2 size={14} /> Silme isteği gönder
          </Button>
        )}
      </div>
    </Card>
  );
}
