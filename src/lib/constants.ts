// Hardworker Construction — merkezi sabitler

export const BRAND = {
  name: "Hardworker",
  fullName: "Hardworker Construction Ltd.",
  slogan: "Her Proje Yeni Bir Hayat",
  sloganEn: "Every Project, A New Life",
  phone: "+90 548 840 80 80",
  // DİKKAT — teyit bekliyor: eski sitede 0546 999 80 80, vercel sitesinde
  // 0546 996 80 80 yazıyor. Brief: doğrusu teyit edilmeden yayına alınmayacak.
  // Teyit gelince phone2 / phone2Raw / whatsapp birlikte güncellenmeli.
  phone2: "+90 546 996 80 80",
  phoneRaw: "905488408080",
  phone2Raw: "905469968080",
  whatsapp: "905469968080",
  email: "info@hardworkercyprus.com",
  address: "İsmet İnönü Bulvarı, Salamis Yolu No:55, Access Butik Yanı, Gazimağusa / KKTC",
  city: "Gazimağusa",
  region: "Kuzey Kıbrıs",
  // Google işletme kaydından alınan gerçek koordinat
  lat: 35.1370372,
  lng: 33.9201776,
  mapsUrl: "https://www.google.com/maps/place/Hardworker+Construction+%26+Estate/@35.1370372,33.9201776,17z",
  mapsEmbedUrl:
    "https://maps.google.com/maps?cid=2068968978773505361&hl=tr&z=16&output=embed",
  tour360Url: "https://hardworkercyprus.com/360/main/",
  tour360LuxeraUrl: "https://hardworkercyprus.com/360/luxera",
  social: {
    facebook: "https://fb.com/hardworker.construction",
    instagram: "https://www.instagram.com/hardworker.construction",
    youtube: "https://www.youtube.com/@hardworkerconstruction",
  },
} as const;

// ---------------------------------------------------------------- 360 turlar
//
// Brief: ziyaretçi iki turu karıştırıyor. Genel drone turunun adı artık
// "360 Proje Turu"; Luxera'nın daire içine kadar inen turu ayrı başlıkta.
// ARKASINDA GERÇEK TUR OLMAYAN PROJEDE 360 BUTONU GÖSTERİLMEZ — bu yüzden
// aşağıdaki haritada yalnızca turu doğrulanmış projeler bulunur.

export const TOUR_GENERAL = {
  url: BRAND.tour360Url,
  label: "360 Proje Turu",
  note: "Tüm projeler ve bölgeler (Yeni Boğaziçi, Long Beach) drone turu.",
} as const;

export const PROJECT_TOURS: Record<string, { url: string; label: string }> = {
  "luxera-salamis": {
    url: BRAND.tour360LuxeraUrl,
    label: "Luxera Salamis Detaylı 360° Tur",
  },
};

/**
 * Projenin gerçek turu varsa döner.
 * Veritabanındaki tourUrl öncelikli; ancak tur sağlayıcısının demo/araç
 * adresleri (ör. renderstuff.com panorama viewer) gerçek tur sayılmaz.
 */
const SAHTE_TUR = /renderstuff\.com|example\.com|localhost/i;

export function projectTour(slug: string, tourUrl?: string | null) {
  const db = tourUrl?.trim();
  if (db && !SAHTE_TUR.test(db)) return { url: db, label: PROJECT_TOURS[slug]?.label ?? "360° Sanal Tur" };
  return PROJECT_TOURS[slug] ?? null;
}

export const NAV_LINKS = [
  { href: "/", label: "Ana Sayfa" },
  { href: "/projeler", label: "Projeler" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/neden-kibris", label: "Neden Kıbrıs?" },
  { href: "/iletisim", label: "İletişim" },
] as const;

// ---------------------------------------------------------------- Roller

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  SALES_MANAGER: "SALES_MANAGER",
  AGENT: "AGENT",
  MARKETING: "MARKETING",
  VIEWER: "VIEWER",
  BROKER: "BROKER",
  BROKER_OWNER: "BROKER_OWNER",
} as const;

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Süper Yönetici",
  SALES_MANAGER: "Satış Müdürü",
  AGENT: "Satış Danışmanı",
  MARKETING: "Pazarlama",
  VIEWER: "Görüntüleyici",
  BROKER: "Emlakçı (Dış Partner)",
  BROKER_OWNER: "Emlakçı Ana Hesap",
};

// ---------------------------------------------------------------- Proje

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  UPCOMING: "Yakında",
  ONGOING: "Devam Ediyor",
  COMPLETED: "Teslim Edildi",
};

export const PROJECT_STATUS_TONE: Record<string, string> = {
  UPCOMING: "bg-violet-50 text-violet-700 ring-violet-200",
  ONGOING: "bg-amber-50 text-amber-700 ring-amber-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export const IMAGE_CATEGORIES: { key: string; label: string }[] = [
  { key: "exterior", label: "Dış Mekan" },
  { key: "render", label: "3D Görseller" },
  { key: "interior", label: "İç Mekan" },
  { key: "activity", label: "Sosyal Alanlar" },
  { key: "floorplan", label: "Kat Planları" },
  { key: "siteplan", label: "Vaziyet Planı" },
  { key: "360", label: "360° Fotoğraflar" },
  { key: "progress", label: "İnşaat Durumu" },
  { key: "location", label: "Konum" },
];

export const IMAGE_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  IMAGE_CATEGORIES.map((c) => [c.key, c.label])
);

// ---------------------------------------------------------------- Daire

export const UNIT_STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Satışta",
  RESERVED: "Rezerve",
  SOLD: "SOLD OUT",
  BLOCKED: "Bloke",
};

export const UNIT_STATUS_TONE: Record<string, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  RESERVED: "bg-amber-50 text-amber-700 ring-amber-200",
  SOLD: "bg-rose-50 text-rose-700 ring-rose-200",
  BLOCKED: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const UNIT_STATUS_DOT: Record<string, string> = {
  AVAILABLE: "bg-emerald-500",
  RESERVED: "bg-amber-500",
  SOLD: "bg-rose-500",
  BLOCKED: "bg-slate-400",
};

// ---------------------------------------------------------------- Lead

export const LEAD_STATUSES = [
  { key: "NEW", label: "Yeni", color: "#3B82F6" },
  { key: "CONTACTED", label: "İletişime Geçildi", color: "#8B5CF6" },
  { key: "QUALIFIED", label: "Nitelikli", color: "#06B6D4" },
  { key: "VIEWING", label: "Gezi Planlandı", color: "#F59E0B" },
  { key: "NEGOTIATION", label: "Görüşme / Teklif", color: "#F97316" },
  { key: "RESERVED", label: "Rezervasyon", color: "#14B8A6" },
  { key: "WON", label: "Satış Kapandı", color: "#22C55E" },
  { key: "LOST", label: "Kaybedildi", color: "#EF4444" },
  { key: "PASSIVE", label: "Pasif / Olumsuz", color: "#64748B" },
] as const;

/**
 * Kapanmış aşamalar — aktif süreç sayımlarına girmez.
 * Kaybedildi = başka yerden aldı ya da vazgeçti.
 * Pasif / Olumsuz = cevap vermedi ya da fiyatı yüksek buldu.
 * İkisi de yeni proje kampanyaları için listede kalır.
 */
export const CLOSED_STATUSES = ["WON", "LOST", "PASSIVE"] as const;

/** Bu aşamalara geçerken neden yazılır; Pasif / Olumsuz için zorunludur. */
export const STATUS_REASON_REQUIRED = ["PASSIVE"] as const;
export const STATUS_REASON_ASKED = ["PASSIVE", "LOST"] as const;

export const LEAD_STATUS_LABELS: Record<string, string> = Object.fromEntries(
  LEAD_STATUSES.map((s) => [s.key, s.label])
);
export const LEAD_STATUS_COLORS: Record<string, string> = Object.fromEntries(
  LEAD_STATUSES.map((s) => [s.key, s.color])
);

export const KANBAN_COLUMNS = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "VIEWING",
  "NEGOTIATION",
  "RESERVED",
  "WON",
] as const;

export const LEAD_SOURCES = [
  { key: "PRICE_GATE", label: "Fiyat Kaydı (Web)" },
  { key: "CONTACT_FORM", label: "İletişim Formu" },
  { key: "WHATSAPP", label: "WhatsApp" },
  { key: "PHONE", label: "Telefon" },
  { key: "INSTAGRAM", label: "Instagram" },
  { key: "FACEBOOK", label: "Facebook" },
  { key: "REFERRAL", label: "Referans" },
  { key: "WALK_IN", label: "Ofis Ziyareti" },
  { key: "MANUAL", label: "Manuel" },
] as const;

export const LEAD_SOURCE_LABELS: Record<string, string> = Object.fromEntries(
  LEAD_SOURCES.map((s) => [s.key, s.label])
);

export const LEAD_TEMP_LABELS: Record<string, string> = {
  HOT: "Sıcak",
  WARM: "Ilık",
  COLD: "Soğuk",
};

export const LEAD_TEMP_TONE: Record<string, string> = {
  HOT: "bg-rose-50 text-rose-700 ring-rose-200",
  WARM: "bg-amber-50 text-amber-700 ring-amber-200",
  COLD: "bg-sky-50 text-sky-700 ring-sky-200",
};

export const ACTIVITY_TYPES = [
  { key: "CALL", label: "Telefon Görüşmesi" },
  { key: "WHATSAPP", label: "WhatsApp" },
  { key: "EMAIL", label: "E-posta" },
  { key: "MEETING", label: "Toplantı" },
  { key: "VIEWING", label: "Proje Gezisi" },
  { key: "NOTE", label: "Not" },
] as const;

export const ACTIVITY_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  ACTIVITY_TYPES.map((a) => [a.key, a.label])
);

export const APPOINTMENT_TYPE_LABELS: Record<string, string> = {
  VIEWING: "Proje Gezisi",
  MEETING: "Ofis Görüşmesi",
  CALL: "Telefon",
  VIDEO_CALL: "Görüntülü Görüşme",
};

export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Planlandı",
  CONFIRMED: "Onaylandı",
  COMPLETED: "Gerçekleşti",
  NO_SHOW: "Gelmedi",
  CANCELLED: "İptal",
};

export const DEAL_STATUS_LABELS: Record<string, string> = {
  RESERVATION: "Rezervasyon",
  CONTRACT: "Sözleşme",
  COMPLETED: "Tamamlandı",
  CANCELLED: "İptal",
};

export const DEAL_STATUS_TONE: Record<string, string> = {
  RESERVATION: "bg-amber-50 text-amber-700 ring-amber-200",
  CONTRACT: "bg-sky-50 text-sky-700 ring-sky-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const PURPOSE_LABELS: Record<string, string> = {
  YATIRIM: "Yatırım",
  OTURUM: "Oturum",
  KIRALAMA: "Kiralama Geliri",
};

export const UNIT_TYPES = ["Studio", "1+1", "2+1", "2+1 Loft", "3+1"] as const;
