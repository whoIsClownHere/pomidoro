import { useRef } from "react";
import { dayKey } from "./model";
import { backup, readBackup, restore } from "./backup";
import { useState } from "react";
import {
  weekDays,
  weekOf,
  offset,
  planSummary,
  progress,
  minutes,
  isDue,
  ruleAt,
} from "./model";

const fmt = (n) => Number(n.toFixed(1));
const nice = (day, opts) =>
  new Date(day + "T12:00").toLocaleDateString("en-US", opts);
const short = (day) => nice(day, { month: "short", day: "numeric" });

export function Week({ date, today, select, tasks, sessions, move }) {
  const days = weekOf(date);
  const [over, hover] = useState("");
  const { planned, actual, done, count } = planSummary(tasks, sessions, date);
  return (
    <div className="plan">
      <header>
        <div className="tools">
          <button
            aria-label="Previous week"
            onClick={() => select(offset(date, -7))}
          >
            ‹
          </button>
          <b>
            {short(days[0])} – {short(days[6])}
          </b>
          <button
            aria-label="Next week"
            onClick={() => select(offset(date, 7))}
          >
            ›
          </button>
        </div>
        <button onClick={() => select(today)}>Today</button>
      </header>
      <div className="week">
        {days.map((d, i) => {
          const summary = planSummary(tasks, sessions, d);
          return (
            <button
              key={d}
              aria-label={d}
              aria-pressed={date === d}
              className={
                (over === d ? "over " : "") + (d === today ? "now" : "")
              }
              onClick={() => select(d)}
              onDragOver={(e) => {
                e.preventDefault();
                hover(d);
              }}
              onDragLeave={() => hover("")}
              onDrop={(e) => {
                e.preventDefault();
                hover("");
                const id = e.dataTransfer.getData("application/x-task");
                if (tasks.some((t) => t.id === id)) move(id, d);
              }}
            >
              <span>{weekDays[i]}</span>
              <strong>{Number(d.slice(-2))}</strong>
              <span>
                {summary.count ? summary.done + "/" + summary.count : "–"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="summary">
        <div>
          <b>
            {done} / {count}
          </b>
          <small>Tasks done</small>
        </div>
        <div>
          <b>{planned} min</b>
          <small>Planned</small>
        </div>
        <div>
          <b>{fmt(actual)} min</b>
          <small>Focused</small>
        </div>
      </div>
    </div>
  );
}

export function QuickTask({ date, save }) {
  const [text, set] = useState("");
  return (
    <form
      className="quick"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) {
          save({ text: text.trim(), done: false, date });
          set("");
        }
      }}
    >
      <input
        value={text}
        onChange={(e) => set(e.target.value)}
        placeholder="Add a task and press Enter"
        aria-label="Quick task"
      />
      <button type="submit" disabled={!text.trim()}>
        Add
      </button>
    </form>
  );
}

export function HabitHistory({ habit, today, date, sessions, select, change }) {
  const days = Array.from({ length: 28 }, (_, i) => offset(today, i - 27));
  const value = habit.log?.[date] || 0;
  const [number, set] = useState(String(value));
  const due = days.filter((d) => isDue(habit, d));
  const done = (d) => progress(habit, d, sessions) >= ruleAt(habit, d).target;
  const auto =
    habit.unit === "min"
      ? minutes(
          sessions.filter((s) => s.date === date),
          "habit",
          habit.id,
        )
      : 0;
  return (
    <div className="history">
      <header>
        <b>Last 28 days</b>
        <small>
          {due.filter(done).length} / {due.length} scheduled days
        </small>
      </header>
      <div className="dots28">
        {days.map((d) => {
          const status = !isDue(habit, d)
            ? "off"
            : done(d)
              ? "met"
              : progress(habit, d, sessions) > 0
                ? "some"
                : "open";
          const text =
            short(d) +
            " · " +
            fmt(progress(habit, d, sessions)) +
            " " +
            habit.unit +
            " · " +
            status;
          return (
            <button
              key={d}
              title={text}
              aria-label={text}
              aria-current={date === d ? "date" : undefined}
              className={status}
              disabled={d < habit.created}
              onClick={() => select(d)}
            >
              {Number(d.slice(-2))}
            </button>
          );
        })}
      </div>
      {date < habit.created ? (
        <small>Started {short(habit.created)}</small>
      ) : (
        <form
          className="quick"
          onSubmit={(e) => {
            e.preventDefault();
            change(Number(number) - value);
          }}
        >
          <label>
            Manual · {short(date)}
            <input
              required
              type="number"
              step="1"
              min="0"
              value={number}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <span>
            {habit.unit} {auto > 0 && " + " + fmt(auto) + " timed"}
          </span>
          <button>Set</button>
        </form>
      )}
    </div>
  );
}

export function RuleEditor({ draft, change }) {
  const active = draft.days || weekDays.map((_, i) => i);
  return (
    <div>
      <b>Repeat on</b>
      <div className="week repeat">
        {weekDays.map((day, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={active.includes(i)}
            disabled={active.length === 1 && active.includes(i)}
            onClick={() =>
              change({
                ...draft,
                days: active.includes(i)
                  ? active.filter((v) => v !== i)
                  : [...active, i],
              })
            }
          >
            {day}
          </button>
        ))}
      </div>
      {draft.id && (
        <small>Changes to weekdays and targets apply from today.</small>
      )}
    </div>
  );
}

export function Milestones({ goal, save }) {
  const steps = goal.steps || [];
  const [text, setText] = useState("");
  const done = steps.filter((s) => s.done).length;
  function update(items) {
    save({ ...goal, steps: items });
  }
  return (
    <div className="milestones">
      <header>
        <b>Milestones</b>
        <small>
          {done} / {steps.length}
        </small>
      </header>
      {steps.map((step) => (
        <div key={step.id} className="tools">
          <input
            aria-label={"Achieve " + step.text}
            type="checkbox"
            checked={!!step.done}
            onChange={() =>
              update(
                steps.map((s) =>
                  s.id === step.id ? { ...s, done: !s.done } : s,
                ),
              )
            }
          />
          <span className="grow">
            {step.done ? <s>{step.text}</s> : step.text}
          </span>
          <button
            aria-label={"Remove " + step.text}
            onClick={() => {
              if (confirm("Remove this milestone?"))
                update(steps.filter((s) => s !== step));
            }}
          >
            ×
          </button>
        </div>
      ))}
      <form
        className="quick"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) {
            update([...steps, { text: text.trim(), id: crypto.randomUUID() }]);
            setText("");
          }
        }}
      >
        <input
          aria-label="New milestone"
          placeholder="Next measurable result"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button disabled={!text.trim()}>Add</button>
      </form>
    </div>
  );
}

export function Breakdown({ sessions, goals, today }) {
  const [span, choose] = useState(7);
  const first = offset(today, 1 - span);
  const range = sessions.filter((s) => s.date >= first && s.date <= today);
  const total = minutes(range);
  const rows = goals.map((g) => ({
    name: g.text,
    id: g.id,
    value: minutes(range, "goal", g.id),
  }));
  const rest = total - rows.reduce((n, r) => n + r.value, 0);
  if (rest > 0.001)
    rows.push({ id: "other", name: "Unlinked or removed goals", value: rest });
  return (
    <div className="breakdown">
      <header>
        <b>Focus by goal</b>
        <select
          aria-label="Period"
          value={span}
          onChange={(e) => choose(Number(e.target.value))}
        >
          {[7, 30, 90].map((n) => (
            <option key={n} value={n}>
              {n} days
            </option>
          ))}
        </select>
      </header>
      <small>
        {fmt(total)} minutes · {range.length} sessions
      </small>
      {rows
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value)
        .map((r) => (
          <div key={r.id}>
            <header>
              <span className="grow">{r.name}</span>
              <b>{fmt(r.value)} min</b>
            </header>
            <progress max={total} value={r.value} />
          </div>
        ))}
    </div>
  );
}

export function BackupPanel({ data, tasks, busy }) {
  const [warning, warn] = useState("");
  const [pending, preview] = useState(null);
  const input = useRef(null);
  function download() {
    const url = URL.createObjectURL(
      new Blob([backup(data, tasks)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "Pomidoro-" + dayKey() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function open(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    warn("");
    preview(null);
    try {
      preview(readBackup(await file.text()));
    } catch {
      warn("Could not read this backup. No changes were made.");
    }
  }
  function apply() {
    try {
      restore(localStorage, pending);
      location.reload();
    } catch {
      warn(
        "Restore failed. Check available browser storage and stop the timer first.",
      );
    }
  }
  return (
    <div className="backup">
      <h3>Workspace backup</h3>
      <small>
        Tasks, habits, goals, session history and layout. Keep this private file
        to move between devices or downloads.
      </small>
      <div className="tools">
        <button onClick={download}>Export JSON</button>
        <input
          hidden
          ref={input}
          type="file"
          accept=".json"
          aria-label="Backup file"
          onChange={open}
        />
        <button disabled={!!busy} onClick={() => input.current.click()}>
          Import JSON
        </button>
      </div>
      {busy && <small>Finish or reset the timer before importing.</small>}
      {pending && (
        <div>
          <p>
            Replace this workspace with {pending.tasks.length} tasks,{" "}
            {pending.data.items.length} habits and goals, and{" "}
            {pending.data.sessions.length} sessions? Export your current data
            first to keep a copy.
          </p>
          <div className="tools">
            <button onClick={() => preview(null)}>Cancel</button>
            <button className="solid" disabled={!!busy} onClick={apply}>
              Replace workspace
            </button>
          </div>
        </div>
      )}
      {warning && <p role="alert">{warning}</p>}
    </div>
  );
}
