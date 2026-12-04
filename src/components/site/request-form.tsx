"use client";

import { useActionState } from "react";
import { Loader2, CheckCircle2, Send } from "lucide-react";
import { requestInfo, type RegisterState } from "@/app/(site)/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/primitives";

export type TalepProje = { id: string; name: string };

/**
 * Ana sayfadaki kısa talep formu.
 * Gönderilen her talep CRM'e lead olarak düşer; aynı numara daha önce
 * kayıtlıysa mevcut lead güncellenir.
 */
export function RequestForm({ projects }: { projects: TalepProje[] }) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(
    requestInfo,
    { ok: false }
  );

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8 text-center">
        <CheckCircle2 size={30} className="text-emerald-600 mx-auto" />
        <p className="font-display font-bold text-emerald-900 text-lg mt-3">
          Talebiniz bize ulaştı
        </p>
        <p className="text-sm text-emerald-800 mt-2 leading-relaxed max-w-sm mx-auto">
          Satış danışmanımız en kısa sürede sizi arayacak. Acele ediyorsanız
          doğrudan +90 548 840 80 80 numarasından da ulaşabilirsiniz.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Ad Soyad" required error={state.fieldErrors?.name}>
          <input
            id="talep-ad"
            name="name"
            required
            autoComplete="name"
            placeholder="Adınız"
            className={inputClass}
          />
        </Field>
        <Field label="Telefon" required error={state.fieldErrors?.phone}>
          <input
            id="talep-tel"
            name="phone"
            type="tel"
            required
            inputMode="tel"
            autoComplete="tel"
            placeholder="+90 5XX XXX XX XX"
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="İlgilendiğiniz proje" hint="Emin değilseniz boş bırakabilirsiniz.">
        <select id="talep-proje" name="projectId" defaultValue="" className={selectClass}>
          <option value="">Fark etmez / henüz karar vermedim</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </Field>

      <Field label="Eklemek istediğiniz bir şey var mı?">
        <textarea
          id="talep-not"
          name="note"
          rows={3}
          maxLength={400}
          placeholder="Örneğin: 2+1 arıyorum, teslim tarihi benim için önemli."
          className={textareaClass}
        />
      </Field>

      {state.error && (
        <p className="text-sm font-medium text-rose-600 bg-rose-50 rounded-xl px-3.5 py-2.5">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? (
          <>
            <Loader2 size={17} className="animate-spin" /> Gönderiliyor...
          </>
        ) : (
          <>
            <Send size={17} /> Talebimi gönder
          </>
        )}
      </Button>

      <p className="text-xs text-muted text-center leading-relaxed">
        Numaranız yalnızca sizi aramak için kullanılır, üçüncü kişilerle paylaşılmaz.
      </p>
    </form>
  );
}
