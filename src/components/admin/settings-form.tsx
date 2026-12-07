"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Field, inputClass } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { saveSetting } from "@/app/panel/(crm)/actions";
import { cn } from "@/lib/utils";

export function PriceGateSettings({
  enabled: initialEnabled,
  title: initialTitle,
}: {
  enabled: boolean;
  title: string;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [title, setTitle] = useState(initialTitle);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);

  const save = () =>
    start(async () => {
      await saveSetting("crm.priceGate.enabled", enabled);
      await saveSetting("crm.priceGate.title", title);
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    });

  return (
    <div className="space-y-5">
      <label className="flex items-center justify-between gap-4 cursor-pointer">
        <div>
          <p className="font-semibold text-ink">Fiyat kilidi aktif</p>
          <p className="text-sm text-muted mt-0.5">
            Kapatırsanız tüm ziyaretçiler fiyatları kayıt olmadan görür.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => setEnabled((v) => !v)}
          className={cn(
            "relative h-7 w-12 rounded-full transition-colors shrink-0",
            enabled ? "bg-brand" : "bg-surface-3"
          )}
        >
          <span
            className={cn(
              "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform",
              enabled ? "translate-x-6" : "translate-x-1"
            )}
          />
        </button>
      </label>

      <Field label="Form başlığı" hint="Ziyaretçiye gösterilen modal başlığı.">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          Kaydet
        </Button>
        {saved && (
          <span className="text-sm font-medium text-emerald-700">Kaydedildi</span>
        )}
      </div>
    </div>
  );
}

type KampanyaMaddesi = { title: string; text: string };

/**
 * Sitedeki kampanya metinleri (ana sayfa ve "Neden Kıbrıs" şeridi) ile
 * proje sayfalarındaki ödeme koşullarının yayın anahtarı. Müşteriden teyit
 * gelene kadar ödeme koşulları kapalı kalır; sitede yalnızca kampanya
 * maddeleri görünür.
 */
export function CampaignSettings({
  campaignKey,
  termsKey,
  items: ilk,
  termsPublished: ilkKosul,
}: {
  campaignKey: string;
  termsKey: string;
  items: KampanyaMaddesi[];
  termsPublished: boolean;
}) {
  const [items, setItems] = useState<KampanyaMaddesi[]>(ilk);
  const [terms, setTerms] = useState(ilkKosul);
  const [pending, start] = useTransition();
  const [durum, setDurum] = useState<{ ok: boolean; text: string } | null>(null);

  const degistir = (i: number, alan: keyof KampanyaMaddesi, v: string) =>
    setItems((xs) => xs.map((x, j) => (j === i ? { ...x, [alan]: v } : x)));
  const tasi = (i: number, yon: -1 | 1) =>
    setItems((xs) => {
      const j = i + yon;
      if (j < 0 || j >= xs.length) return xs;
      const y = xs.slice();
      [y[i], y[j]] = [y[j], y[i]];
      return y;
    });

  const save = () => {
    const temiz = items
      .map((x) => ({ title: x.title.trim(), text: x.text.trim() }))
      .filter((x) => x.title);
    if (temiz.length === 0) {
      setDurum({ ok: false, text: "En az bir kampanya maddesi girin." });
      return;
    }
    start(async () => {
      await saveSetting(campaignKey, temiz);
      await saveSetting(termsKey, terms);
      setItems(temiz);
      setDurum({ ok: true, text: "Kaydedildi — sitede hemen görünür." });
      setTimeout(() => setDurum(null), 2600);
    });
  };

  return (
    <div className="space-y-5">
      <ol className="space-y-3">
        {items.map((x, i) => (
          <li key={i} className="rounded-xl border border-border p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted num w-5">{i + 1}.</span>
              <input
                value={x.title}
                onChange={(e) => degistir(i, "title", e.target.value)}
                placeholder="Başlık (ör. %35 peşinat)"
                aria-label={`${i + 1}. madde başlığı`}
                className={cn(inputClass, "flex-1 font-semibold")}
              />
              <button
                type="button"
                onClick={() => tasi(i, -1)}
                disabled={i === 0}
                aria-label="Yukarı taşı"
                className="h-9 w-9 rounded-lg grid place-items-center text-muted hover:bg-surface-2 disabled:opacity-30"
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => tasi(i, 1)}
                disabled={i === items.length - 1}
                aria-label="Aşağı taşı"
                className="h-9 w-9 rounded-lg grid place-items-center text-muted hover:bg-surface-2 disabled:opacity-30"
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}
                aria-label="Maddeyi sil"
                className="h-9 w-9 rounded-lg grid place-items-center text-muted hover:text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
            <textarea
              value={x.text}
              onChange={(e) => degistir(i, "text", e.target.value)}
              rows={2}
              placeholder="Açıklama"
              aria-label={`${i + 1}. madde açıklaması`}
              className={cn(inputClass, "h-auto py-2 resize-y")}
            />
          </li>
        ))}
      </ol>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setItems((xs) => [...xs, { title: "", text: "" }])}
      >
        <Plus size={14} /> Madde ekle
      </Button>

      <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-border pt-5">
        <div>
          <p className="font-semibold text-ink">Ödeme koşullarını yayınla</p>
          <p className="text-sm text-muted mt-0.5">
            Kademeli indirim, kira garantisi ve vade metinleri proje
            sayfalarında görünür. Müşteri teyidi gelene kadar kapalı tutun.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={terms}
          onClick={() => setTerms((v) => !v)}
          className={cn(
            "relative h-7 w-12 rounded-full transition-colors shrink-0",
            terms ? "bg-brand" : "bg-surface-3"
          )}
        >
          <span
            className={cn(
              "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform",
              terms ? "translate-x-6" : "translate-x-1"
            )}
          />
        </button>
      </label>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          Kaydet
        </Button>
        {durum && (
          <span className={cn("text-sm font-medium", durum.ok ? "text-emerald-700" : "text-rose-600")}>
            {durum.text}
          </span>
        )}
      </div>
    </div>
  );
}
