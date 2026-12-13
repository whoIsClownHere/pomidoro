import { offset, weekday } from "./model";

export const timeAt = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export function startOf(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// The first selected date always counts. Future occurrences are independent tasks.
export function datesFor(date, repeat, until) {
  if (!repeat || !date) return [date];
  if (!until || until < date || until > offset(date, 89)) return [];
  const dates = [date];
  for (let d = offset(date, 1); d <= until; d = offset(d, 1)) {
    if (
      repeat === "daily" ||
      (repeat === "weekdays" && weekday(d) < 5) ||
      (repeat === "weekly" && weekday(d) === weekday(date))
    )
      dates.push(d);
  }
  return dates;
}

export function expandTask(
  { repeat, until, ...task },
  uid = () => crypto.randomUUID(),
) {
  const dates = datesFor(task.date, repeat, until);
  const series = dates.length > 1 ? uid() : undefined;
  return dates.map((date) => ({
    ...task,
    date,
    id: uid(),
    series,
    done: false,
  }));
}

export function blocksFor(tasks, date) {
  const list = tasks
    .filter((t) => t.date === date && t.time)
    .map((task) => {
      const start = startOf(task.time);
      return {
        task,
        start,
        end: Math.min(1440, start + Number(task.estimate || 25)),
        conflict: false,
      };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);
  // Allocate a lane to every concurrent block and share width within each group.
  let group = [],
    ends = [];
  for (const block of list) {
    if (!ends.some((e) => e > block.start)) {
      group = [];
      ends = [];
    }
    const free = ends.findIndex((end) => end <= block.start);
    block.lane = free < 0 ? ends.length : free;
    ends[block.lane] = block.end;
    for (const other of group)
      if (other.end > block.start) other.conflict = block.conflict = true;
    group.push(block);
    for (const item of group) item.width = ends.length;
  }
  return list;
}

export function forecast(goal, tasks, today) {
  if (goal.done) return { status: "Achieved" };
  // Prefer outcomes if defined. A task forecast describes only the current backlog.
  const steps = goal.steps?.length ? goal.steps : tasks;
  const unit = goal.steps?.length ? "milestones" : "tasks";
  const left = steps.filter((s) => !s.done).length;
  if (!left)
    return {
      status: steps.length
        ? "Plan complete · review goal"
        : "Add tasks or milestones",
    };
  const recent = steps.filter(
    (s) =>
      s.done && s.completedOn >= offset(today, -27) && s.completedOn <= today,
  );
  if (recent.length < 2)
    return { status: "Need 2 dated completions in 28 days", unit };
  const days = Math.ceil((left * 28) / recent.length);
  const date = offset(today, days);
  return {
    date,
    unit,
    left,
    count: recent.length,
    status: !goal.date
      ? "Projected finish"
      : date > goal.date
        ? "Behind schedule"
        : "On track",
  };
}
