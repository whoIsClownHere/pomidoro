import { useEffect, useState, useRef } from "react";
import {
  initial,
  context,
  dayKey,
  record,
  minutes,
  progress,
  layouts,
  offset,
  streak,
} from "./model";

const KEY = "pomodoro-classic:desk:v1";
const pages = ["Today", "Planner", "Habits", "Goals", "Insights"];
const fmt = (n) => Number(n.toFixed(1));
const clock = (at) =>
  new Date(at).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || initial;
  } catch {
    return initial;
  }
};

export function useDesk(tasks) {
  const [data, set] = useState(load);
  const [page, go] = useState(data.home ? "Today" : "");
  const [error, fail] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      fail(false);
    } catch {
      fail(true);
    }
  }, [data]);
  const habits = data.items.filter((i) => i.kind === "Habit");
  return {
    data,
    set,
    page,
    go,
    habits,
    error,
    link: context(tasks.current, habits),
  };
}

function Meter({ value, max }) {
  return <progress value={Math.min(max, value)} max={max} />;
}

export function Workspace({ desk, tasks, timer }) {
  const { data, set, page, go, habits } = desk;
  const { items, sessions, order, wide, hidden } = data;
  const goals = items.filter((i) => i.kind === "Goal");
  const all = [...tasks.tasks, ...items];
  const [editing, edit] = useState(null);
  const [custom, customize] = useState(false);
  const [query, search] = useState("");
  const [selected, select] = useState("");
  const [today, tick] = useState(dayKey);
  const dialog = useRef(null);
  const input = useRef(null);
  const date = (["Planner", "Habits"].includes(page) && selected) || today;
  const daily = sessions.filter((s) => s.date === date);
  const update = (patch) => set((old) => ({ ...old, ...patch }));
  function navigate(name) {
    go(name);
    select("");
    edit(null);
    customize(false);
    search("");
    if (dialog.current) dialog.current.scrollTop = 0;
  }
  useEffect(() => {
    const interval = setInterval(() => tick(dayKey()), 10000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    if (timer.receipt) set((d) => record(d, timer.receipt));
  }, [timer.receipt]);
  useEffect(() => {
    if (page) dialog.current.showModal();
    else dialog.current.close();
  }, [!!page]);
  useEffect(() => {
    function key(event) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector(".dialog-backdrop")
      ) {
        event.preventDefault();
        navigate("Today");
        requestAnimationFrame(() => input.current?.focus());
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function save(entry) {
    const apply = (list) =>
      entry.id
        ? list.map((i) => (i.id === entry.id ? entry : i))
        : [...list, { ...entry, id: crypto.randomUUID() }];
    if (entry.kind) update({ items: apply(items) });
    else tasks.update(apply);
    edit(null);
  }
  function start(entry) {
    if (timer.real.status === "idle" && !timer.parked.focus)
      timer.beginFocus(context(entry, habits));
    navigate("");
  }
  const busy = timer.real.status !== "idle" || timer.parked.focus;
  const play = (entry) => (
    <button
      className="play"
      disabled={!!busy}
      title={busy ? "Finish or reset your current timer" : "Start focus"}
      aria-label={"Start " + entry.text}
      onClick={() => start(entry)}
    >
      <svg
        viewBox="0 0 20 20"
        width="17"
        height="17"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M5 3L17 10L5 17Z" />
      </svg>
    </button>
  );
  const linked = (entry, key) =>
    all.find((i) => i.id === context(entry, habits)[key]);
  const label = (entry) => (
    <button className="label" onClick={() => edit(entry)}>
      {entry.text}
    </button>
  );
  const empty = (text) => <p className="empty">{text}</p>;
  function taskRow(t) {
    const links = [linked(t, "habit"), linked(t, "goal")].filter(Boolean);
    return (
      <div className="row" key={t.id}>
        <input
          type="checkbox"
          checked={!!t.done}
          aria-label={"Complete " + t.text}
          onChange={() => tasks.toggle(t.id)}
        />
        <div className={"grow " + (t.done ? "done" : "")}>
          {label(t)}
          <small>
            {[
              t.date && (t.date === today ? "Today" : t.date),
              t.time,
              ...links.map((i) => i.text),
              minutes(sessions, "task", t.id) > 0 &&
                fmt(minutes(sessions, "task", t.id)) + " min",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
        {!t.done && play(t)}
      </div>
    );
  }
  function habitRow(h) {
    const value = progress(h, date, sessions);
    const manual = h.log?.[date] || 0;
    const change = (n) =>
      save({ ...h, log: { ...h.log, [date]: Math.max(0, manual + n) } });
    const step = h.unit === "min" ? 5 : 1;
    return (
      <div className="row" key={h.id}>
        <div className="grow">
          {label(h)}
          <small>
            {[
              linked(h, "goal")?.text,
              streak(h, today, sessions) + " day streak",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
          <Meter value={value} max={h.target} />
          <small>
            {value >= h.target ? "✓ " : ""}
            {fmt(value)} / {h.target} {h.unit}
          </small>
        </div>
        <button
          disabled={!manual}
          onClick={() => change(-step)}
          aria-label={"Subtract " + h.text}
        >
          −
        </button>
        <button onClick={() => change(step)}>+{step}</button>
        {play(h)}
      </div>
    );
  }
  function goalRow(g) {
    const children = tasks.tasks.filter(
      (t) => context(t, habits).goal === g.id,
    );
    const done = children.filter((t) => t.done).length;
    return (
      <div className="row" key={g.id}>
        <div className="grow">
          {label(g)} {g.done && <small>✓ Achieved</small>}
          <small>
            {fmt(minutes(sessions, "goal", g.id))} min focused{" "}
            {g.date && " · Due " + g.date}
          </small>
          {!!children.length && (
            <>
              <Meter max={children.length} value={done} />
              <small>
                {done} of {children.length} tasks done
              </small>
            </>
          )}
          {page === "Goals" && (
            <div className="related">
              <label>
                <input
                  type="checkbox"
                  checked={!!g.done}
                  onChange={() => save({ ...g, done: !g.done })}
                />{" "}
                Goal achieved
              </label>
              {children.map(taskRow)}
              {habits.filter((h) => h.goal === g.id).map(label)}
              <button onClick={() => edit({ goal: g.id })}>+ Task</button>
              <button onClick={() => edit({ kind: "Habit", goal: g.id })}>
                + Habit
              </button>
            </div>
          )}
        </div>
        {play(g)}
      </div>
    );
  }
  const scheduled = tasks.tasks
    .filter((t) =>
      page === "Planner" ? t.date === date : !t.date || t.date <= date,
    )
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        (a.time || "~").localeCompare(b.time || "~"),
    );
  const cards = {
    Tasks: () =>
      scheduled.length
        ? scheduled.map(taskRow)
        : empty("Add a task or schedule one in Planner."),
    Habits: () =>
      habits.length
        ? habits.map(habitRow)
        : empty("Set a daily target. Focus minutes count automatically."),
    Goals: () =>
      goals.length
        ? goals.map(goalRow)
        : empty("Choose a goal and connect your daily work."),
    Insights: () => (
      <>
        <strong className="metric">{fmt(minutes(daily))} min</strong>
        <small>
          {daily.length} {daily.length === 1 ? "session" : "sessions"} today ·{" "}
          {fmt(minutes(sessions))} min all time
        </small>
        <div className="weekly">
          {Array.from({ length: 7 }, (_, i) => {
            const day = offset(today, i - 6);
            const total = fmt(minutes(sessions.filter((s) => s.date === day)));
            return (
              <div key={day} title={day + " · " + total + " min"}>
                <small>{total}</small>
                <i
                  style={{ height: Math.max(3, Math.min(total / 180, 1) * 48) }}
                />
                <small>
                  {new Date(day + "T12:00").toLocaleDateString("en-US", {
                    weekday: "short",
                  })}
                </small>
              </div>
            );
          })}
        </div>
        {(page === "Insights" ? sessions : daily.slice(0, 3)).map((s) => (
          <div className="row" key={s.at}>
            <small>
              {s.date !== today ? s.date + " " : ""}
              {clock(s.at)}
            </small>
            <span className="grow">{s.name || "Focus"}</span>
            {fmt(s.ms / 60000)} min
          </div>
        ))}
      </>
    ),
  };
  function card(title) {
    return (
      <section key={title} className={wide.includes(title) ? "wide" : ""}>
        <header>
          <h2>{title}</h2>
          {title !== "Insights" && (
            <button
              onClick={() =>
                edit(
                  title === "Tasks"
                    ? page === "Planner"
                      ? { date }
                      : {}
                    : { kind: title.slice(0, -1) },
                )
              }
            >
              + {title.slice(0, -1)}
            </button>
          )}
        </header>
        {cards[title]()}
      </section>
    );
  }
  const toggle = (field, id) =>
    update({
      [field]: data[field].includes(id)
        ? data[field].filter((k) => k !== id)
        : [...data[field], id],
    });
  function move(i, delta) {
    const copy = [...order];
    copy.splice(i + delta, 0, ...copy.splice(i, 1));
    update({ order: copy });
  }
  const form = editing && (
    <Editor
      key={editing.id || "add"}
      item={editing}
      goals={goals}
      habits={habits}
      save={save}
      cancel={() => edit(null)}
      remove={() => {
        if (
          !confirm("Remove this item? Recorded sessions will stay in Insights.")
        )
          return;
        if (editing.kind)
          update({ items: items.filter((i) => i.id !== editing.id) });
        else tasks.remove(editing.id);
        edit(null);
      }}
    />
  );
  return (
    <dialog
      className="desk"
      ref={dialog}
      onCancel={(ev) => {
        ev.preventDefault();
        editing ? edit(null) : navigate("");
      }}
    >
      {page && (
        <div className="shell">
          <header className="mast">
            <button onClick={() => navigate("")} className="return">
              ‹ {timer.real.mode === "focus" ? "Focus" : "Break"} ·{" "}
              {timer.bg?.clock || timer.clock}
            </button>
            {timer.real.status !== "idle" && (
              <button
                aria-label={
                  timer.real.status === "running"
                    ? "Pause timer"
                    : "Resume timer"
                }
                onClick={timer.toggleActive}
              >
                {timer.real.status === "running" ? "Ⅱ" : "▷"}
              </button>
            )}
            <input
              ref={input}
              type="search"
              placeholder="Search  ⌘ K"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                edit(null);
              }}
            />
            <button
              className="solid"
              onClick={() => edit(page === "Planner" ? { date } : {})}
            >
              + Add
            </button>
          </header>
          <nav>
            {pages.map((name) => (
              <button
                key={name}
                aria-pressed={page === name}
                onClick={() => navigate(name)}
              >
                {name}
              </button>
            ))}
          </nav>
          {desk.error && (
            <p role="alert">Storage full. Changes may not persist.</p>
          )}
          {form || (
            <>
              <header className="title">
                <div>
                  <small>
                    {new Date(date + "T12:00").toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </small>
                  <h1>{query ? "Search" : page}</h1>
                </div>
                {!query && page === "Today" && (
                  <button onClick={() => customize(!custom)}>
                    {custom ? "Done" : "Customize"}
                  </button>
                )}
                {["Planner", "Habits"].includes(page) && (
                  <input
                    max={page === "Habits" ? today : undefined}
                    aria-label="Day"
                    type="date"
                    value={date}
                    onChange={(e) => select(e.target.value)}
                  />
                )}
              </header>
              {query ? (
                <section>
                  {all
                    .filter((i) =>
                      i.text.toLowerCase().includes(query.toLowerCase()),
                    )
                    .map((i) => (
                      <div className="row" key={i.id}>
                        <small>{i.kind || "Task"}</small>
                        {label(i)}
                        {play(i)}
                      </div>
                    ))}
                  {!all.some((i) =>
                    i.text.toLowerCase().includes(query.toLowerCase()),
                  ) && empty("No matches")}
                </section>
              ) : page === "Today" ? (
                <>
                  {custom && (
                    <section className="layout">
                      <label>
                        <input
                          type="checkbox"
                          checked={data.home}
                          onChange={() => update({ home: !data.home })}
                        />{" "}
                        Open Today on launch
                      </label>
                      {order.map((name, i) => (
                        <div className="row" key={name}>
                          <input
                            type="checkbox"
                            aria-label={"Show " + name}
                            checked={!hidden.includes(name)}
                            onChange={() => toggle("hidden", name)}
                          />
                          <b className="grow">{name}</b>
                          <button onClick={() => toggle("wide", name)}>
                            {wide.includes(name) ? "Full width" : "Half width"}
                          </button>
                          <button
                            disabled={!i}
                            aria-label={"Move up " + name}
                            onClick={() => move(i, -1)}
                          >
                            ↑
                          </button>
                          <button
                            disabled={i === order.length - 1}
                            aria-label={"Move down " + name}
                            onClick={() => move(i, 1)}
                          >
                            ↓
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() =>
                          update({
                            order: layouts,
                            wide: ["Tasks"],
                            hidden: [],
                          })
                        }
                      >
                        Reset layout
                      </button>
                    </section>
                  )}
                  <main>
                    {order.filter((name) => !hidden.includes(name)).map(card)}
                  </main>
                  {hidden.length === order.length &&
                    empty("Use Customize to show widgets.")}
                </>
              ) : (
                card(page === "Planner" ? "Tasks" : page)
              )}
            </>
          )}
        </div>
      )}
    </dialog>
  );
}

function Editor({ item, goals, habits, save, cancel, remove }) {
  const [draft, change] = useState(item);
  const { kind, habit } = draft;
  const field = (key, type = "text") => ({
    type,
    value: draft[key] ?? "",
    onChange: (e) => change({ ...draft, [key]: e.target.value }),
  });
  const parent = habits.find((h) => h.id === habit)?.goal;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.text?.trim())
          save({
            ...draft,
            text: draft.text.trim(),
            ...(!kind ? { goal: parent || draft.goal } : {}),
            ...(kind === "Habit"
              ? { target: Number(draft.target || 1), unit: draft.unit || "min" }
              : {}),
          });
      }}
    >
      <h2>
        {item.id ? "Edit" : "New"} {kind || "Task"}
      </h2>
      {!item.id && (
        <div className="row">
          {["Task", "Habit", "Goal"].map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={(kind || "Task") === k}
              onClick={() =>
                change({ text: draft.text, kind: k === "Task" ? undefined : k })
              }
            >
              {k}
            </button>
          ))}
        </div>
      )}
      <label>
        Name
        <input
          autoFocus
          required
          placeholder="What are you working on?"
          {...field("text")}
        />
      </label>
      {kind === "Habit" && (
        <div className="row">
          <label>
            Daily target
            <input
              required
              min="1"
              {...field("target", "number")}
              value={draft.target ?? 1}
            />
          </label>
          <label>
            Unit
            <select {...field("unit")} value={draft.unit || "min"}>
              <option>min</option>
              <option>times</option>
              <option>pages</option>
            </select>
          </label>
        </div>
      )}
      {!kind && (
        <label>
          Habit
          <select {...field("habit")}>
            <option value="">None</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.text}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind !== "Goal" && (
        <label>
          Goal
          <select
            {...field("goal")}
            disabled={!!parent}
            value={parent || draft.goal || ""}
          >
            <option value="">None</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.text}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind !== "Habit" && (
        <div className="row">
          <label>
            {kind ? "Deadline" : "Plan for"}
            <input {...field("date", "date")} />
          </label>
          {!kind && (
            <label>
              Start time
              <input
                {...field("time", "time")}
                onChange={(e) =>
                  change({
                    ...draft,
                    time: e.target.value,
                    date: draft.date || dayKey(),
                  })
                }
              />
            </label>
          )}
        </div>
      )}
      <label>
        Notes
        <textarea {...field("notes")} />
      </label>
      <header>
        {item.id && (
          <button type="button" onClick={remove}>
            Remove
          </button>
        )}
        <button type="button" onClick={cancel}>
          Cancel
        </button>
        <button className="solid" disabled={!draft.text?.trim()}>
          Save
        </button>
      </header>
    </form>
  );
}
