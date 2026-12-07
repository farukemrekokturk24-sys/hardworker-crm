"use client";

import { ArrowRight } from "lucide-react";
import { usePriceGate } from "../price-gate";
import { useSite } from "./ctx";

/**
 * Fiyat satırı.
 *
 * Gerçek fiyat sunucuda maskelenir; kilitliyken `price` null gelir ve
 * istemciye hiç gönderilmez. Kilit ikonu ya da bulanık sayı kullanılmaz,
 * sade bir "Fiyatı gör →" bağlantısı gösterilir.
 */
export function HwPrice({
  price,
  projectId,
  unitId,
  projectName,
  prefix,
}: {
  price: string | null;
  projectId?: string;
  unitId?: string;
  projectName?: string;
  /** "Başlangıç" gibi küçük ön etiket. */
  prefix?: string;
}) {
  const { unlocked, open } = usePriceGate();
  const { d } = useSite();

  if (unlocked && price) {
    return (
      <span className="hw-price">
        {prefix && <small>{prefix}</small>}
        <strong>{price}</strong>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => open({ projectId, unitId, projectName })}
      className="hw-price__link"
      title={d.price.gateTitle}
    >
      {d.common.seePrice} <ArrowRight size={15} />
    </button>
  );
}
