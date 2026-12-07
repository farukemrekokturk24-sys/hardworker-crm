"use client";

import { Phone, MessageCircle } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { useSite } from "./ctx";

/**
 * Her sayfada duran WhatsApp ve "ara" butonları.
 * Mobilde başparmak erişiminde, masaüstünde sağ altta.
 */
export function HwFloating({ message }: { message?: string }) {
  const { d } = useSite();
  const wa = message
    ? `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${BRAND.whatsapp}`;

  return (
    <div className="hw-float">
      <a
        href={wa}
        target="_blank"
        rel="noreferrer"
        className="hw-float__btn hw-float__btn--wa"
        aria-label={d.common.whatsapp}
      >
        <MessageCircle size={20} />
        <span>{d.common.whatsapp}</span>
      </a>
      <a href={`tel:${BRAND.phoneRaw}`} className="hw-float__btn" aria-label={d.common.call}>
        <Phone size={19} />
        <span>{d.common.call}</span>
      </a>
    </div>
  );
}
