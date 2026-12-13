import { layouts } from "./model";

export const workspaceKey = "pomodoro-classic:desk:v1";
export const tasksKey = "pomodoro-classic:v1:tasks";
const timerKey = "pomodoro-classic:v1";

export function backup(data, tasks) {
  return JSON.stringify(
    { format: "pomidoro-workspace-1", data, tasks },
    null,
    2,
  );
}

const string = (v) => typeof v === "string";
const nonnegative = (v) => Number.isFinite(v) && v >= 0;
const date = (v) =>
  string(v) &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const list = (value, check) => Array.isArray(value) && value.every(check);
const weekdays = (days) =>
  days === undefined ||
  (list(days, (v) => Number.isInteger(v) && v >= 0 && v < 7) &&
    days.length > 0);
const rule = (r) =>
  Number.isSafeInteger(r.target) && r.target >= 1 && weekdays(r.days);
const item = (v) =>
  v &&
  string(v.text) &&
  string(v.id) &&
  v.id.length > 0 &&
  (!v.date || date(v.date)) &&
  ["time", "notes", "habit", "goal", "completedOn", "series", "step"].every(
    (key) => v[key] == null || string(v[key]),
  ) &&
  (!v.completedOn || date(v.completedOn)) &&
  (!v.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time)) &&
  (v.done == null || typeof v.done === "boolean") &&
  (!v.estimate ||
    ((string(v.estimate) || typeof v.estimate === "number") &&
      nonnegative(Number(v.estimate))));
const habit = (h) =>
  rule(h) &&
  ["min", "times", "pages"].includes(h.unit) &&
  (!h.created || date(h.created)) &&
  (!h.rules ||
    list(h.rules, (r) => rule(r) && (r.from === "" || date(r.from)))) &&
  (!h.log ||
    Object.entries(h.log).every(([k, v]) => date(k) && nonnegative(v)));
const widgetList = (names) =>
  list(names, (n) => layouts.includes(n)) &&
  new Set(names).size === names.length;

export function readBackup(text) {
  const { format, data, tasks } = JSON.parse(text);
  if (
    format !== "pomidoro-workspace-1" ||
    !data ||
    !widgetList(data.order) ||
    data.order.length !== layouts.length ||
    !widgetList(data.wide) ||
    !widgetList(data.hidden) ||
    !list(tasks, (t) => item(t) && !t.kind) ||
    !list(
      data.items,
      (i) =>
        item(i) &&
        (i.kind === "Habit"
          ? habit(i)
          : i.kind === "Goal" && (!i.steps || list(i.steps, item))),
    ) ||
    !list(
      data.sessions,
      (s) =>
        date(s.date) &&
        nonnegative(s.at) &&
        nonnegative(s.ms) &&
        (!s.name || string(s.name)),
    ) ||
    new Set([...tasks, ...data.items].map((i) => i.id)).size !==
      tasks.length + data.items.length
  )
    throw Error("Invalid Pomidoro backup");
  return { data, tasks };
}

// Commit only after validation and confirmation. Roll back if storage fills up.
export function restore(storage, { data, tasks }) {
  const keys = [workspaceKey, tasksKey, timerKey];
  const before = keys.map((k) => storage.getItem(k));
  const timer = JSON.parse(before[2] || "null");
  if (
    (timer?.status && timer.status !== "idle") ||
    Object.keys(timer?.saved || {}).length
  )
    throw Error("Timer active");
  const next = [JSON.stringify(data), JSON.stringify({ tasks, hidden: false })];
  if (timer)
    next.push(
      JSON.stringify({
        ...timer,
        receipt: null,
        focusLink: null,
        lastFinished: null,
      }),
    );
  let i = 0;
  try {
    for (; i < next.length; i++) storage.setItem(keys[i], next[i]);
  } catch (error) {
    while (i > 0) {
      i--;
      if (before[i] === null) storage.removeItem(keys[i]);
      else storage.setItem(keys[i], before[i]);
    }
    throw error;
  }
}
