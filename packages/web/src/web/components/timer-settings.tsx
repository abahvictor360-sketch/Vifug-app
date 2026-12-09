import { DEFAULT_TIMER, type ServiceTimer } from "../lib/timer";
import type { AppSettings } from "../hooks/use-settings";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { clockText, newItem, scheduleOf, scheduleTimes, totalSec } from "../lib/timer-schedule";
import { formatTimer } from "../lib/timer";

const card = "rounded-xl border border-[var(--v-border)] bg-[var(--v-surface-2)] p-4";
const label = "mb-1.5 block text-[11px] uppercase tracking-wide text-[var(--v-text-faint)]";

/**
 * Settings > Timer: everything about how the service timer looks and where it
 * shows. Starting it, its length and its position stay in the operator's
 * sidebar, since those are used mid-service; this is the set-and-forget part.
 */
export function TimerSettings({
  settings,
  patchSettings,
}: {
  settings: AppSettings | undefined;
  patchSettings: (p: Partial<AppSettings>) => void;
}) {
  const t: ServiceTimer = { ...DEFAULT_TIMER, ...(settings?.timer ?? {}) };
  const set = (patch: Partial<ServiceTimer>) => patchSettings({ timer: { ...t, ...patch } });
  const sched = scheduleOf(t);
  const setSched = (patch: Partial<typeof sched>) => set({ schedule: { ...sched, ...patch } });
  const setItem = (i: number, patch: Partial<(typeof sched.items)[number]>) =>
    setSched({ items: sched.items.map((it, n) => (n === i ? { ...it, ...patch } : it)) });
  const move = (i: number, d: number) => {
    const items = [...sched.items];
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    // Keep following the same item if it is the one being run.
    const index = sched.index === i ? j : sched.index === j ? i : sched.index;
    setSched({ items, index });
  };
  const times = scheduleTimes(sched.items, Date.now());
  const small = "rounded-md border border-[var(--v-border)] bg-[var(--v-surface-3)] px-2 py-1.5 text-sm outline-none focus:border-[var(--v-accent)]";

  return (
    <div className="space-y-4">
      <section className={card}>
        <span className={label}>Schedule</span>
        <p className="mb-3 text-[12px] text-[var(--v-text-faint)]">
          Write the whole service as a list - each item has a name and a length - and the timer runs
          them one after another. Press <b>Start schedule</b> in the Timer panel on the main screen.
          Give an item a start time to hold it until then: if the one before finishes early the timer
          counts down to that time, and if it runs late the item starts straight away.
        </p>
        {sched.items.length === 0 && (
          <p className="mb-3 rounded-md border border-dashed border-[var(--v-border)] p-3 text-center text-[12px] text-[var(--v-text-faint)]">
            No items yet.
          </p>
        )}
        <ol className="space-y-2">
          {sched.items.map((it, i) => {
            const mins = Math.floor(it.durationSec / 60);
            const secs = it.durationSec % 60;
            const running = sched.active && sched.index === i;
            return (
              <li
                key={it.id}
                className={`rounded-lg border p-2 ${running ? "border-[var(--v-accent)] bg-[var(--v-accent-soft)]" : "border-[var(--v-border)]"}`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center text-[12px] text-[var(--v-text-faint)]">{i + 1}</span>
                  <input
                    aria-label={`Item ${i + 1} name`}
                    value={it.title}
                    onChange={(e) => setItem(i, { title: e.target.value })}
                    placeholder="Name, e.g. Worship"
                    className={`${small} min-w-0 flex-1`}
                  />
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-[var(--v-text-faint)] hover:text-[var(--v-text)] disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="Move down" disabled={i === sched.items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-[var(--v-text-faint)] hover:text-[var(--v-text)] disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => setSched({ items: sched.items.filter((_, n) => n !== i), index: Math.min(sched.index, Math.max(0, sched.items.length - 2)) })}
                    className="rounded p-1 text-[var(--v-text-faint)] hover:text-red-400"
                  ><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-7 text-[12px] text-[var(--v-text-dim)]">
                  <label className="flex items-center gap-1">
                    <input type="number" min={0} max={599} aria-label={`Item ${i + 1} minutes`} value={mins}
                      onChange={(e) => setItem(i, { durationSec: Math.max(0, Number(e.target.value) || 0) * 60 + secs })}
                      className={`${small} w-16 text-center tabular-nums`} /> min
                  </label>
                  <label className="flex items-center gap-1">
                    <input type="number" min={0} max={59} aria-label={`Item ${i + 1} seconds`} value={secs}
                      onChange={(e) => setItem(i, { durationSec: mins * 60 + Math.min(59, Math.max(0, Number(e.target.value) || 0)) })}
                      className={`${small} w-16 text-center tabular-nums`} /> sec
                  </label>
                  <label className="flex items-center gap-1">
                    Start at
                    <input type="time" aria-label={`Item ${i + 1} start time`} value={it.startAt ?? ""}
                      onChange={(e) => setItem(i, { startAt: e.target.value || undefined })}
                      className={`${small} w-28`} />
                  </label>
                  {!sched.active && times[i] && (
                    <span className="text-[11px] text-[var(--v-text-faint)]">if started now: {clockText(times[i].start)}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSched({ items: [...sched.items, newItem(`Item ${sched.items.length + 1}`)] })}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--v-border)] bg-[var(--v-surface-3)] px-3 py-1.5 text-[13px] text-[var(--v-text-dim)] hover:text-[var(--v-text)]"
          ><Plus className="h-4 w-4" /> Add item</button>
          {sched.items.length > 0 && (
            <span className="text-[12px] text-[var(--v-text-faint)]">
              Total {formatTimer(totalSec(sched.items) * 1000)}
            </span>
          )}
          {sched.items.length > 0 && (
            <button
              type="button"
              onClick={() => setSched({ items: [], index: 0, active: false, waiting: false })}
              className="ml-auto text-[12px] text-[var(--v-text-faint)] hover:text-red-400"
            >Clear all</button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--v-text-dim)]">
          <span>Start the schedule by itself at</span>
          <span className="flex items-center gap-2">
            <input
              type="time"
              aria-label="Start the schedule at"
              value={sched.autoStartAt ?? ""}
              onChange={(e) => setSched({ autoStartAt: e.target.value || undefined, lastAutoDay: undefined })}
              className={`${small} w-28`}
            />
            {sched.autoStartAt && (
              <button type="button" onClick={() => setSched({ autoStartAt: undefined })} className="text-[12px] text-[var(--v-text-faint)] hover:text-[var(--v-text)]">Clear</button>
            )}
          </span>
        </div>
        <p className="mt-1 text-[12px] text-[var(--v-text-faint)]">
          Runs once a day at that time, with no button to press - for a service that starts at the same time every week.
          Vifug must be open on the operator screen then.
        </p>
        <label className="mt-3 flex items-center justify-between text-sm text-[var(--v-text-dim)]">
          Move on to the next item by itself
          <input type="checkbox" checked={sched.auto} onChange={(e) => setSched({ auto: e.target.checked })} className="accent-[var(--v-accent)]" />
        </label>
        <p className="mt-1 text-[12px] text-[var(--v-text-faint)]">
          With this off, the timer runs over zero until you press Next in the Timer panel.
          The schedule advances while the Vifug operator screen is open.
        </p>
      </section>

    </div>
  );
}
