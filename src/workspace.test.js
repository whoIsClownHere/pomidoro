import { test, expect } from "vitest";
import {
  context,
  dayKey,
  initial,
  minutes,
  record,
  progress,
  streak,
  offset,
} from "./model";
import {
  initialTimer,
  startTimer,
  pauseTimer,
  tickTimer,
  resetTimer,
  switchMode,
} from "./engine";

const config = {
  durations: { focus: 25, short: 5, long: 15 },
  longBreakEvery: 4,
};
const habit = { kind: "Habit", id: "h", goal: "g", unit: "min", target: 25 };
const task = { id: "a", text: "Read", habit: "h", done: false };
const start = new Date(2026, 11, 12, 23, 50).getTime();
const end = start + 25 * 60000;
const running = startTimer(initialTimer(config), start, context(task, [habit]));

test("a restored session updates every view once on its local completion day", () => {
  const { receipt } = tickTimer(
    JSON.parse(JSON.stringify(running)),
    config,
    end + 1200,
  ).state;
  const data = record(record(initial, receipt), receipt);
  expect(data.sessions).toHaveLength(1);
  expect(minutes(data.sessions, "goal", "g")).toBe(25);
  expect(progress(habit, dayKey(end), data.sessions)).toBe(25);
  expect(progress(habit, dayKey(start), data.sessions)).toBe(0);
  expect(
    progress({ ...habit, unit: "pages" }, dayKey(end), data.sessions),
  ).toBe(0);
  expect(task.done).toBe(false);
});
test("pause and mode changes preserve attribution", () => {
  const paused = pauseTimer(running, start + 5000);
  const parked = switchMode(paused, config, "short", start + 5000);
  const resumed = startTimer(
    switchMode(parked, config, "focus", start + 9000),
    start + 9000,
    { task: "b" },
  );
  expect(tickTimer(resumed, config, end + 4000).state.receipt.task).toBe("a");
});
test("reset and breaks have no focus credit", () => {
  expect(resetTimer(running, config).receipt).toBeUndefined();
  expect(
    tickTimer(
      startTimer(
        switchMode(initialTimer(config), config, "short", start),
        start,
      ),
      config,
      end,
    ).state.receipt,
  ).toBeUndefined();
});
test("auto-start keeps a receipt across the following break", () => {
  const cfg = { ...config, autoStartNext: true };
  const next = tickTimer(running, cfg, end).state;
  expect(next.mode).toBe("short");
  expect(tickTimer(next, cfg, end + 300000).state.receipt).toEqual(
    next.receipt,
  );
});
test("an unfinished day does not end a streak early", () => {
  const today = dayKey(start);
  const yesterday = offset(today, -1);
  expect(streak({ ...habit, log: { [yesterday]: 25 } }, today, [])).toBe(1);
});

import {
  weekOf,
  isDue,
  reviseHabit,
  ruleAt,
  planSummary,
  dueToday,
  toggleTask,
  reschedule,
  unlink,
} from "./model";
import { backup, readBackup, restore, workspaceKey, tasksKey } from "./backup";

test("weeks run Monday to Sunday across year boundaries", () => {
  expect(weekOf("2027-01-01")).toEqual([
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
});
test("tomorrow stays out of focus and overdue work stays visible until completed", () => {
  const scheduled = {
    ...task,
    date: "2026-12-11",
    estimate: "60",
    time: "11:30",
  };
  const [moved] = reschedule([scheduled], task.id, "2026-12-13");
  expect(moved.time).toBe("11:30");
  expect(dueToday(moved, "2026-12-12")).toBe(false);
  expect(dueToday(scheduled, "2026-12-12")).toBe(true);
  const finished = toggleTask(scheduled, "2026-12-12");
  expect(dueToday(finished, "2026-12-12")).toBe(true);
  expect(dueToday(finished, "2026-12-13")).toBe(false);
  expect(dueToday(toggleTask(finished, "2026-12-13"), "2026-12-13")).toBe(true);
  expect(
    planSummary(
      [finished, moved],
      [{ date: scheduled.date, ms: 1500000 }],
      scheduled.date,
    ),
  ).toEqual({ count: 1, done: 1, actual: 25, planned: 60 });
});
test("weekday streak skips a weekend and preserves the prior target", () => {
  const monday = "2026-12-14";
  const original = reviseHabit(
    null,
    { ...habit, days: [0, 1, 2, 3, 4], log: { "2026-12-11": 25 } },
    "2026-12-11",
  );
  const changed = reviseHabit(original, { ...original, target: 60 }, monday);
  expect(ruleAt(changed, "2026-12-11").target).toBe(25);
  expect(ruleAt(changed, monday).target).toBe(60);
  expect(isDue(changed, "2026-12-13")).toBe(false);
  expect(isDue(changed, "2026-12-10")).toBe(false);
  expect(streak(changed, monday, [])).toBe(1);
  expect(streak(changed, "2026-12-15", [])).toBe(0);
});
test("v1 daily habits retain past values when a new schedule starts", () => {
  const changed = reviseHabit(
    habit,
    { ...habit, target: 100, days: [2] },
    "2026-12-14",
  );
  expect(isDue(changed, "2026-12-13")).toBe(true);
  expect(isDue(changed, "2026-12-14")).toBe(false);
  expect(ruleAt(changed, "2026-12-13").target).toBe(25);
});
test("removing a habit keeps its tasks and goal association", () => {
  const result = unlink([habit], [task], habit);
  expect(result.tasks[0]).toMatchObject({ goal: "g", habit: "", id: "a" });
  expect(result.items).toHaveLength(0);
});
test("validated backups preserve links and reject invalid schedules", () => {
  const data = { ...initial, items: [{ ...habit, text: "Study", days: [0] }] };
  expect(readBackup(backup(data, [task]))).toEqual({ data, tasks: [task] });
  expect(() =>
    readBackup(
      backup({ ...data, items: [{ ...data.items[0], days: [9] }] }, [task]),
    ),
  ).toThrow();
  expect(() => readBackup(backup(data, [task, task]))).toThrow();
});
test("storage quota failures restore previous workspace", () => {
  const values = new Map([
    [workspaceKey, "before"],
    [tasksKey, "previous tasks"],
  ]);
  const storage = {
    getItem: (k) => values.get(k),
    setItem: (k, v) => {
      if (k === tasksKey) throw Error("Quota");
      values.set(k, v);
    },
  };
  expect(() => restore(storage, { data: initial, tasks: [] })).toThrow("Quota");
  expect(values.get(workspaceKey)).toBe("before");
  expect(values.get(tasksKey)).toBe("previous tasks");
});

test("changing defaults mid-session only affects future work", () => {
  const changed = {
    ...config,
    durations: { ...config.durations, focus: 40 },
    autoStartNext: true,
  };
  const result = tickTimer(running, changed, end).state;
  expect(result.receipt.ms).toBe(25 * 60000);
  const next = tickTimer(result, changed, end + 300000).state;
  expect(next.focusMs).toBe(40 * 60000);
});
test("a completed break restores parked focus with its original link and remaining time", () => {
  const parked = switchMode(running, config, "short", start + 60000);
  const rest = startTimer(parked, start + 60000);
  const back = tickTimer(rest, config, start + 360000).state;
  expect(back.status).toBe("paused");
  expect(back.remainingMs).toBe(24 * 60000);
  const next = startTimer(back, start + 360000, { task: "unrelated" });
  expect(tickTimer(next, config, next.endAt).state.receipt).toMatchObject({
    task: "a",
    ms: 25 * 60000,
  });
});

test("invalid calendar entries and non-numeric estimates are rejected", () => {
  for (const patch of [
    { date: "2026-02-31" },
    { time: "25:20" },
    { estimate: [5] },
  ]) {
    expect(() =>
      readBackup(backup(initial, [{ id: "1", text: "Learn", ...patch }])),
    ).toThrow();
  }
});
test("import cannot replace a temporarily parked session", () => {
  const store = {
    getItem: () => JSON.stringify({ status: "idle", saved: { focus: 60000 } }),
  };
  expect(() => restore(store, { data: initial, tasks: [] })).toThrow(
    "Timer active",
  );
});
