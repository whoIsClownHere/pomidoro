const modeLabels = {
    focus: "Focus",
    short: "Short break",
    long: "Long break",
  },
  durationMs = (e, t) => Math.round(e.durations[t] * 6e4);
function initialTimer(e) {
  return {
    mode: "focus",
    status: "idle",
    endAt: null,
    remainingMs: durationMs(e, "focus"),
    cycleCount: 0,
    totalCompleted: 0,
    lastFinished: null,
  };
}
function remainingMs(e, t) {
  return e.status === "running" && e.endAt != null
    ? Math.max(0, e.endAt - t)
    : e.remainingMs;
}
function startTimer(e, t, link) {
  if (e.status === "running") return e;
  const n = e.remainingMs > 0 ? e.remainingMs : 0;
  return {
    ...e,
    status: "running",
    endAt: t + n,
    focusMs: e.mode === "focus" && e.status === "idle" ? n : e.focusMs,
    focusLink: e.mode === "focus" && e.status === "idle" ? link : e.focusLink,
    lastFinished: null,
  };
}
function pauseTimer(e, t) {
  return e.status !== "running"
    ? e
    : {
        ...e,
        status: "paused",
        remainingMs: remainingMs(e, t),
        endAt: null,
      };
}
function resetTimer(e, t) {
  return {
    ...e,
    status: "idle",
    endAt: null,
    remainingMs: durationMs(t, e.mode),
    lastFinished: null,
    saved: withoutMode(e.saved, e.mode),
  };
}
function withoutMode(o, k) {
  if (!o || !(k in o)) return o || {};
  const r = {
    ...o,
  };
  return (delete r[k], r);
}
function switchMode(s, c, m, now) {
  let v = s.saved || {};
  if (s.status !== "idle") {
    const q = remainingMs(s, now);
    q > 0 &&
      (v = {
        ...v,
        [s.mode]: q,
      });
  }
  const w = v[m];
  v = withoutMode(v, m);
  return w
    ? {
        ...s,
        mode: m,
        status: "paused",
        endAt: null,
        remainingMs: w,
        lastFinished: null,
        view: null,
        saved: v,
      }
    : {
        ...selectMode(s, c, m),
        saved: v,
      };
}
function selectMode(e, t, n) {
  return {
    ...e,
    mode: n,
    status: "idle",
    endAt: null,
    remainingMs: durationMs(t, n),
    lastFinished: null,
    view: null,
  };
}
function nextMode(e, t) {
  return e.mode !== "focus"
    ? "focus"
    : (e.cycleCount + 1) % t.longBreakEvery === 0
      ? "long"
      : "short";
}
function finishTimer(e, t, n) {
  const r = nextMode(e, t),
    l = e.mode === "focus";
  let s = l ? e.cycleCount + 1 : e.cycleCount;
  e.mode === "long" && (s = 0);
  const parked = e.saved?.[r];
  const i = {
    ...e,
    mode: r,
    status: parked ? "paused" : "idle",
    endAt: null,
    remainingMs: parked || durationMs(t, r),
    cycleCount: s,
    receipt: l
      ? { ...e.focusLink, at: e.endAt, ms: e.focusMs ?? durationMs(t, "focus") }
      : e.receipt,
    totalCompleted: l ? e.totalCompleted + 1 : e.totalCompleted,
    lastFinished: {
      mode: e.mode,
      at: n,
    },
    view: null,
    saved: withoutMode(e.saved, r),
  };
  if (!t.autoStartNext || n - (e.endAt ?? n) > 5e3) return i;
  const u = e.endAt ?? n;
  return {
    ...i,
    status: "running",
    focusMs: !l && !parked ? i.remainingMs : e.focusMs,
    endAt: u + i.remainingMs,
    lastFinished: null,
  };
}
function tickTimer(e, t, n) {
  let r = e,
    l = 0;
  for (; r.status === "running" && r.endAt != null && r.endAt <= n && l < 20;)
    ((r = finishTimer(r, t, n)), l++);
  return {
    state: r,
    finished: l,
  };
}
function formatClock(e) {
  const t = Math.ceil(e / 1e3),
    n = Math.floor(t / 60),
    r = t % 60;
  return `${String(n).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}
export {
  modeLabels,
  durationMs,
  initialTimer,
  remainingMs,
  startTimer,
  pauseTimer,
  resetTimer,
  withoutMode,
  switchMode,
  selectMode,
  nextMode,
  finishTimer,
  tickTimer,
  formatClock,
};
