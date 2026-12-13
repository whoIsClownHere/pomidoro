import { useState } from "react";
import { forecast } from "./schedule";
import { minutes, toggleTask } from "./model";

const nice = (date) =>
  new Date(date + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function Step({ step, today, change, remove, create, children }) {
  const [editing, set] = useState(false);
  return (
    <div className="outcome">
      <header>
        <label>
          <input
            type="checkbox"
            checked={!!step.done}
            aria-label={"Achieve " + step.text}
            onChange={() => change(toggleTask(step, today))}
          />
          {step.done ? <s>{step.text}</s> : step.text}
        </label>
        <button onClick={() => set(!editing)}>
          {editing ? "Cancel" : "Edit"}
        </button>
      </header>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const values = Object.fromEntries(new FormData(e.currentTarget));
            if (values.text.trim()) {
              change({ ...step, ...values, text: values.text.trim() });
              set(false);
            }
          }}
        >
          <label>
            Milestone
            <input name="text" required defaultValue={step.text} />
          </label>
          <label>
            Due
            <input name="date" type="date" defaultValue={step.date} />
          </label>
          <label>
            Notes
            <textarea name="notes" defaultValue={step.notes} />
          </label>
          <header>
            <button type="button" onClick={remove}>
              Remove
            </button>
            <button className="solid">Save milestone</button>
          </header>
        </form>
      ) : (
        <>
          {step.done && step.completedOn ? (
            <small>Completed {nice(step.completedOn)}</small>
          ) : (
            step.date && (
              <small className={step.date < today && !step.done ? "late" : ""}>
                Due {nice(step.date)}
              </small>
            )
          )}
          {step.notes && <p className="notes">{step.notes}</p>}
          {children}
          <button onClick={create}>+ Linked task</button>
        </>
      )}
    </div>
  );
}

export function GoalPlan({
  goal,
  save,
  edit,
  tasks,
  taskRow,
  habits,
  habitRow,
  today,
  sessions,
  detach,
}) {
  const steps = goal.steps || [];
  const [text, set] = useState("");
  const prediction = forecast(goal, tasks, today);
  const work = sessions.filter((s) => s.goal === goal.id);
  const other = tasks.filter((t) => !steps.some((s) => s.id === t.step));
  const update = (steps) => save({ ...goal, steps });
  return (
    <div className="related">
      {goal.notes && <p className="notes">{goal.notes}</p>}
      <div className="outlook">
        <small>
          {prediction.unit ? "28-day pace · " + prediction.unit : "Progress"}
        </small>
        <b>
          {prediction.date ? nice(prediction.date) + " · " : ""}
          {prediction.status}
        </b>
        {prediction.date && (
          <small>
            {prediction.count} completed in the last 28 days · {prediction.left}{" "}
            remaining. Assumes equal effort.
          </small>
        )}
      </div>
      <label>
        <input
          type="checkbox"
          checked={!!goal.done}
          onChange={() => save(toggleTask(goal, today))}
        />{" "}
        Goal achieved
      </label>
      <h3>Milestones</h3>
      {steps.map((step) => (
        <Step
          key={step.id}
          step={step}
          today={today}
          change={(next) =>
            update(steps.map((s) => (s.id === step.id ? next : s)))
          }
          create={() => edit({ goal: goal.id, step: step.id })}
          remove={() => {
            if (confirm("Remove this milestone and keep its tasks?")) {
              detach(step.id);
              update(steps.filter((s) => s.id !== step.id));
            }
          }}
        >
          {tasks.filter((t) => t.step === step.id).map(taskRow)}
        </Step>
      ))}
      <form
        className="quick"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) {
            update([...steps, { text: text.trim(), id: crypto.randomUUID() }]);
            set("");
          }
        }}
      >
        <input
          aria-label="New milestone"
          placeholder="Next measurable result"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <button disabled={!text.trim()}>Add</button>
      </form>
      <h3>Other tasks</h3>
      {other.map(taskRow)}
      <button onClick={() => edit({ goal: goal.id })}>+ Task</button>
      <h3>Habits</h3>
      {habits.filter((h) => h.goal === goal.id).map(habitRow)}
      <button onClick={() => edit({ kind: "Habit", goal: goal.id })}>
        + Habit
      </button>
      {work.length > 0 && (
        <details>
          <summary>
            {work.length} sessions · {Math.round(minutes(work))} min
          </summary>
          {work.map((s) => (
            <div key={s.at} className="row">
              <small>{nice(s.date)}</small>
              <span className="grow">{s.name || "Focus"}</span>
              <b>{Math.round(s.ms / 60000)} min</b>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
