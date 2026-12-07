import "server-only";
import { prisma } from "./prisma";

/**
 * Kampanya metinleri.
 *
 * Brief: indirim, kira garantisi ve vade gibi metinler panelden
 * değiştirilebilir olacak; müşteriden teyit gelene kadar sitede YALNIZCA
 * "%35 peşinat" yayınlanacak. Bu yüzden varsayılan liste tek maddedir;
 * kalanlar panelde girilince görünür. Eski ödeme planı görseli (odeme_plani.png)
 * bilinçli olarak hiçbir yerde kullanılmaz.
 */

export type CampaignItem = { title: string; text: string };

export const CAMPAIGN_KEY = "site.campaign";

const VARSAYILAN: CampaignItem[] = [
  {
    title: "%35 peşinat",
    text: "Kalan tutar proje ve daireye göre belirlenen vadeyle ödenir. Güncel koşulları satış ekibimizden alabilirsiniz.",
  },
  {
    title: "300 güneşli gün",
    text: "Yıl boyu turizm ve öğrenci kaynaklı güçlü kira talebi.",
  },
];

function gecerli(v: unknown): CampaignItem[] | null {
  if (!Array.isArray(v)) return null;
  const temiz = v.filter(
    (x): x is CampaignItem =>
      !!x &&
      typeof x === "object" &&
      typeof (x as CampaignItem).title === "string" &&
      typeof (x as CampaignItem).text === "string"
  );
  return temiz.length ? temiz : null;
}

export async function getCampaignItems(): Promise<CampaignItem[]> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: CAMPAIGN_KEY } });
    return gecerli(row?.value) ?? VARSAYILAN;
  } catch {
    return VARSAYILAN;
  }
}

export { VARSAYILAN as CAMPAIGN_DEFAULT };

/**
 * Kademeli indirim, kira garantisi ve vade koşullarının yayınlanıp
 * yayınlanmayacağı. Brief: müşteriden teyit gelene kadar sitede yalnızca
 * "%35 peşinat" görünecek. Teyit gelince panelden açılır.
 */
export const PAYMENT_TERMS_KEY = "site.publishPaymentTerms";

export async function paymentTermsPublished(): Promise<boolean> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: PAYMENT_TERMS_KEY } });
    return row?.value === true;
  } catch {
    return false;
  }
}
