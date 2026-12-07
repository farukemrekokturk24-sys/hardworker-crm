import { redirect } from "next/navigation";
import { Lock, Phone, Mail, MapPin, Shield, Megaphone } from "lucide-react";
import { Card, CardHeader, Badge } from "@/components/ui/primitives";
import { PriceGateSettings, CampaignSettings } from "@/components/admin/settings-form";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { BRAND } from "@/lib/constants";
import {
  CAMPAIGN_KEY, PAYMENT_TERMS_KEY, getCampaignItems, paymentTermsPublished,
} from "@/lib/campaign";

export const metadata = { title: "Ayarlar" };

export default async function SettingsPage() {
  const session = await requireSession();
  if (!can(session.role, "*")) redirect("/panel");

  const settings = await prisma.setting.findMany();
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  const [leadCount, gateCount, campaign, termsPublished] = await Promise.all([
    prisma.lead.count({ where: { deletedAt: null } }),
    prisma.lead.count({ where: { deletedAt: null, source: "PRICE_GATE" } }),
    getCampaignItems(),
    paymentTermsPublished(),
  ]);

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="crm-h1">Ayarlar
        </h1>
        <p className="crm-sub mt-1">Site ve CRM davranışını yönetin</p>
      </div>

      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Lock size={17} className="text-brand" /> Fiyat Kilidi (Lead Gate)
            </span>
          }
          subtitle="Ziyaretçilerin fiyatları görmek için kayıt olması"
        />
        <div className="p-5">
          <div className="rounded-xl bg-brand-50/60 border border-brand/20 p-4 mb-5">
            <p className="text-sm text-ink-soft leading-relaxed">
              Fiyat kilidi açıkken ziyaretçiler daire fiyatlarını göremez; &quot;Fiyatı
              gör&quot; bağlantısına tıkladıklarında ad ve telefon isteyen bir form açılır.
              Form gönderildiğinde CRM&apos;de otomatik olarak{" "}
              <strong className="text-ink">PRICE_GATE</strong> kaynaklı bir lead oluşur ve
              ziyaretçinin hangi projelere baktığı kaydedilmeye başlar.
            </p>
            <p className="text-sm font-semibold text-brand mt-3 num">
              Şu ana kadar {gateCount} lead bu yolla geldi ({leadCount} toplam lead).
            </p>
          </div>

          <PriceGateSettings
            enabled={map["crm.priceGate.enabled"] !== false}
            title={
              (map["crm.priceGate.title"] as string) ??
              "Fiyat listesini görmek için kayıt olun"
            }
          />
        </div>
      </Card>

      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Megaphone size={17} className="text-brand" /> Kampanya Metinleri
            </span>
          }
          subtitle="Ana sayfa ve “Neden Kıbrıs” sayfasındaki kampanya maddeleri"
        />
        <div className="p-5 pt-0">
          <CampaignSettings
            campaignKey={CAMPAIGN_KEY}
            termsKey={PAYMENT_TERMS_KEY}
            items={campaign}
            termsPublished={termsPublished}
          />
        </div>
      </Card>

      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Phone size={17} className="text-brand" /> İletişim Bilgileri
            </span>
          }
          subtitle="Sitede ve panelde görünen kurumsal bilgiler"
        />
        <dl className="p-5 space-y-3.5 text-sm">
          <div className="flex gap-3">
            <dt className="text-muted w-28 shrink-0 flex items-center gap-1.5">
              <Phone size={13} /> Telefon
            </dt>
            <dd className="font-medium text-ink num">
              {BRAND.phone} · {BRAND.phone2}
            </dd>
          </div>
          <div className="flex gap-3">
            <dt className="text-muted w-28 shrink-0 flex items-center gap-1.5">
              <Mail size={13} /> E-posta
            </dt>
            <dd className="font-medium text-ink">{BRAND.email}</dd>
          </div>
          <div className="flex gap-3">
            <dt className="text-muted w-28 shrink-0 flex items-center gap-1.5">
              <MapPin size={13} /> Adres
            </dt>
            <dd className="font-medium text-ink leading-relaxed">{BRAND.address}</dd>
          </div>
          <p className="text-xs text-muted pt-2 border-t border-border">
            Bu bilgiler <code className="bg-surface-2 px-1.5 py-0.5 rounded">src/lib/constants.ts</code>{" "}
            dosyasındaki <strong>BRAND</strong> sabitinde tutulur.
          </p>
        </dl>
      </Card>

      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Shield size={17} className="text-brand" /> Roller ve Yetkiler
            </span>
          }
        />
        <ul className="p-5 space-y-3 text-sm">
          {[
            { role: "Süper Yönetici", desc: "Direktör. Tüm modüllere erişir; emlakçı müşterilerinin adını ve telefonunu gören, çakışan kayıtları ve silme isteklerini onaylayan, şifre sıfırlayan tek roldür." },
            { role: "Satış Müdürü", desc: "Lead atar, envanter ve fiyatları düzenler, raporları görür. Emlakçı müşterilerini “Lead 013” olarak görür." },
            { role: "Satış Danışmanı", desc: "Kendisine atanan, kendi eklediği ve sorumlusu olduğu acentelerin lead'lerini görür; emlakçı müşterileri maskelidir. Acente açabilir, lead silmek için direktöre istek gönderir." },
            { role: "Pazarlama", desc: "Lead'leri ve proje içeriğini yönetir, raporlara erişir." },
            { role: "Görüntüleyici", desc: "Sadece genel bakış ekranını görür." },
            { role: "Emlakçı", desc: "Yalnızca emlakçı paneline girer; kendi müşterilerini ve sunum linklerini görür." },
            { role: "Emlakçı Ana Hesap", desc: "Acente sahibi. Kendi danışmanlarını açar, ekibinin tüm müşterilerini ve kimin kaç sunum yaptığını görür." },
          ].map((r) => (
            <li key={r.role} className="flex gap-3">
              <Badge className="shrink-0 w-32 justify-center">{r.role}</Badge>
              <span className="text-ink-soft">{r.desc}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
