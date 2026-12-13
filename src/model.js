export function dayKey(at = Date.now()) {
  const date = new Date(at);
  return new Date(+date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function context(item, habits) {
  if (!item) return {};
  const habit =
    item.kind === "Habit" ? item : habits.find((h) => h.id === item.habit);
  return {
    task: item.kind ? undefined : item.id,
    habit: habit?.id,
    goal: item.kind === "Goal" ? item.id : habit?.goal || item.goal,
    name: item.text,
  };
}

export function record(data, receipt) {
  if (!receipt || data.sessions.some((s) => s.at === receipt.at)) return data;
  return {
    ...data,
    sessions: [{ ...receipt, date: dayKey(receipt.at) }, ...data.sessions],
  };
}

export function minutes(sessions, key, id) {
  return (
    sessions.reduce((sum, s) => sum + (!key || s[key] === id ? s.ms : 0), 0) /
    60000
  );
}

export function progress(habit, date, sessions) {
  const manual = habit.log?.[date] || 0;
  return (
    manual +
    (habit.unit === "min"
      ? minutes(
          sessions.filter((s) => s.date === date),
          "habit",
          habit.id,
        )
      : 0)
  );
}

export const layouts = ["Tasks", "Habits", "Goals", "Insights"];
export const initial = {
  items: [],
  sessions: [],
  order: layouts,
  hidden: [],
  wide: ["Tasks"],
  home: false,
};

export function offset(date, delta) {
  const value = new Date(date + "T12:00");
  value.setDate(value.getDate() + delta);
  return dayKey(value);
}

export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function weekday(date) {
  return (new Date(date + "T12:00").getDay() + 6) % 7;
}
export function weekOf(date) {
  const monday = offset(date, -weekday(date));
  return weekDays.map((_, i) => offset(monday, i));
}

export function dueToday(task, today) {
  return task.done
    ? task.completedOn === today || (!task.completedOn && task.date === today)
    : !task.date || task.date <= today;
}

export function toggleTask(task, date) {
  return {
    ...task,
    done: !task.done,
    completedOn: task.done ? undefined : date,
  };
}

export function reschedule(tasks, id, date) {
  return tasks.map((t) =>
    t.id !== id ? t : { ...t, date, time: date ? t.time : "" },
  );
}

export function planSummary(tasks, sessions, date) {
  const scheduled = tasks.filter((t) => t.date === date);
  return {
    count: scheduled.length,
    done: scheduled.filter((t) => t.done).length,
    planned: scheduled.reduce((n, t) => n + Number(t.estimate || 0), 0),
    actual: minutes(sessions, "date", date),
  };
}

export function ruleAt(h, date) {
  return h.rules?.findLast((r) => r.from <= date) || h;
}
export function isDue(h, date) {
  const { days } = ruleAt(h, date);
  return (
    (!h.created || date >= h.created) && (!days || days.includes(weekday(date)))
  );
}

// Retain the previous targets and weekdays for past dates, even for v1 habits.
export function reviseHabit(previous, entry, today) {
  const rule = { from: today, days: entry.days, target: entry.target };
  const history =
    previous?.rules ||
    (previous
      ? [{ from: "", target: previous.target, days: previous.days }]
      : []);
  return {
    ...entry,
    created: previous ? previous.created : today,
    rules: [...history.filter((r) => r.from < today), rule],
  };
}

export function streak(h, today, sessions) {
  let count = 0,
    date = today;
  while (!h.created || date >= h.created) {
    const rule = ruleAt(h, date);
    if (rule.days && !rule.days.length) break;
    if (isDue(h, date)) {
      if (rule.target > 0 && progress(h, date, sessions) >= rule.target)
        count++;
      else if (date !== today) break;
    }
    date = offset(date, -1);
  }
  return count;
}

export function unlink(items, tasks, entry) {
  const clean = (i) => {
    if (entry.kind === "Goal" && i.goal === entry.id)
      return { ...i, goal: "", step: "" };
    if (entry.kind === "Habit" && i.habit === entry.id)
      return { ...i, habit: "", goal: entry.goal || i.goal };
    return i;
  };
  return {
    items: items.filter((i) => i.id !== entry.id).map(clean),
    tasks: tasks.map(clean),
  };
}
