import type { Metadata } from "next";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { getDict } from "@/i18n";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = { title: "Gizlilik Politikası" };

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);

  return (
    <>
      <HwPageHero
        short
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[{ href: "/gizlilik", label: "Gizlilik" }]}
        title="Gizlilik Politikası"
        lead="Bilgilerinizi nasıl topladığımız ve koruduğumuz"
      />
      <section className="hw-sec">
        <div className="hw-wrap">
          <div className="hw-prose">
          <Block title="Topladığımız Bilgiler">
            Sitemizi ziyaret ettiğinizde ad, telefon ve e-posta gibi doğrudan paylaştığınız
            bilgileri; ayrıca hangi projeleri ve daireleri görüntülediğiniz gibi kullanım
            verilerini toplarız. Bu veriler size daha isabetli öneriler sunmamızı sağlar.
          </Block>

          <Block title="Çerezler">
            Oturumunuzun devamlılığı için zorunlu çerezler kullanıyoruz. Fiyat listesini
            açtığınızda tarayıcınıza güvenli bir oturum çerezi yerleştirilir; bu çerez
            fiyatların sizin için açık kalmasını sağlar ve üçüncü taraflarla paylaşılmaz.
          </Block>

          <Block title="Bilgilerin Kullanımı">
            Bilgileriniz yalnızca talebinizin karşılanması, satış danışmanlığı hizmetinin
            sunulması ve sizinle iletişim kurulması amacıyla kullanılır. İzniniz olmadan
            pazarlama amaçlı üçüncü taraflara aktarılmaz.
          </Block>

          <Block title="Güvenlik">
            Verileriniz şifreli bağlantı üzerinden iletilir ve yetkilendirilmiş personel
            dışında erişime kapalı sistemlerde saklanır.
          </Block>

          <Block title="İletişim">
            Gizlilik uygulamalarımız hakkında sorularınız için{" "}
            <a href={`mailto:${BRAND.email}`} >
              {BRAND.email}
            </a>{" "}
            adresinden bize ulaşabilirsiniz.
          </Block>
          </div>
        </div>
      </section>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <h2>{title}</h2>
      <p>{children}</p>
    </>
  );
}
