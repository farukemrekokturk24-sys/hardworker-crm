import type { Metadata } from "next";
import { HwPageHero } from "@/components/site/hw/page-hero";
import { getDict } from "@/i18n";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni",
  robots: { index: true, follow: true },
};

export default async function KvkkPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const d = getDict(l);

  return (
    <>
      <HwPageHero
        short
        locale={l}
        homeLabel={d.nav.home}
        crumbs={[{ href: "/kvkk", label: "KVKK" }]}
        title="KVKK Aydınlatma Metni"
        lead="Kişisel verilerinizin işlenmesine ilişkin bilgilendirme"
      />
      <section className="hw-sec">
        <div className="hw-wrap">
          <div className="hw-prose">
          <Block title="Veri Sorumlusu">
            {BRAND.fullName} (&quot;Şirket&quot;), kişisel verilerinizin güvenliğine önem
            verir. Bu metin, Şirket tarafından toplanan kişisel verilerin işlenme amaçlarını
            ve haklarınızı açıklamak üzere hazırlanmıştır.
          </Block>

          <Block title="İşlenen Kişisel Veriler">
            Web sitemiz üzerinden fiyat listesi talebi, iletişim formu ya da proje gezisi
            talebi oluşturduğunuzda ad-soyad, telefon numarası, e-posta adresi, ülke bilgisi
            ve talebinize ilişkin tercihleriniz (bütçe aralığı, ilgilendiğiniz proje, alım
            amacı) işlenmektedir. Ayrıca site kullanımınıza dair teknik veriler (IP adresi,
            tarayıcı bilgisi, görüntülediğiniz sayfalar) kayıt altına alınır.
          </Block>

          <Block title="İşleme Amaçları">
            Verileriniz; talebinizin karşılanması, size uygun proje ve ödeme seçeneklerinin
            sunulması, satış sürecinin yürütülmesi, randevu planlaması, müşteri ilişkileri
            yönetimi ve yasal yükümlülüklerin yerine getirilmesi amaçlarıyla işlenir.
          </Block>

          <Block title="Hukuki Sebep">
            Kişisel verileriniz, açık rızanıza ve sözleşmenin kurulması ya da ifasıyla
            doğrudan ilgili olması hukuki sebeplerine dayanarak işlenmektedir.
          </Block>

          <Block title="Verilerin Aktarımı">
            Kişisel verileriniz, yasal zorunluluklar dışında üçüncü taraflarla paylaşılmaz.
            Satış sürecinin yürütülmesi için gerekli olduğu ölçüde grup şirketlerimiz ve
            hizmet aldığımız tedarikçilerle sınırlı paylaşım yapılabilir.
          </Block>

          <Block title="Saklama Süresi">
            Verileriniz, işleme amacının gerektirdiği süre boyunca ve ilgili mevzuatta
            öngörülen zamanaşımı süreleri boyunca saklanır; sürenin dolmasıyla silinir ya da
            anonim hale getirilir.
          </Block>

          <Block title="Haklarınız">
            Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme,
            düzeltilmesini ya da silinmesini isteme, işlemeye itiraz etme ve zararın
            giderilmesini talep etme haklarına sahipsiniz. Taleplerinizi{" "}
            <a href={`mailto:${BRAND.email}`} >
              {BRAND.email}
            </a>{" "}
            adresine iletebilirsiniz.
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
