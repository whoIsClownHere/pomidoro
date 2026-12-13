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

export function streak(habit, today, sessions) {
  const complete = (date) =>
    habit.target > 0 && progress(habit, date, sessions) >= habit.target;
  let date = complete(today) ? today : offset(today, -1);
  let count = 0;
  while (habit.target > 0 && complete(date)) {
    count++;
    date = offset(date, -1);
  }
  return count;
}
