"use client";

import { useEffect } from "react";

/**
 * Sunum linkiyle gelen ziyaretçinin sayfada kalma süresini ölçer.
 *
 * Yalnızca /s/<token> üzerinden gelindiğinde yazılan "hw_visit" çerezi varsa
 * çalışır; başka ziyaretçi izlenmez. Süre periyodik olarak ve sayfadan
 * ayrılırken gönderilir. Sekme arka plandayken sayaç durur.
 */
export function DwellTracker() {
  useEffect(() => {
    const anahtar = document.cookie
      .split("; ")
      .find((c) => c.startsWith("hw_visit="))
      ?.slice("hw_visit=".length);
    if (!anahtar) return;

    let saniye = 0;
    let sonGonderilen = 0;

    const sayac = window.setInterval(() => {
      if (document.visibilityState === "visible") saniye += 1;
    }, 1000);

    const gonder = (beacon: boolean) => {
      if (saniye <= sonGonderilen) return;
      sonGonderilen = saniye;
      const govde = JSON.stringify({ visitKey: anahtar, seconds: saniye });
      try {
        if (beacon && navigator.sendBeacon) {
          navigator.sendBeacon(
            "/api/kalis",
            new Blob([govde], { type: "application/json" })
          );
        } else {
          fetch("/api/kalis", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: govde,
            keepalive: true,
          }).catch(() => {});
        }
      } catch {
        /* ölçüm başarısızsa sayfa etkilenmez */
      }
    };

    // 15 saniyede bir ara kayıt — sekme kapanmadan da veri düşsün.
    const periyot = window.setInterval(() => gonder(false), 15000);

    const gorunurluk = () => {
      if (document.visibilityState === "hidden") gonder(true);
    };
    document.addEventListener("visibilitychange", gorunurluk);
    window.addEventListener("pagehide", () => gonder(true));

    return () => {
      window.clearInterval(sayac);
      window.clearInterval(periyot);
      document.removeEventListener("visibilitychange", gorunurluk);
      gonder(true);
    };
  }, []);

  return null;
}
