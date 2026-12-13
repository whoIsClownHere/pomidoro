import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const at = new Date("2026-12-14T15:00:00Z");
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first();
const click = (p, name) => button(p, name).click({ timeout: 8000 });
const field = (p, name) => p.getByLabel(name, { exact: true }).first();
async function advance(p, n) {
  await p.clock.setFixedTime(new Date(+at + n * 60000));
  await p.waitForTimeout(375);
}
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (error) => {
    throw error;
  });
  await p.clock.setFixedTime(at);
  await p.goto("/");
  await expect(button(p, "Start")).toBeVisible();
});
async function quick(p, name) {
  await field(p, "Quick task").fill(name);
  await field(p, "Quick task").press("Enter");
}
async function create(p, kind, name, setup = async () => {}) {
  await click(p, "+ " + kind);
  await field(p, "Name").fill(name);
  await setup();
  await click(p, "Save");
}
async function connect(p) {
  await click(p, "Open workspace");
  await create(p, "Goal", "Power trading");
  await click(p, "Goals");
  await field(p, "New milestone").fill("Fit baseline");
  await field(p, "New milestone").press("Enter");
  await click(p, "Today");
  await create(p, "Habit", "Research", async () => {
    await field(p, "Daily target").fill("60");
    await p
      .locator("form select")
      .last()
      .selectOption({ label: "Power trading" });
  });
  await create(p, "Task", "Backtest model", async () => {
    await p.locator("form select").first().selectOption({ label: "Research" });
    await field(p, "Milestone").selectOption({ label: "Fit baseline" });
    await field(p, "Estimated minutes").fill("50");
  });
  await click(p, "Back to timer");
}
test("linked task → habit → goal, Zen, reload, pause, manual finish and history", async ({
  page: p,
}) => {
  await connect(p);
  await expect(p.locator(".day-context")).toContainText("25 min after");
  await p.locator(".day-context").click();
  await click(p, "Power trading");
  await expect(p.locator(".day-detail")).toContainText("Fit baseline");
  await click(p, "Start 25 min");
  await advance(p, 5);
  await p.reload();
  await expect(button(p, "Pause")).toBeVisible();
  await expect(p.locator(".day-panel")).toBeHidden();
  await expect(p).toHaveTitle(/20:00/);
  await click(p, "Pause");
  await advance(p, 6);
  await expect(p).toHaveTitle(/20:00/);
  await click(p, "Resume");
  await advance(p, 26.01);
  await expect(p.locator(".day-context")).toContainText("25 / 60 min");
  await expect(p.locator(".day-total")).toContainText("0 of 1");
  await click(p, "Finish task");
  await expect(p.locator(".day-total")).toContainText("1 of 1");
  await click(p, "Undo");
  await click(p, "Finish task");
  await p.reload();
  await click(p, "Open workspace");
  await click(p, "Insights");
  await expect(p.locator(".desk")).toContainText("1 session today");
  await click(p, "Power trading");
  await expect(p.locator(".desk")).toContainText("1 of 1 task done");
  await field(p, "Achieve Fit baseline").check();
  await expect(p.locator(".desk")).toContainText("1 of 1 milestone");
});
test("planner rejects an overnight block, generates repeats and moves one task", async ({
  page: p,
}) => {
  await click(p, "Open workspace");
  await click(p, "Planner");
  await create(p, "Task", "Practice", async () => {
    await field(p, "Start time").fill("23:50");
    await expect(button(p, "Save")).toBeDisabled();
    await field(p, "Start time").fill("15:00");
    await field(p, "Repeat").selectOption("daily");
    await field(p, "Through").fill("2026-12-16");
  });
  await click(p, "Move Practice to next day");
  await click(p, "2026-12-15");
  await expect(
    p.getByRole("button", { name: "Move Practice to next day" }),
  ).toHaveCount(2);
  await click(p, "2026-12-16");
  await expect(
    p.getByRole("button", { name: "Move Practice to next day" }),
  ).toHaveCount(1);
});
test("phone task sheet, selection, completion, keyboard escape, saved across reload", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 760 });
  await click(p, "Open workspace");
  await quick(p, "First");
  await quick(p, "Second");
  await click(p, "Back to timer");
  const show = () => p.locator(".tasks-cta button").click();
  await show();
  await click(p, "Second");
  await expect(p.locator(".day-sheet")).toBeHidden();
  await show();
  await click(p, "Complete Second");
  await expect(p.locator(".day-total")).toContainText("1 of 2");
  await p.keyboard.press("Escape");
  await p.reload();
  await show();
  await expect(button(p, "Reopen Second")).toBeVisible();
  await expect(p.locator(".day-sheet")).toHaveJSProperty("open", true);
});
test("JSON round trip, malformed backup recovery and offline editing", async ({
  page: p,
}) => {
  await p.context().setOffline(true);
  await click(p, "Open workspace");
  await quick(p, "Keep me");
  await click(p, "Cloud");
  const download = p.waitForEvent("download");
  await click(p, "Export JSON");
  const file = await (await download).path();
  await field(p, "Backup file").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(p.getByRole("alert")).toContainText("No changes");
  await click(p, "Today");
  await quick(p, "Temporary");
  await click(p, "Cloud");
  await field(p, "Backup file").setInputFiles(file);
  await p.context().setOffline(false);
  await Promise.all([p.waitForEvent("load"), click(p, "Replace workspace")]);
  await expect(p.locator(".day-panel")).toContainText("Keep me");
  await expect(p.locator(".day-panel")).not.toContainText("Temporary");
});
test("keyboard shortcuts respect input and reduced motion", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.keyboard.press("Space");
  await expect(button(p, "Pause")).toBeVisible();
  await advance(p, 2);
  await p.keyboard.press("Space");
  await expect(button(p, "Resume")).toBeVisible();
  await p.keyboard.press("r");
  await expect(button(p, "Start")).toBeVisible();
  await click(p, "Open workspace");
  await field(p, "Quick task").pressSequentially("r t 123");
  await expect(field(p, "Quick task")).toHaveValue("r t 123");
  await p.keyboard.press("Escape");
  await expect(button(p, "Start")).toBeVisible();
});
test("WCAG A/AA automated checks on populated workspace and timer", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await connect(p);
  const issues = [];
  for (const name of [
    "timer",
    "Today",
    "Planner",
    "Habits",
    "Goals",
    "Insights",
    "Cloud",
  ]) {
    if (name === "Today") await click(p, "Open workspace");
    else if (name !== "timer") await click(p, name);
    await p.waitForTimeout(350);
    const result = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of result.violations)
      issues.push([
        name,
        v.id,
        v.nodes
          .slice(0, 5)
          .map((n) => n.target.join() + n.failureSummary.slice(0, 128)),
      ]);
  }
  expect(issues).toEqual([]);
});

test("a quick draft can be scheduled without retyping it", async ({
  page: p,
}) => {
  await p.locator(".tasks-cta button").click();
  await field(p, "New task").fill("Study");
  await click(p, "Add a date, habit or goal");
  await expect(field(p, "Name")).toHaveValue("Study");
  await field(p, "Plan for").fill("2026-12-15");
  await click(p, "Save");
  await click(p, "Planner");
  await click(p, "2026-12-15");
  await expect(button(p, "Study")).toBeVisible();
});
