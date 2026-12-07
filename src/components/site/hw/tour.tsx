"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X, Rotate3d, ExternalLink } from "lucide-react";
import { useSite } from "./ctx";

/**
 * 360° tur katmanı.
 *
 * Tur ayrı bir sitede barındığı için tam ekran bir katmanda iframe ile açılır.
 * Bileşen adresi dışarıdan alır: arkasında gerçek tur olmayan projede hiç
 * çağrılmaz, böylece boş "Turu Başlat" butonu oluşmaz.
 */
export function HwTourButton({
  url,
  label,
  className = "hw-btn hw-btn--line",
}: {
  url: string;
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Rotate3d size={16} /> {label}
      </button>
      {open && <Katman url={url} label={label} onClose={() => setOpen(false)} />}
    </>
  );
}

function Katman({ url, label, onClose }: { url: string; label: string; onClose: () => void }) {
  const { d } = useSite();
  // Portal yalnızca tarayıcıda açılabilir; efekt içinde setState yapmak
  // yerine istemcide olup olmadığımızı doğrudan okuyoruz.
  const mounted = useSyncExternalStore(aboneOlma, () => true, () => false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="hw-tour">
      <div className="hw-tour__bar">
        <p>
          <Rotate3d size={17} /> {label}
        </p>
        <div>
          <a href={url} target="_blank" rel="noreferrer">
            <ExternalLink size={14} />
            <span>{d.tour.newTab}</span>
          </a>
          <button type="button" onClick={onClose} aria-label={d.tour.close}>
            <X size={20} />
          </button>
        </div>
      </div>
      {/* VR gözlükle kullanım bozulmasın diye hareket ve XR izinleri açık. */}
      <iframe
        src={url}
        title={label}
        allow="fullscreen; accelerometer; gyroscope; magnetometer; xr-spatial-tracking"
        allowFullScreen
      />
    </div>,
    document.body
  );
}

/** Abonelik gerektirmeyen boş kaynak — yalnızca sunucu/istemci ayrımı için. */
function aboneOlma() {
  return () => {};
}

/** Proje sayfasındaki geniş tur kartı. */
export function HwTourCard({
  url,
  label,
  projectName,
}: {
  url: string;
  label: string;
  projectName?: string;
}) {
  return (
    <div className="hw-box hw-box--dark">
      <h3>360°</h3>
      <p className="hw-tour__lead">
        {projectName
          ? `${projectName} dairelerini tarayıcınızdan adım adım gezin.`
          : "Projeyi tarayıcınızdan adım adım gezin."}
      </p>
      <div style={{ marginTop: 18 }}>
        <HwTourButton url={url} label={label} className="hw-btn hw-btn--accent" />
      </div>
    </div>
  );
}
