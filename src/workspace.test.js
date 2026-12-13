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
