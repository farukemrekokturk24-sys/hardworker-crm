import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";

/**
 * Bulunamayan sayfa.
 * Dil bilgisi bu dosyada okunamadığı için bağlantılar kök (Türkçe) adrese
 * gider; middleware öneksiz adresi zaten Türkçeye yazar.
 */
export default function NotFound() {
  return (
    <section className="hw-sec hw-404">
      <div className="hw-wrap">
        <p className="hw-404__num" aria-hidden>
          404
        </p>
        <h1 className="hw-page__title" style={{ color: "var(--hw-ink)" }}>
          Sayfa bulunamadı
        </h1>
        <p className="hw-lead">Aradığınız sayfa taşınmış ya da kaldırılmış olabilir.</p>
        <div className="hw-page__acts">
          <Link href="/" className="hw-cta-pill">
            <span>Ana sayfa</span>
            <i>
              <ArrowUpRight size={16} />
            </i>
          </Link>
          <Link href="/projeler" className="hw-btn hw-btn--line">
            Projeler <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
