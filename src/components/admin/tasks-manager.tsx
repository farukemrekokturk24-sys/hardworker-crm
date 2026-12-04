"use client";

import { useActionState, useMemo, useState, useTransition, useEffect } from "react";
import Link from "next/link";
import { Plus, Loader2, Trash2, CheckSquare, Check, MoreHorizontal, X } from "lucide-react";
import { Card, CardHeader, EmptyState, Field, inputClass, textareaClass, selectClass } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/crm";
import { Button } from "@/components/ui/button";
import { createTask, toggleTask, deleteTask, type ActionState } from "@/app/panel/(crm)/actions";
import { formatDate, cn } from "@/lib/utils";

type Task = {
  id: string;
  title: string;
  detail: string | null;
  dueDate: string | null;
  priority: string;
  done: boolean;
  leadId: string | null;
  leadName: string | null;
  assignedToId: string | null;
  assignedToName: string | null;
};

const PRIORITY_LABEL: Record<string, string> = {
  HIGH: "Yüksek",
  NORMAL: "Normal",
  LOW: "Düşük",
};

export function TasksManager({
  tasks,
  users,
  leads,
  currentUserId,
}: {
  tasks: Task[];
  users: { id: string; name: string }[];
  leads: { id: string; name: string }[];
  currentUserId: string;
}) {
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [showDone, setShowDone] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        if (scope === "mine" && t.assignedToId !== currentUserId) return false;
        if (!showDone && t.done) return false;
        return true;
      }),
    [tasks, scope, showDone, currentUserId]
  );

  // Gecikmiş · Yaklaşan · Tamamlanan olarak gruplanır; her grup kendi
  // boş durumunu gösterir, görev kartları ekranı boydan boya kaplamaz.
  const simdi = new Date();
  const gecikmis = filtered.filter(
    (t) => !t.done && t.dueDate && new Date(t.dueDate) < simdi
  );
  const yaklasan = filtered.filter(
    (t) => !t.done && !(t.dueDate && new Date(t.dueDate) < simdi)
  );
  const tamamlanan = filtered.filter((t) => t.done);

  const grup = (
    baslik: string,
    liste: Task[],
    bosMetin: string,
    ton?: "danger"
  ) =>
    liste.length === 0 && baslik === "Tamamlanan" ? null : (
      <section key={baslik} className="space-y-2">
        <div className="flex items-center gap-2">
          <h2 className="crm-h2">{baslik}</h2>
          <span className="text-[0.75rem] tabular-nums text-muted">{liste.length}</span>
        </div>
        {liste.length === 0 ? (
          <p className="rounded-[var(--r-xl)] border border-dashed border-border px-4 py-3 text-[0.8125rem] text-muted">
            {bosMetin}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {liste.map((t) => (
              <TaskItem key={t.id} task={t} vurgu={ton === "danger"} />
            ))}
          </ul>
        )}
      </section>
    );

  return (
    <div className="space-y-5">
      {/* Tek araç çubuğu */}
      <div className="flex flex-wrap items-center gap-2 rounded-[var(--r-card)] border border-border bg-surface p-2">
        <Segmented
          value={scope}
          onChange={(v) => setScope(v as "mine" | "all")}
          options={[
            { value: "mine", label: "Bana atananlar" },
            { value: "all", label: "Tümü" },
          ]}
        />

        <label className="inline-flex cursor-pointer select-none items-center gap-2 px-1 text-[0.8125rem] text-ink-soft">
          <input
            type="checkbox"
            checked={showDone}
            onChange={(e) => setShowDone(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-border-strong accent-[var(--ink)]"
          />
          Tamamlananlar
        </label>

        <Button size="sm" className="ml-auto" onClick={() => setShowForm((v) => !v)}>
          {showForm ? <X size={14} /> : <Plus size={14} />}
          {showForm ? "Kapat" : "Yeni görev"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader title="Yeni görev" />
          <div className="p-5">
            <NewTaskForm
              users={users}
              leads={leads}
              currentUserId={currentUserId}
              onDone={() => setShowForm(false)}
            />
          </div>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CheckSquare size={20} />}
            title="Görev yok"
            description={
              scope === "mine"
                ? "Size atanmış açık görev bulunmuyor."
                : "Henüz görev oluşturulmamış."
            }
          />
        </Card>
      ) : (
        <div className="max-w-3xl space-y-6">
          {grup("Gecikmiş", gecikmis, "Gecikmiş görev yok.", "danger")}
          {grup("Yaklaşan", yaklasan, "Bekleyen görev yok.")}
          {showDone && grup("Tamamlanan", tamamlanan, "Tamamlanmış görev yok.")}
        </div>
      )}
    </div>
  );
}

function TaskItem({ task, vurgu }: { task: Task; vurgu?: boolean }) {
  const [pending, start] = useTransition();
  const [menu, setMenu] = useState(false);
  const overdue = !task.done && task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <li
      className={cn(
        "group flex items-start gap-3 rounded-[var(--r-xl)] border px-3.5 py-3 transition-colors",
        vurgu && overdue ? "border-[var(--danger-line)] bg-[var(--danger-bg)]/50" : "border-border bg-surface",
        task.done && "opacity-55"
      )}
    >
      <button
        disabled={pending}
        onClick={() => start(() => { toggleTask(task.id); })}
        aria-label={task.done ? "Geri al" : "Tamamlandı işaretle"}
        className={cn(
          "mt-[0.0625rem] grid h-[1.125rem] w-[1.125rem] shrink-0 place-items-center rounded-[0.3125rem] border transition-colors",
          task.done
            ? "border-[var(--ok)] bg-[var(--ok)] text-white"
            : "border-border-strong text-transparent hover:border-ink"
        )}
      >
        {pending ? (
          <Loader2 size={11} className="animate-spin text-muted" />
        ) : (
          <Check size={11} strokeWidth={3} />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("text-[0.875rem] leading-snug text-ink", task.done && "text-muted line-through")}>
          {task.title}
        </p>
        {task.detail && (
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{task.detail}</p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.75rem] text-muted">
          {task.priority !== "NORMAL" && (
            <span className="inline-flex items-center gap-1">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  task.priority === "HIGH" ? "bg-[var(--danger)]" : "bg-border-strong"
                )}
              />
              {PRIORITY_LABEL[task.priority]}
            </span>
          )}
          {task.dueDate && (
            <span
              className={cn(
                "tabular-nums",
                overdue ? "font-medium text-[var(--danger)]" : undefined
              )}
            >
              {formatDate(task.dueDate)}
            </span>
          )}
          {task.leadName && (
            <Link
              href={`/panel/leadler/${task.leadId}`}
              className="text-ink-soft transition-colors hover:text-ink hover:underline"
            >
              {task.leadName}
            </Link>
          )}
          {task.assignedToName && <span>{task.assignedToName}</span>}
        </div>
      </div>

      {/* Yıkıcı eylem bağlam menüsünde; yanlışlıkla tıklanmaz */}
      <div className="relative shrink-0">
        <button
          onClick={() => setMenu((v) => !v)}
          aria-label="Görev işlemleri"
          aria-expanded={menu}
          className="grid h-7 w-7 place-items-center rounded-md text-muted opacity-0 transition-opacity hover:bg-surface-2 hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
        >
          <MoreHorizontal size={15} />
        </button>
        {menu && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
            <div className="anim-scale absolute right-0 top-8 z-20 w-40 origin-top-right rounded-lg border border-border bg-surface p-1 shadow-[0_12px_32px_-16px_rgb(20_20_20/0.3)]">
              <button
                disabled={pending}
                onClick={() => {
                  setMenu(false);
                  if (!confirm("Bu görev silinsin mi? Bu işlem geri alınamaz.")) return;
                  start(() => { deleteTask(task.id); });
                }}
                className="flex h-8 w-full items-center gap-2 rounded px-2 text-[0.8125rem] text-[var(--danger)] transition-colors hover:bg-[var(--danger-bg)]"
              >
                <Trash2 size={13} /> Görevi sil
              </button>
            </div>
          </>
        )}
      </div>
    </li>
  );
}

function NewTaskForm({
  users,
  leads,
  currentUserId,
  onDone,
}: {
  users: { id: string; name: string }[];
  leads: { id: string; name: string }[];
  currentUserId: string;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createTask, {});

  useEffect(() => {
    if (!state.ok) return;
    const t = setTimeout(onDone, 200);
    return () => clearTimeout(t);
  }, [state.ok, onDone]);

  return (
    <form action={action} className="space-y-4">
      <Field label="Görev" required>
        <input
          name="title"
          required
          placeholder="Ör. Ali Kara'yı ara ve ödeme planını anlat"
          className={inputClass}
        />
      </Field>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Field label="Son tarih">
          <input name="dueDate" type="date" className={inputClass} />
        </Field>
        <Field label="Öncelik">
          <select name="priority" defaultValue="NORMAL" className={selectClass}>
            <option value="HIGH">Yüksek</option>
            <option value="NORMAL">Normal</option>
            <option value="LOW">Düşük</option>
          </select>
        </Field>
        <Field label="Sorumlu">
          <select name="assignedToId" defaultValue={currentUserId} className={selectClass}>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </Field>
        <Field label="İlgili lead">
          <select name="leadId" defaultValue="" className={selectClass}>
            <option value="">Yok</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Detay">
        <textarea name="detail" rows={2} className={textareaClass} />
      </Field>

      {state.error && <p className="text-sm font-medium text-[var(--danger)]">{state.error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>Vazgeç</Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          Görev Oluştur
        </Button>
      </div>
    </form>
  );
}
