import Link from "next/link";
import { MessageSquare, Phone, Mail, Check, Lock } from "lucide-react";
import { Card, Badge, EmptyState } from "@/components/ui/primitives";
import { MarkHandledButton } from "@/components/admin/message-controls";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { formatDateTime, prettyPhone } from "@/lib/utils";
import { GIZLILIK_ALANLARI, leadEtiketi, musteriAcik } from "@/lib/lead-gizlilik";

export const metadata = { title: "İletişim Mesajları" };

export default async function MessagesPage() {
  const user = await requireSession();

  const ham = await prisma.contactMessage.findMany({
    orderBy: [{ handled: "asc" }, { createdAt: "desc" }],
  });

  // Mesaj bir emlakçı müşterisinin lead'ine bağlıysa (müşteri emlakçının
  // linkinden gelip formu doldurduysa) kimliği yalnızca direktöre açıktır.
  const leadIds = [...new Set(ham.map((m) => m.leadId).filter((x): x is string => !!x))];
  const leads = leadIds.length
    ? await prisma.lead.findMany({
        where: { id: { in: leadIds } },
        select: { id: true, ...GIZLILIK_ALANLARI },
      })
    : [];
  const leadMap = new Map(leads.map((l) => [l.id, l]));
  const messages = ham.map((m) => {
    const lead = m.leadId ? leadMap.get(m.leadId) : undefined;
    if (!lead || musteriAcik(lead, user)) return { ...m, gizli: false };
    return {
      ...m,
      gizli: true,
      name: leadEtiketi(lead.no),
      phone: null,
      email: null,
      subject: null,
      message: "Emlakçı müşterisinin mesajı — içerik yalnızca direktöre açık.",
    };
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="crm-h1">İletişim Mesajları
        </h1>
        <p className="crm-sub mt-1">
          {messages.filter((m) => !m.handled).length} yanıtlanmamış · {messages.length} toplam
        </p>
      </div>

      {messages.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MessageSquare size={22} />}
            title="Mesaj yok"
            description="Siteden gelen iletişim formu mesajları burada listelenir."
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id}>
              <Card className={m.handled ? "opacity-70" : undefined}>
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink flex items-center gap-2">
                        {m.name}
                        {m.gizli && <Lock size={13} className="text-muted" aria-label="Gizli" />}
                        {m.handled && (
                          <Badge tone="bg-emerald-50 text-emerald-700 ring-emerald-200">
                            <Check size={10} /> Yanıtlandı
                          </Badge>
                        )}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-sm">
                        {m.phone && (
                          <a
                            href={`tel:${m.phone}`}
                            className="inline-flex items-center gap-1.5 text-muted hover:text-ink transition-colors num"
                          >
                            <Phone size={12} /> {prettyPhone(m.phone)}
                          </a>
                        )}
                        {m.email && (
                          <a
                            href={`mailto:${m.email}`}
                            className="inline-flex items-center gap-1.5 text-muted hover:text-ink transition-colors"
                          >
                            <Mail size={12} /> {m.email}
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted num">
                        {formatDateTime(m.createdAt)}
                      </span>
                      {!m.handled && <MarkHandledButton id={m.id} />}
                    </div>
                  </div>

                  {m.subject && (
                    <p className="font-medium text-ink-soft text-sm mt-3">{m.subject}</p>
                  )}
                  <p
                    className={
                      m.gizli
                        ? "text-sm text-muted italic mt-2"
                        : "text-sm text-ink-soft mt-2 leading-relaxed whitespace-pre-line"
                    }
                  >
                    {m.message}
                  </p>

                  {m.leadId && (
                    <Link
                      href={`/panel/leadler/${m.leadId}`}
                      className="inline-flex text-sm font-semibold text-brand hover:text-ink mt-3"
                    >
                      Lead kaydını aç →
                    </Link>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
