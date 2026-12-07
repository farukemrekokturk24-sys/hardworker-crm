import { CheckSquare } from "lucide-react";
import { TasksManager } from "@/components/admin/tasks-manager";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { BROKER_ROLES } from "@/lib/permissions";
import { GIZLILIK_ALANLARI, leadKapsami, maskeliAd } from "@/lib/lead-gizlilik";

export const metadata = { title: "Görevler" };

export default async function TasksPage() {
  const user = await requireSession();

  const [tasks, users, leads] = await Promise.all([
    prisma.task.findMany({
      include: {
        lead: { select: { id: true, name: true, ...GIZLILIK_ALANLARI } },
        assignedTo: { select: { id: true, name: true } },
      },
      orderBy: [{ done: "asc" }, { dueDate: "asc" }],
    }),
    prisma.user.findMany({
      where: { active: true, role: { notIn: [...BROKER_ROLES] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.lead.findMany({
      where: { deletedAt: null, status: { notIn: ["WON", "LOST", "PASSIVE"] }, ...leadKapsami(user) },
      select: { id: true, name: true, ...GIZLILIK_ALANLARI },
      orderBy: { lastActivityAt: "desc" },
      take: 60,
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="crm-h1">Görevler
        </h1>
        <p className="crm-sub mt-1">
          {tasks.filter((t) => !t.done).length} açık ·{" "}
          {tasks.filter((t) => !t.done && t.dueDate && t.dueDate < new Date()).length} gecikmiş
        </p>
      </div>

      <TasksManager
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          detail: t.detail,
          dueDate: t.dueDate?.toISOString() ?? null,
          priority: t.priority,
          done: t.done,
          leadId: t.lead?.id ?? null,
          leadName: t.lead ? maskeliAd(t.lead, user) : null,
          assignedToId: t.assignedToId,
          assignedToName: t.assignedTo?.name ?? null,
        }))}
        users={users}
        leads={leads.map((l) => ({ id: l.id, name: maskeliAd(l, user) }))}
        currentUserId={user.uid}
      />
    </div>
  );
}
