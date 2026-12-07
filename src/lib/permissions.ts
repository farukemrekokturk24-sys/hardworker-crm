// Rol → yetki matrisi (client & server ortak kullanım)

export const PERMISSIONS: Record<string, string[]> = {
  // Direktör: her şeyi görür; emlakçı müşterilerinin adı/telefonu yalnızca ona açıktır.
  SUPER_ADMIN: ["*"],
  // Lead silme yalnızca direktördedir; diğer roller silme isteği gönderir.
  SALES_MANAGER: [
    "dashboard", "leads", "leads.assign",
    "appointments", "deals", "units", "units.edit",
    "projects", "reports", "tasks", "media", "view",
    "brokers", "brokers.create",
  ],
  // Satış danışmanı kendi acentelerini açabilir ve onları yönetebilir;
  // şirket içi kullanıcı yönetimine (rol/şifre) erişemez.
  AGENT: [
    "dashboard", "leads", "appointments", "deals", "units", "tasks", "view",
    "brokers", "brokers.create",
  ],
  MARKETING: ["dashboard", "leads", "projects", "media", "reports", "settings.content", "view"],
  VIEWER: ["dashboard", "view"],
  // Dış emlakçı: yalnızca kendi müşterileri ve sunum linkleri.
  // Şirket içi CRM'e (envanter, raporlar, kullanıcılar) erişemez.
  BROKER: ["broker", "view"],
  // Acente ana hesabı: emlakçı yetkilerine ek olarak kendi ekibini açar
  // ve ekibinin müşterilerini görür.
  BROKER_OWNER: ["broker", "broker.team", "view"],
};

export function can(role: string | undefined, area: string): boolean {
  if (!role) return false;
  const perms = PERMISSIONS[role] ?? [];
  return perms.includes("*") || perms.includes(area);
}

/** Yetkisi yoksa hata fırlatır — server action koruması */
export function assertCan(role: string | undefined, area: string): void {
  if (!can(role, area)) throw new Error("FORBIDDEN");
}

/** Emlakçı rolleri — şirket içi panele girmezler. */
export const BROKER_ROLES = ["BROKER", "BROKER_OWNER"] as const;

/** Dış emlakçı mı (tekil, alt kullanıcı ya da ana hesap) — şirket içi panele girmemeli. */
export function isBroker(role: string | undefined): boolean {
  return role === "BROKER" || role === "BROKER_OWNER";
}

/**
 * Direktör (Murat Bey) — emlakçı müşterilerinin adını ve telefonunu açık
 * gören, çakışan kayıtları ve silme isteklerini onaylayan tek rol.
 */
export function isDirector(role: string | undefined): boolean {
  return role === "SUPER_ADMIN";
}
