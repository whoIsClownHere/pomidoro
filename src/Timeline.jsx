import { useState } from "react";
import { datesFor, blocksFor, startOf, timeAt } from "./schedule";
import { offset } from "./model";

export function Recurrence({ draft, change, stop }) {
  const { date, repeat, until, series } = draft;
  if (series)
    return (
      <div className="repeat-panel">
        <small>
          Editing one occurrence. Completed tasks and prior dates are kept.
        </small>
        <button type="button" onClick={() => stop(draft)}>
          Stop future repeats
        </button>
      </div>
    );
  if (draft.id || !date) return null;
  const dates = datesFor(date, repeat, until);
  return (
    <div className="repeat-panel">
      <div className="row">
        <label>
          Repeat
          <select
            aria-label="Repeat"
            value={repeat || ""}
            onChange={(e) =>
              change({
                ...draft,
                repeat: e.target.value,
                until: until || offset(date, 27),
              })
            }
          >
            <option value="">Once</option>
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
          </select>
        </label>
        {repeat && (
          <label>
            Through
            <input
              type="date"
              required
              min={date}
              max={offset(date, 89)}
              value={until || ""}
              onChange={(e) => change({ ...draft, until: e.target.value })}
            />
          </label>
        )}
      </div>
      {repeat && (
        <small>
          {dates.length
            ? dates.length + " separate tasks, including the first day."
            : "Choose an end within 90 days."}
        </small>
      )}
    </div>
  );
}

export function Timeline({ date, tasks, edit, save, play }) {
  const [showAll, full] = useState(false);
  const [over, hover] = useState(null);
  const blocks = blocksFor(tasks, date);
  const first = showAll
    ? 0
    : Math.min(8, ...blocks.map((b) => Math.floor(b.start / 60)));
  const last = showAll
    ? 24
    : Math.max(20, ...blocks.map((b) => Math.ceil(b.end / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const conflicts = blocks.filter((b) => b.conflict);
  function drop(e, hour) {
    e.preventDefault();
    hover(null);
    const task = tasks.find(
      (t) => t.id === e.dataTransfer.getData("application/x-task"),
    );
    if (!task) return;
    const start =
      hour * 60 +
      Math.min(
        3,
        Math.max(
          0,
          Math.floor(
            (e.clientY - e.currentTarget.getBoundingClientRect().top) / 16,
          ),
        ),
      ) *
        15;
    if (start + Number(task.estimate || 25) > 1440) {
      edit({ ...task, time: timeAt(start), date });
      return;
    }
    save({
      ...task,
      time: timeAt(start),
      estimate: task.estimate || "25",
      date,
    });
  }
  return (
    <section className="timeline">
      <header>
        <h2>Schedule</h2>
        <button onClick={() => full(!showAll)}>
          {showAll ? "Daytime" : "24 hours"}
        </button>
      </header>
      <small>Pick an hour to plan a task. Drag to move in 15 min steps.</small>
      {conflicts.length > 0 && (
        <p className="clash" role="status">
          Overlap · {conflicts.map((b) => b.task.text).join(" / ")}
        </p>
      )}
      <div className="hour-grid">
        {hours.map((h) => (
          <button
            key={h}
            className={over === h ? "slot over" : "slot"}
            aria-label={"Plan at " + timeAt(h * 60)}
            onClick={() => edit({ time: timeAt(h * 60), date, estimate: "60" })}
            onDragOver={(e) => {
              e.preventDefault();
              hover(h);
            }}
            onDragLeave={() => hover(null)}
            onDrop={(e) => drop(e, h)}
          >
            {timeAt(h * 60)}
          </button>
        ))}
        <div className="blocks">
          {blocks.map(({ task: t, start, end, lane, width, conflict }) => (
            <div
              key={t.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("application/x-task", t.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              className={
                "block " +
                (t.done ? "complete " : "") +
                (conflict ? "overlap " : "") +
                (end - start < 45 ? "short" : "")
              }
              style={{
                top: ((start - first * 60) * 64) / 60,
                height: Math.max(14, ((end - start) * 64) / 60 - 2),
                left: (100 * lane) / width + "%",
                width: 100 / width + "%",
              }}
            >
              <button
                className="block-label"
                title={t.text + " · " + t.time + "–" + timeAt(end)}
                onClick={() => edit(t)}
              >
                <b>
                  {t.done ? "✓ " : ""}
                  {t.text}
                </b>
                <span>
                  {t.time}–{timeAt(end)}
                </span>
              </button>
              {!t.done && end - start >= 32 && width < 3 && play(t)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function validTime(draft) {
  return (
    draft.kind ||
    !draft.time ||
    !draft.date ||
    startOf(draft.time) + Number(draft.estimate || 25) <= 1440
  );
}
