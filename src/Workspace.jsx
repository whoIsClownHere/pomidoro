import { useCloud, CloudPanel } from "./Cloud";
import { Timeline, Recurrence, validTime } from "./Timeline";
import { GoalPlan } from "./Goals";
import { expandTask } from "./schedule";
import { restore, workspaceKey as KEY } from "./backup";
import {
  BackupPanel,
  Week,
  QuickTask,
  HabitHistory,
  RuleEditor,
  Breakdown,
} from "./Planning";
import {
  isDue,
  ruleAt,
  reviseHabit,
  reschedule,
  unlink,
  dueToday,
} from "./model";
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
  const [editing, edit] = useState(null);
  const [goalId, selectGoal] = useState("");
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
    goalId,
    selectGoal,
    editing,
    edit,
    editTask(task) {
      go("Today");
      edit(task);
    },
    openGoal(id) {
      selectGoal(id);
      go("Goals");
    },
    go,
    habits,
    error,
    link: context(tasks.current, habits),
  };
}

function Meter({ value, max }) {
  return (
    <progress aria-label="Progress" value={Math.min(max, value)} max={max} />
  );
}

export function Workspace({ desk, tasks, timer }) {
  const { data, set, page, go, habits } = desk;
  const { items, sessions, order, wide, hidden } = data;
  const goals = items.filter((i) => i.kind === "Goal");
  const all = [...tasks.all, ...items];
  const cloud = useCloud(data, tasks.all, (snapshot) => {
    restore(localStorage, snapshot);
    timer.clearReceipt();
    edit(null);
    openGoal("");
    search("");
    customize(false);
    set(snapshot.data);
    tasks.update(() => snapshot.tasks);
    tasks.setHidden(false);
  });
  const { goalId, selectGoal: openGoal, editing, edit } = desk;
  const [custom, customize] = useState(false);
  const [query, search] = useState("");
  const [selected, select] = useState("");
  const today = tasks.today;
  const dialog = useRef(null);
  const input = useRef(null);
  const date = (["Planner", "Habits"].includes(page) && selected) || today;
  const daily = sessions.filter((s) => s.date === date);
  const update = (patch) => set((old) => ({ ...old, ...patch }));
  function navigate(name) {
    go(name);
    openGoal("");
    select("");
    edit(null);
    customize(false);
    search("");
    if (dialog.current) dialog.current.scrollTop = 0;
  }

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
    if (entry.kind === "Habit") {
      const previous = habits.find((h) => h.id === entry.id);
      if (
        !previous ||
        previous.target !== entry.target ||
        previous.days !== entry.days
      )
        entry = reviseHabit(previous, entry, today);
    }
    if (entry.kind) update({ items: apply(items) });
    else if (!entry.id) {
      const occurrences = expandTask(entry);
      if (!occurrences.length) return;
      tasks.update((list) => [...list, ...occurrences]);
    } else tasks.update(apply);
    if (entry.kind === "Goal" && !entry.id && page === "Goals") openGoal("");
    if (editing) dialog.current.scrollTop = 0;
    edit(null);
  }
  function start(entry) {
    if (
      !busy &&
      !entry.kind &&
      !entry.done &&
      tasks.current &&
      dueToday(entry, today)
    )
      tasks.move(entry.id, tasks.current.id, false);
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
  function shift(id, day) {
    tasks.update((list) => reschedule(list, id, day));
    select(day);
  }
  function taskRow(t) {
    const links = [linked(t, "habit"), linked(t, "goal")].filter(Boolean);
    return (
      <div
        className="row"
        key={t.id}
        draggable={page === "Planner"}
        onDragStart={(e) => {
          e.dataTransfer.setData("application/x-task", t.id);
          e.dataTransfer.effectAllowed = "move";
        }}
      >
        {page === "Planner" && (
          <span className="grip" aria-hidden="true">
            ⠿
          </span>
        )}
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
              t.date &&
                (t.date === today
                  ? "Today"
                  : (!t.done && t.date < today ? "Overdue · " : "") + t.date),
              t.estimate && t.estimate + " min planned",
              t.time,
              t.series && "Repeats",
              ...links.map((i) => i.text),
              minutes(sessions, "task", t.id) > 0 &&
                fmt(minutes(sessions, "task", t.id)) + " min",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
        {page === "Planner" && !t.done && (
          <button
            title="Move to next day"
            aria-label={"Move " + t.text + " to next day"}
            onClick={() => shift(t.id, offset(date, 1))}
          >
            +1d
          </button>
        )}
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
    const target = ruleAt(h, date).target;
    const showLog = page === "Habits";
    return (
      <div key={h.id}>
        <div className="row">
          <div className="grow">
            {label(h)} {!isDue(h, date) && <small>Not scheduled</small>}
            <small>
              {[
                linked(h, "goal")?.text,
                streak(h, today, sessions) + " day streak",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            <Meter value={value} max={target} />
            <small>
              {value >= target ? "✓ " : ""}
              {fmt(value)} / {target} {h.unit}
            </small>
          </div>
          <button
            disabled={!manual || date < h.created}
            onClick={() => change(-step)}
            aria-label={"Subtract " + h.text}
          >
            −
          </button>
          <button
            disabled={date < h.created}
            aria-label={"Add " + step + " to " + h.text}
            onClick={() => change(step)}
          >
            +{step}
          </button>
          {date === today && play(h)}
        </div>
        {showLog && (
          <HabitHistory
            key={date + ":" + manual}
            habit={h}
            date={date}
            today={today}
            select={select}
            change={change}
            sessions={sessions}
          />
        )}
      </div>
    );
  }
  const selectedGoal =
    goals.find((g) => g.id === goalId) ||
    (goals.length === 1 && goalId !== "list" ? goals[0] : null);
  function goalRow(g) {
    const children = tasks.all.filter((t) => context(t, habits).goal === g.id);
    const done = children.filter((t) => t.done).length;
    return (
      <div className="row goal-row" key={g.id}>
        <div className="grow">
          <header>
            {page === "Goals" && selectedGoal === g ? (
              label(g)
            ) : (
              <button
                className="label"
                onClick={() => {
                  navigate("Goals");
                  openGoal(g.id);
                }}
              >
                {g.text} ›
              </button>
            )}{" "}
            {!g.done && play(g)}
          </header>{" "}
          {g.done && <small>✓ Achieved</small>}
          <small>
            {fmt(minutes(sessions, "goal", g.id))} min focused{" "}
            {g.date && " · Due " + g.date}
          </small>
          {!!g.steps?.length && (
            <>
              <Meter
                max={g.steps.length}
                value={g.steps.filter((s) => s.done).length}
              />
              <small>
                {g.steps.filter((s) => s.done).length} of {g.steps.length}{" "}
                {g.steps.length === 1 ? "milestone" : "milestones"}
              </small>
            </>
          )}
          {!!children.length && (
            <>
              <Meter max={children.length} value={done} />
              <small>
                {done} of {children.length}{" "}
                {children.length === 1 ? "task" : "tasks"} done
              </small>
            </>
          )}
          {page === "Goals" && selectedGoal === g && (
            <GoalPlan
              goal={g}
              tasks={children}
              taskRow={taskRow}
              habits={habits}
              habitRow={habitRow}
              save={save}
              edit={edit}
              today={today}
              sessions={sessions}
              detach={(id) =>
                tasks.update((list) =>
                  list.map((t) => (t.step === id ? { ...t, step: "" } : t)),
                )
              }
            />
          )}
        </div>
      </div>
    );
  }
  const scheduled = tasks.all
    .filter((t) => (page === "Planner" ? t.date === date : dueToday(t, today)))
    .sort(
      (a, b) =>
        Number(!!a.done) - Number(!!b.done) ||
        (a.time || "99:99").localeCompare(b.time || "99:99"),
    );
  const dueHabits = habits.filter((h) => page === "Habits" || isDue(h, today));
  const activeGoals = goals.filter((g) => !g.done || page === "Goals");
  const inbox = tasks.all.filter((t) => !t.date && !t.done);
  const finished = tasks.all
    .filter((t) => t.done)
    .sort((a, b) => (b.completedOn || "").localeCompare(a.completedOn || ""));
  const peak = Math.max(
    1,
    ...Array.from({ length: 7 }, (_, i) =>
      minutes(sessions, "date", offset(today, -i)),
    ),
  );
  const cards = {
    Tasks: () => (
      <>
        <QuickTask date={page === "Planner" ? date : today} save={save} />
        {scheduled.length
          ? scheduled.map(taskRow)
          : empty("No tasks scheduled.")}
        {page === "Planner" && (
          <>
            {!!inbox.length && (
              <details>
                <summary>Unscheduled · {inbox.length}</summary>
                {inbox.map((t) => (
                  <div className="row" key={t.id}>
                    <div className="grow">{label(t)}</div>
                    <button onClick={() => shift(t.id, date)}>Plan here</button>
                  </div>
                ))}
              </details>
            )}
            {!!finished.length && (
              <details>
                <summary>Completed tasks · {finished.length}</summary>
                {finished.map(taskRow)}
              </details>
            )}
          </>
        )}
      </>
    ),
    Habits: () =>
      dueHabits.length
        ? dueHabits.map(habitRow)
        : empty(
            habits.length
              ? "No habits scheduled today."
              : "Set a daily target. Focus minutes count automatically.",
          ),
    Goals: () =>
      activeGoals.length ? (
        page === "Goals" && selectedGoal ? (
          <>
            <button className="all-goals" onClick={() => openGoal("list")}>
              ‹ All goals
            </button>
            {goalRow(selectedGoal)}
          </>
        ) : (
          activeGoals.map(goalRow)
        )
      ) : (
        empty("Choose a goal and connect your daily work.")
      ),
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
              <div
                key={day}
                data-today={day === today}
                title={day + " · " + total + " min"}
              >
                <small>{total}</small>
                <i style={{ height: Math.max(3, (total / peak) * 74) }} />
                <small>
                  {new Date(day + "T12:00").toLocaleDateString("en-US", {
                    weekday: "short",
                  })}
                </small>
              </div>
            );
          })}
        </div>
        {page === "Insights" && (
          <Breakdown
            onGoal={desk.openGoal}
            goals={goals}
            today={today}
            sessions={sessions}
          />
        )}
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
      <section
        key={title}
        data-section={title}
        className={wide.includes(title) ? "wide" : ""}
      >
        <header>
          <h2>
            {page === "Today" && title !== "Tasks" ? (
              <button className="section-link" onClick={() => navigate(title)}>
                {title}
                <span aria-hidden="true"> ›</span>
              </button>
            ) : page !== title ? (
              title
            ) : title === "Goals" ? (
              "Long-term goals"
            ) : title === "Habits" ? (
              "Daily check-in"
            ) : (
              "Today’s focus"
            )}
          </h2>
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
      stop={(task) => {
        const future = tasks.all.filter(
          (t) =>
            t.series === task.series &&
            !t.done &&
            t.id !== task.id &&
            t.date > task.date &&
            t.date >= today,
        );
        if (!future.length) {
          alert("No later open repeats.");
          return;
        }
        if (confirm("Remove " + future.length + " later open repeats?")) {
          tasks.update((list) => list.filter((t) => !future.includes(t)));
          edit(null);
        }
      }}
      goals={goals}
      habits={habits}
      save={save}
      cancel={() => edit(null)}
      remove={() => {
        if (
          !confirm("Remove this item? Recorded sessions will stay in Insights.")
        )
          return;
        if (editing.kind) {
          const result = unlink(items, tasks.all, editing);
          update({ items: result.items });
          tasks.update(() => result.tasks);
        } else tasks.remove(editing.id);
        edit(null);
      }}
    />
  );
  return (
    <dialog
      className="desk"
      aria-label="Workspace"
      ref={dialog}
      onCancel={(ev) => {
        ev.preventDefault();
        editing ? edit(null) : navigate("");
      }}
    >
      {page && (
        <div className="shell" data-page={page}>
          <header className="mast">
            <button
              onClick={() => navigate("")}
              className="return"
              aria-label="Back to timer"
            >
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
              aria-label="Search tasks, habits and goals"
              placeholder={
                /Mac|iPhone|iPad/.test(navigator.platform)
                  ? "Search  ⌘ K"
                  : "Search  Ctrl K"
              }
              value={query}
              onChange={(e) => {
                if (page === "Cloud") go("Today");
                search(e.target.value);
                edit(null);
              }}
            />
            <button
              className="solid"
              onClick={() => {
                if (page === "Cloud") go("Today");
                edit(page === "Planner" ? { date } : {});
              }}
            >
              + Add
            </button>
          </header>
          <nav aria-label="Workspace sections">
            {pages.map((name) => (
              <button
                key={name}
                aria-pressed={page === name}
                onClick={() => navigate(name)}
              >
                {name}
              </button>
            ))}
            <button
              className="cloud-link"
              aria-pressed={page === "Cloud"}
              aria-label="Cloud"
              data-sync={cloud.status}
              onClick={() => navigate("Cloud")}
            >
              <span className="sync-dot" aria-hidden="true" />
              {cloud.status}
            </button>
          </nav>
          {(desk.error || tasks.storageError) && (
            <p role="alert">Storage full. Changes may not persist.</p>
          )}
          {page === "Cloud" ? (
            <>
              <CloudPanel
                cloud={cloud}
                busy={busy || Object.keys(timer.parked).length}
              />
              <section className="backup-wrap">
                <BackupPanel
                  data={data}
                  tasks={tasks.all}
                  busy={!!busy || !!Object.keys(timer.parked).length}
                  connected={!!cloud.account}
                />
              </section>
            </>
          ) : (
            form || (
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
                      onChange={(e) => {
                        const v = e.target.value;
                        if (
                          !v ||
                          (/^[0-9]{4}-/.test(v) &&
                            (page !== "Habits" || v <= today))
                        )
                          select(v);
                      }}
                    />
                  )}
                </header>
                {!query && page === "Planner" && (
                  <Week
                    today={today}
                    date={date}
                    tasks={tasks.all}
                    select={select}
                    sessions={sessions}
                    move={shift}
                  />
                )}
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
                              {wide.includes(name)
                                ? "Full width"
                                : "Half width"}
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
                        <BackupPanel
                          data={data}
                          tasks={tasks.all}
                          busy={busy || Object.keys(timer.parked).length > 0}
                          connected={!!cloud.account}
                        />
                      </section>
                    )}
                    <main>
                      {order.filter((name) => !hidden.includes(name)).map(card)}
                    </main>
                    {hidden.length === order.length &&
                      empty("Use Customize to show widgets.")}
                  </>
                ) : page === "Planner" ? (
                  <div className="day-layout">
                    {card("Tasks")}
                    <Timeline
                      date={date}
                      tasks={tasks.all}
                      save={save}
                      edit={edit}
                      play={play}
                    />
                  </div>
                ) : (
                  card(page)
                )}
              </>
            )
          )}
        </div>
      )}
    </dialog>
  );
}

function Editor({ item, goals, habits, save, cancel, remove, stop }) {
  const [draft, change] = useState(item);
  const formRef = useRef(null);
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: "nearest" });
  }, []);
  const { kind, habit } = draft;
  const field = (key, type = "text") => ({
    type,
    value: draft[key] ?? "",
    onChange: (e) => change({ ...draft, [key]: e.target.value }),
  });
  const parent = habits.find((h) => h.id === habit)?.goal;
  const milestones =
    goals.find((g) => g.id === (parent || draft.goal))?.steps || [];
  const step = milestones.some((s) => s.id === draft.step) ? draft.step : "";
  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.text?.trim())
          save({
            ...draft,
            text: draft.text.trim(),
            ...(!kind
              ? {
                  goal: parent || draft.goal,
                  step,
                  repeat: draft.date ? draft.repeat : undefined,
                  estimate:
                    draft.estimate || (draft.date && draft.time ? "25" : ""),
                  time: draft.date ? draft.time : "",
                }
              : {}),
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
              max="999999"
              required
              min="1"
              {...field("target", "number")}
              value={draft.target ?? 1}
            />
          </label>
          <label>
            Unit
            <select
              disabled={!!item.id}
              {...field("unit")}
              value={draft.unit || "min"}
            >
              <option>min</option>
              <option>times</option>
              <option>pages</option>
            </select>
          </label>
        </div>
      )}
      {kind === "Habit" && <RuleEditor draft={draft} change={change} />}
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
      {!kind && milestones.length > 0 && (
        <label>
          Milestone
          <select aria-label="Milestone" {...field("step")} value={step}>
            <option value="">None</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.text}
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
      {!kind && (
        <label>
          Estimated minutes
          <input
            min="1"
            max="1440"
            placeholder="25"
            {...field("estimate", "number")}
          />
        </label>
      )}
      {!kind && <Recurrence draft={draft} change={change} stop={stop} />}
      {!validTime(draft) && (
        <small role="alert">
          The block must finish by midnight. Shorten it or choose an earlier
          start.
        </small>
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
        <button
          className="solid"
          disabled={!draft.text?.trim() || !validTime(draft)}
        >
          Save
        </button>
      </header>
    </form>
  );
}
