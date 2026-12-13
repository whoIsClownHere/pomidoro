import React, { useEffect, useRef, useState } from "react";
import { context, minutes, progress, ruleAt } from "./model";

const fmt = (n) => Number(n.toFixed(1));
export function FinishTime({ timer, h24 }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (timer.status === "running") return;
    const id = setInterval(() => tick((v) => v + 1), 10000);
    return () => clearInterval(id);
  }, [timer.status]);
  const running = timer.status === "running";
  const time = new Date(running ? timer.endAt : Date.now() + timer.remainingMs);
  return (
    <>
      {running ? "Ends" : "Finish at"}{" "}
      {time.toLocaleTimeString(h24 ? "en-GB" : "en-US", {
        hour: h24 ? "2-digit" : "numeric",
        minute: "2-digit",
        hour12: !h24,
      })}
    </>
  );
}
export function RelatedMinutes({ desk, timer }) {
  const receipt = timer.receipt;
  const habit = desk.habits.find(
    (h) => h.id === receipt?.habit && h.unit === "min",
  );
  if (timer.lastFinished?.mode === "focus" && receipt)
    return (
      <span>
        {habit?.text || "Focus"} · +{fmt(receipt.ms / 60000)} min
      </span>
    );
  return <span>Next session · {fmt(timer.totalMs / 60000)} min</span>;
}
const paths = {
  plus: "M5 12h14M12 5v14",
  close: "M6 6l12 12M6 18 18 6",
  back: "m15 6-6 6 6 6",
  next: "m9 6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  check: "m5 12 4 4 10-10",
  habit: "M21 12a9 9 0 1 1-5-8M9 11l3 3 10-10",
  flag: "M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0",
  edit: "M4 20l1-5L17 3l4 4L9 19zM14 6l4 4",
};
function Icon({ name }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function estimate(t, sessions) {
  if (!t.estimate) return null;
  const spent = minutes(sessions, "task", t.id);
  if (t.done || !spent) return t.estimate + " min";
  return spent >= t.estimate
    ? fmt(spent) + " min logged"
    : fmt(t.estimate - spent) + " min left";
}

export function DayPanel({
  tasks,
  desk,
  timer,
  slim,
  visible,
  onHide,
  onEdit,
  drag,
  choosing,
}) {
  const [view, show] = useState("today");
  const panel = useRef(null);
  useEffect(() => {
    const reveal = () => {
      show("today");
      requestAnimationFrame(() =>
        panel.current
          ?.querySelector(".day-pick:enabled, .day-heading")
          ?.focus(),
      );
    };
    window.addEventListener("show-day-list", reveal);
    return () => window.removeEventListener("show-day-list", reveal);
  }, []);
  const { items, sessions } = desk.data;
  const receipt = timer.lastFinished?.mode === "focus" && timer.receipt;
  const link =
    receipt ||
    ((timer.real.mode === "focus" && timer.real.status !== "idle") ||
    timer.parked.focus
      ? timer.focusLink
      : desk.link) ||
    {};
  const habit = desk.habits.find((h) => h.id === link.habit);
  const goal = items.find((g) => g.kind === "Goal" && g.id === link.goal);
  const logged = habit ? progress(habit, tasks.today, sessions) : 0;
  const target = habit ? ruleAt(habit, tasks.today).target : 0;
  const length =
    timer.mode === "focus" ? timer.totalMs / 60000 : timer.cfg.durations.focus;
  const forecast = habit?.unit === "min" && timer.mode === "focus" ? length : 0;
  const caption =
    receipt && receipt.habit === habit?.id && habit?.unit === "min"
      ? fmt(receipt.ms / 60000) + " min logged automatically"
      : forecast
        ? fmt(logged + forecast) + " min after this session"
        : goal?.text || "View habit";
  const detail = (view === "habit" && habit) || (view === "goal" && goal);
  const list = tasks.tasks;
  const done = list.filter((t) => t.done);
  useEffect(() => {
    if (!visible) show("today");
    if (!slim) return;
    const node = panel.current;
    if (visible && !node.open) node.showModal();
    return () => node.close();
  }, [slim, visible]);
  useEffect(() => {
    show("today");
  }, [link.habit, link.goal]);
  useEffect(() => {
    panel.current?.querySelector(".day-scroll")?.scrollTo(0, 0);
  }, [view]);
  function select(item) {
    if (!choosing) return;
    if (item.id !== tasks.current?.id)
      tasks.move(item.id, tasks.current.id, false);
    else if (!slim && habit) show("habit");
    else if (!slim && goal) show("goal");
    else if (!slim) desk.editTask(item);
    if (slim) onHide();
  }
  function row(t) {
    const selected = link.task === t.id && !t.done;
    const info = context(t, desk.habits);
    const parent = items.find((i) => i.id === (info.habit || info.goal));
    return (
      <li
        key={t.id}
        data-id={t.id}
        className={selected ? "selected" : t.done ? "complete" : ""}
      >
        {!t.done && drag.handle(t.id, t.text)}
        <button
          className="day-check"
          aria-label={(t.done ? "Reopen " : "Complete ") + t.text}
          onClick={() => tasks.toggle(t.id)}
        >
          <span>{t.done && <Icon name="check" />}</span>
        </button>
        <button
          className="day-pick"
          disabled={!choosing || t.done}
          aria-pressed={selected}
          onClick={() => select(t)}
        >
          <span>{t.text}</span>
          {parent && !t.done && <small>{parent.text}</small>}
        </button>
        <button
          className="estimate"
          aria-label={"Edit details for " + t.text}
          title="Edit task and links"
          onClick={() => {
            if (slim) onHide();
            desk.editTask(t);
          }}
        >
          {estimate(t, sessions) || <Icon name="edit" />}
        </button>
      </li>
    );
  }
  function visit(page) {
    if (slim) onHide();
    desk.go(page);
    show("today");
  }
  const content = (
    <>
      <header>
        {detail ? (
          <button className="day-back" onClick={() => show("today")}>
            <Icon name="back" />
            Today
          </button>
        ) : (
          <button
            className="day-heading"
            onClick={() => visit("Today")}
            aria-label="Open Today"
          >
            Today <Icon name="down" />
          </button>
        )}
        {detail ? (
          <button
            aria-label={"Edit " + detail.text}
            onClick={() => {
              visit(detail.kind === "Habit" ? "Habits" : "Goals");
              desk.edit(detail);
            }}
          >
            <Icon name="edit" />
          </button>
        ) : (
          <button aria-label="Edit tasks" title="Edit tasks" onClick={onEdit}>
            <Icon name="plus" />
          </button>
        )}
        <button aria-label="Hide tasks" onClick={onHide}>
          <Icon name="close" />
        </button>
      </header>
      {detail ? (
        <div className="day-scroll day-detail" key={detail.id}>
          <h2>{detail.text}</h2>
          {view === "habit" ? (
            <>
              <p>
                {fmt(logged)} / {target} {habit.unit} today
              </p>
              <div className="day-meter">
                <i
                  className="projected"
                  style={{
                    width:
                      Math.min(100, ((logged + forecast) * 100) / target) + "%",
                  }}
                />
                <i
                  style={{
                    width: Math.min(100, (logged * 100) / target) + "%",
                  }}
                />
              </div>
              {forecast > 0 && (
                <p>This session will add {fmt(forecast)} min.</p>
              )}
              {goal && (
                <button className="relation" onClick={() => show("goal")}>
                  <Icon name="flag" />
                  {goal.text}
                  <Icon name="next" />
                </button>
              )}
              <button className="day-link" onClick={() => visit("Habits")}>
                Habit history <Icon name="next" />
              </button>
            </>
          ) : (
            <>
              {goal.notes && <p>{goal.notes}</p>}
              {!!goal.steps?.length && (
                <p>
                  {goal.steps.filter((s) => s.done).length} of{" "}
                  {goal.steps.length} milestones reached
                </p>
              )}
              {goal.steps?.map((s) => (
                <div className="step-line" key={s.id}>
                  <span>{s.done && <Icon name="check" />}</span>
                  {s.text}
                </div>
              ))}
              {habit && (
                <button className="relation" onClick={() => show("habit")}>
                  <Icon name="habit" />
                  {habit.text}
                  <Icon name="next" />
                </button>
              )}
              <button
                className="day-link"
                onClick={() => {
                  desk.openGoal(goal.id);
                  if (slim) onHide();
                }}
              >
                Goal details <Icon name="next" />
              </button>
            </>
          )}
          {choosing && (
            <button
              className="btn btn--primary"
              onClick={() => {
                if (slim) onHide();
                timer.start();
              }}
            >
              Start {fmt(length)} min
            </button>
          )}
        </div>
      ) : (
        <>
          <small className="day-total">
            {done.length} of {list.length}{" "}
            {list.length === 1 ? "task" : "tasks"} done
          </small>
          <div className="segments" aria-hidden="true">
            {list.length <= 12 ? (
              list.map((t, i) => (
                <i key={t.id} className={i < done.length ? "full" : ""} />
              ))
            ) : (
              <i
                style={{
                  background:
                    "linear-gradient(to right, var(--accent) " +
                    (done.length / list.length) * 100 +
                    "%, var(--line) 0)",
                }}
              />
            )}
          </div>
          <div className="day-scroll" key="list">
            <ul>{tasks.open.map(row)}</ul>
            {!!done.length && (
              <>
                <h3>Completed</h3>
                <ul>{done.map(row)}</ul>
              </>
            )}
          </div>
          {(habit || goal) && (
            <button
              className="day-context"
              onClick={() => show(habit ? "habit" : "goal")}
            >
              <Icon name={habit ? "habit" : "flag"} />
              <span>
                <b>{habit?.text || goal.text}</b>
                <small>{habit ? caption : "View goal"}</small>
              </span>
              <small>
                {habit && fmt(logged) + " / " + target + " " + habit.unit}
                <Icon name="next" />
              </small>
            </button>
          )}
        </>
      )}
    </>
  );
  return slim ? (
    <dialog
      ref={panel}
      className="day-panel day-sheet"
      aria-label="Today’s tasks"
      onCancel={onHide}
      onClick={(e) => {
        if (
          e.target === e.currentTarget &&
          e.clientY < e.currentTarget.getBoundingClientRect().top
        )
          onHide();
      }}
    >
      {content}
    </dialog>
  ) : (
    <aside
      className="day-panel"
      ref={panel}
      aria-label="Today’s tasks"
      data-visible={visible}
    >
      {content}
    </aside>
  );
}
