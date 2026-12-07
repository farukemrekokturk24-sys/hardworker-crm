"use client";

import { useActionState, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { Field, inputClass, selectClass } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { CredentialsCard } from "@/components/admin/credentials-card";
import { createUser, type ActionState } from "@/app/panel/(crm)/actions";
import { cn } from "@/lib/utils";

type Secenek = { id: string; name: string };

const TURLER = [
  { key: "TEKIL", label: "Tekil emlakçı", hint: "Tek kişilik hesap." },
  { key: "ANA", label: "Acente ana hesap", hint: "Kendi danışmanlarını açar, ekibini izler." },
  { key: "ALT", label: "Acentenin danışmanı", hint: "Bir ana hesabın alt kullanıcısı." },
] as const;

/**
 * Emlakçı / acente hesabı açma formu. Şifre girilmez: sistem geçici şifre
 * üretir, bir kez gösterir ve ilk girişte değiştirilmesini zorunlu kılar.
 * Başarıdan sonra "Giriş bilgilerini kopyala" kartı açılır.
 */
export function BrokerAccountForm({
  staffOptions,
  owners,
  fixedManager,
  onDone,
}: {
  /** Getiren / sorumlu olarak seçilebilecek şirket içi personel */
  staffOptions: Secenek[];
  /** Alt kullanıcı açılabilecek acente ana hesapları */
  owners: (Secenek & { company: string | null })[];
  /** Satış danışmanı açıyorsa sorumlu her zaman kendisidir */
  fixedManager?: Secenek;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createUser, {});
  const [tur, setTur] = useState<(typeof TURLER)[number]["key"]>("TEKIL");

  if (state.ok && state.credentials) {
    return <CredentialsCard credentials={state.credentials} onClose={onDone} />;
  }

  const alt = tur === "ALT";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="role" value={tur === "ANA" ? "BROKER_OWNER" : "BROKER"} />

      <fieldset>
        <legend className="text-[0.8125rem] font-semibold text-ink mb-2">Hesap türü</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {TURLER.map((t) => (
            <label
              key={t.key}
              className={cn(
                "cursor-pointer rounded-xl border px-3.5 py-3 transition-colors",
                tur === t.key ? "border-brand bg-brand-50/60" : "border-border hover:bg-surface-2"
              )}
            >
              <input
                type="radio"
                name="_tur"
                value={t.key}
                checked={tur === t.key}
                onChange={() => setTur(t.key)}
                className="sr-only"
              />
              <span className="block text-sm font-semibold text-ink">{t.label}</span>
              <span className="block text-xs text-muted mt-0.5">{t.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {alt && (
        <Field label="Bağlı olduğu acente" required hint="Ofis ve sorumlu danışman ana hesaptan alınır.">
          <select name="parentBrokerId" required defaultValue="" className={selectClass}>
            <option value="" disabled>Ana hesap seçin</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.company ? `${o.company} — ${o.name}` : o.name}
              </option>
            ))}
          </select>
          {owners.length === 0 && (
            <p className="text-xs text-amber-700 mt-1.5">Önce bir acente ana hesabı açın.</p>
          )}
        </Field>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Ad Soyad" required>
          <input name="name" required className={inputClass} />
        </Field>
        <Field label="E-posta" required hint="Giriş için kullanılır.">
          <input name="email" type="email" required className={inputClass} />
        </Field>
        <Field label="Telefon">
          <input name="phone" type="tel" className={inputClass} />
        </Field>
      </div>

      {!alt && (
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Ofis / firma">
            <input name="company" className={inputClass} />
          </Field>
          <Field label="Acenteyi getiren">
            <select name="introducedById" defaultValue={fixedManager?.id ?? ""} className={selectClass}>
              <option value="">Belirtilmedi</option>
              {staffOptions.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Sorumlu danışman">
            {fixedManager ? (
              <p className={cn(inputClass, "flex items-center bg-surface-2 text-ink-soft")}>
                {fixedManager.name}
              </p>
            ) : (
              <select name="accountManagerId" defaultValue="" className={selectClass}>
                <option value="">Atanmadı</option>
                {staffOptions.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            )}
          </Field>
        </div>
      )}

      <p className="text-xs text-muted">
        Şifre girmeniz gerekmez: sistem geçici bir şifre üretir, emlakçı ilk
        girişte kendi şifresini belirler.
      </p>

      {state.error && (
        <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3.5 py-2.5 font-medium">
          {state.error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>Vazgeç</Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
          Hesabı aç
        </Button>
      </div>
    </form>
  );
}
