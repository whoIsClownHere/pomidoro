import { expect, test } from "vitest";
import { blocksFor, datesFor, expandTask, forecast } from "./schedule";
import { offset } from "./model";
import { checkRevision, derive, saltForWorkspace, seal, unseal } from "./cloud";
import { backup, readBackup } from "./backup";
import { initial } from "./model";

const date = "2026-12-11";
test("weekday and weekly repeats cross weekends and year boundaries", () => {
  expect(datesFor(date, "weekdays", "2026-12-15")).toEqual([
    date,
    "2026-12-14",
    "2026-12-15",
  ]);
  expect(datesFor("2026-12-25", "weekly", "2027-01-08")).toEqual([
    "2026-12-25",
    "2027-01-01",
    "2027-01-08",
  ]);
  expect(datesFor(date, "daily", offset(date, 89))).toHaveLength(90);
  expect(datesFor(date, "daily", offset(date, 90))).toHaveLength(0);
});
test("a series keeps independent tasks and milestone links after a backup", () => {
  let n = 0;
  const rows = expandTask(
    {
      text: "Review",
      date,
      repeat: "daily",
      until: offset(date, 2),
      goal: "goal",
      step: "step",
      habit: "habit",
    },
    () => String(++n),
  );
  rows[0].done = true;
  const { tasks } = readBackup(backup(initial, rows));
  expect(tasks[1]).toMatchObject({
    done: false,
    goal: "goal",
    step: "step",
    habit: "habit",
    series: rows[0].series,
  });
  expect(tasks[2].id).not.toBe(tasks[1].id);
});
test("a block touching another endpoint is free and overlapping blocks share lanes", () => {
  const blocks = blocksFor(
    ["09:00", "09:30", "10:00", "11:00"].map((time) => ({
      date,
      time,
      estimate: "60",
    })),
    date,
  );
  expect(blocks.map((b) => b.lane)).toEqual([0, 1, 0, 0]);
  expect(blocks.map((b) => b.width)).toEqual([2, 2, 2, 1]);
  expect(blocks.map((b) => b.conflict)).toEqual([true, true, true, false]);
});
test("forecasts require two recent completions, prioritize milestones and respect the deadline", () => {
  const done = { done: true, completedOn: date };
  const old = { done: true, completedOn: offset(date, -28) };
  const tasks = [done, done, {}];
  expect(
    forecast({ steps: [done, old, {}] }, tasks, date).date,
  ).toBeUndefined();
  expect(forecast({ date: offset(date, 13) }, tasks, date)).toMatchObject({
    unit: "tasks",
    date: offset(date, 14),
    status: "Behind schedule",
  });
  expect(
    forecast({ steps: tasks, date: offset(date, 14) }, [], date).status,
  ).toBe("On track");
  expect(forecast({ done: true }, tasks, date).status).toBe("Achieved");
});
test("a stale device cannot overwrite an unseen revision", () => {
  expect(() => checkRevision(undefined, null)).not.toThrow();
  expect(() => checkRevision({ version: "new" }, "old")).toThrow();
  expect(() => checkRevision(null, "old")).toThrow();
  expect(() => checkRevision({ bad: true }, null)).toThrow();
  expect(() => checkRevision({ version: "current" }, "current")).not.toThrow();
});
test("encrypted sync authenticates owner, revision, and passphrase", async () => {
  const salt = saltForWorkspace();
  const key = await derive("a local test secret", salt);
  const text = backup(initial, [{ id: "t", text: "私人任务 — цель" }]);
  const doc = await seal(text, key, salt, "alice");
  expect(JSON.stringify(doc)).not.toContain("цель");
  expect(await unseal(doc, key, "alice")).toBe(text);
  await expect(unseal(doc, key, "bob")).rejects.toThrow();
  await expect(
    unseal({ ...doc, version: "other" }, key, "alice"),
  ).rejects.toThrow();
  await expect(
    unseal(doc, await derive("wrong", salt), "alice"),
  ).rejects.toThrow();
});
