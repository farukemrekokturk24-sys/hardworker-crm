"use client";

import { useActionState, useState, useTransition } from "react";
import { CalendarClock, Check, Loader2, X } from "lucide-react";
import { setFollowUp, completeFollowUp, type ActionState } from "@/app/panel/(crm)/actions";
import { Button } from "@/components/ui/button";
import { Card, Field, inputClass } from "@/components/ui/primitives";
import { cn, formatDate } from "@/lib/utils";

/** Bugünün tarihi — input[type=date] için YYYY-AA-GG. */
function bugun(ek = 0) {
  const d = new Date();
  d.setDate(d.getDate() + ek);
  return d.toISOString().slice(0, 10);
}

/**
 * "Şu tarihte ara" hatırlatması.
 * Günü geldiğinde panel açılışında bildirime dönüşür.
 */
type Props = {
  leadId: string;
  followUpAt: string | null;
  followUpDoneAt: string | null;
  followUpNote: string | null;
};

export function FollowUpCard(props: Props) {
  // Kayıttan sonra sunucudan gelen değer değişir; key ile açık/kapalı
  // durumu sıfırlanır, böylece form kendiliğinden özet görünüme döner.
  return <Kart key={`${props.followUpAt}|${props.followUpDoneAt}`} {...props} />;
}

function Kart({ leadId, followUpAt, followUpNote, followUpDoneAt }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(setFollowUp, {});
  const [acik, setAcik] = useState(!followUpAt);
  const [tamamlaniyor, start] = useTransition();

  const kurulu = !!followUpAt && !followUpDoneAt;
  const gecti = kurulu && new Date(followUpAt!) <= new Date();

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display font-bold text-ink text-base flex items-center gap-2">
          <CalendarClock size={17} className="text-brand" /> Takip hatırlatması
        </h3>
        {kurulu && !acik && (
          <button
            onClick={() => setAcik(true)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Değiştir
          </button>
        )}
      </div>

      {kurulu && !acik && (
        <div
          className={cn(
            "mt-4 rounded-xl px-4 py-3.5",
            gecti ? "bg-amber-50 ring-1 ring-amber-200" : "bg-surface-2"
          )}
        >
          <p className={cn("text-sm font-semibold", gecti ? "text-amber-900" : "text-ink")}>
            {formatDate(followUpAt!)}
            {gecti && " · bugün aranmalı"}
          </p>
          {followUpNote && (
            <p className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{followUpNote}</p>
          )}
          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => start(() => { completeFollowUp(leadId); })}
              disabled={tamamlaniyor}
            >
              {tamamlaniyor ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Arandı
            </Button>
          </div>
        </div>
      )}

      {followUpDoneAt && !acik && (
        <p className="mt-4 text-sm text-muted flex items-center gap-2">
          <Check size={15} className="text-emerald-600" />
          {formatDate(followUpDoneAt)} tarihinde arandı.
          <button
            onClick={() => setAcik(true)}
            className="font-semibold text-brand hover:underline"
          >
            Yeni hatırlatma
          </button>
        </p>
      )}

      {acik && (
        <form action={action} className="mt-4 space-y-3">
          <input type="hidden" name="leadId" value={leadId} />

          <Field label="Ne zaman aranacak?">
            <input
              type="date"
              name="followUpAt"
              defaultValue={followUpAt ? followUpAt.slice(0, 10) : bugun(1)}
              min={bugun()}
              className={inputClass}
            />
          </Field>

          <Field label="Not" hint="Hatırlatmada bu not görünür.">
            <input
              name="followUpNote"
              defaultValue={followUpNote ?? ""}
              maxLength={160}
              placeholder="Örn: 3+1 fiyatını iletecektim"
              className={inputClass}
            />
          </Field>

          {state.error && (
            <p className="text-sm font-medium text-rose-600 bg-rose-50 rounded-xl px-3.5 py-2.5">
              {state.error}
            </p>
          )}

          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? <Loader2 size={14} className="animate-spin" /> : <CalendarClock size={14} />}
              Kaydet
            </Button>
            {followUpAt && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setAcik(false)}
              >
                <X size={14} /> Vazgeç
              </Button>
            )}
          </div>
        </form>
      )}
    </Card>
  );
}
