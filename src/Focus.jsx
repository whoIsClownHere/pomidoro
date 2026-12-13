import * as N from "react";
import * as o from "react/jsx-runtime";
import { createRoot as zc } from "react-dom/client";
import { Workspace, useDesk } from "./Workspace";
import {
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
} from "./engine";
const ou = [
  {
    id: "chimes",
    name: "Wind chimes",
    note: "Airy notes drifting in",
  },
  {
    id: "glow",
    name: "Warm glow",
    note: "A slow, soft swell",
  },
  {
    id: "drops",
    name: "Droplets",
    note: "Water drops in a still pool",
  },
  {
    id: "newyear",
    name: "New Year bells",
    note: "Sleigh bells and a jingle",
  },
  {
    id: "snow",
    name: "Snowflakes",
    note: "Tiny twinkles falling",
  },
  {
    id: "musicbox",
    name: "Music box",
    note: "A short lullaby",
  },
  {
    id: "harp",
    name: "Harp",
    note: "A soft rising sweep",
  },
  {
    id: "marimba",
    name: "Soft marimba",
    note: "Warm wooden notes",
  },
  {
    id: "bowl",
    name: "Singing bowl",
    note: "Long, calm hum",
  },
  {
    id: "birds",
    name: "Birdsong",
    note: "A few light chirps",
  },
  {
    id: "digital",
    name: "Soft digital",
    note: "Two gentle pings",
  },
];
let Ln = null;
function $c() {
  const e = window.AudioContext || window.webkitAudioContext;
  return e
    ? (Ln || (Ln = new e()), Ln.state === "suspended" && Ln.resume(), Ln)
    : null;
}
function uu() {
  $c();
}
function jp(
  e,
  t,
  n,
  { freq: r, at: l, len: s, vol: i, type: u = "sine", attack: a = 0.01, to: c },
) {
  const p = e.createOscillator(),
    d = e.createGain(),
    v = n + l;
  (p.type = u),
    p.frequency.setValueAtTime(r, v),
    c && p.frequency.exponentialRampToValueAtTime(c, v + s * 0.6),
    d.gain.setValueAtTime(1e-4, v),
    d.gain.exponentialRampToValueAtTime(Math.max(i, 2e-4), v + a),
    d.gain.exponentialRampToValueAtTime(1e-4, v + s),
    p.connect(d).connect(t),
    p.start(v),
    p.stop(v + s + 0.05);
}
const auLP = {
  newyear: 9000,
  snow: 8000,
  musicbox: 7000,
};
const au = {
  newyear: () => [
    ...[
      [659.25, 0],
      [659.25, 0.22],
      [659.25, 0.44],
      [659.25, 0.88],
      [659.25, 1.1],
      [659.25, 1.32],
      [783.99, 1.76],
      [523.25, 1.98],
      [587.33, 2.2],
      [659.25, 2.42],
    ].flatMap(([e, t], n) => [
      {
        freq: e,
        at: t,
        len: n === 9 ? 1.6 : 0.7,
        vol: 0.42,
        attack: 0.004,
      },
      {
        freq: e * 2,
        at: t,
        len: 0.4,
        vol: 0.07,
        attack: 0.003,
      },
      {
        freq: e * 3,
        at: t,
        len: 0.15,
        vol: 0.03,
        attack: 0.002,
      },
    ]),
    ...[0, 0.44, 0.88, 1.32, 1.76, 2.2, 2.42].flatMap((e, t) =>
      [2900, 3870, 4650, 5310].map((n, r) => ({
        freq: n * (1 + (t % 3) * 0.012),
        at: e + r * 0.012,
        len: 0.22,
        vol: 0.05,
        attack: 0.002,
      })),
    ),
  ],
  snow: () =>
    [
      [2093, 0],
      [2637.02, 0.28],
      [1567.98, 0.62],
      [3135.96, 0.9],
      [2349.32, 1.3],
      [1760, 1.62],
      [2637.02, 2.05],
    ].flatMap(([e, t]) => [
      {
        freq: e,
        at: t,
        len: 1.7,
        vol: 0.3,
        attack: 0.003,
      },
      {
        freq: e * 4,
        at: t,
        len: 0.2,
        vol: 0.025,
        attack: 0.002,
      },
    ]),
  musicbox: () =>
    [
      [1046.5, 0],
      [1318.51, 0.26],
      [1567.98, 0.52],
      [1318.51, 0.78],
      [1396.91, 1.04],
      [1760, 1.3],
      [1567.98, 1.56],
      [2093, 1.95],
    ].flatMap(([e, t], n) => [
      {
        freq: e,
        at: t,
        len: n === 7 ? 2 : 1.2,
        vol: 0.36,
        attack: 0.003,
      },
      {
        freq: e * 2,
        at: t,
        len: 0.35,
        vol: 0.05,
        attack: 0.002,
      },
    ]),
  harp: () =>
    [261.63, 329.63, 392, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66].map(
      (e, t) => ({
        freq: e,
        at: t * 0.075,
        len: 2.4 - t * 0.08,
        vol: 0.36 - t * 0.02,
        type: "triangle",
        attack: 0.005,
      }),
    ),
  chimes: () =>
    [
      [1318.51, 0],
      [1567.98, 0.24],
      [1046.5, 0.52],
      [1760, 0.82],
      [1318.51, 1.16],
      [2093, 1.52],
    ].flatMap(([e, t], n) => [
      {
        freq: e,
        at: t,
        len: 2.8,
        vol: 0.4 - n * 0.03,
        attack: 0.004,
      },
      {
        freq: e * 2.76,
        at: t,
        len: 0.7,
        vol: 0.05,
        attack: 0.003,
      },
    ]),
  glow: () => [
    {
      freq: 174.61,
      at: 0,
      len: 4,
      vol: 0.3,
      attack: 0.8,
    },
    ...[349.23, 440, 523.25, 659.25, 783.99].map((e, t) => ({
      freq: e,
      at: t * 0.1,
      len: 3.8 - t * 0.1,
      vol: 0.3 - t * 0.03,
      attack: 0.6,
    })),
  ],
  drops: () =>
    [
      [0, 620],
      [0.36, 820],
      [0.66, 540],
      [1.12, 720],
    ].map(([e, t]) => ({
      freq: t,
      to: t * 1.9,
      at: e,
      len: 0.34,
      vol: 0.9,
      attack: 0.006,
    })),
  marimba: () =>
    [
      [523.25, 0],
      [659.25, 0.2],
      [783.99, 0.4],
      [659.25, 0.66],
      [1046.5, 0.94],
    ].flatMap(([e, t]) => [
      {
        freq: e,
        at: t,
        len: 1.1,
        vol: 0.65,
        attack: 0.006,
      },
      {
        freq: e * 4,
        at: t,
        len: 0.06,
        vol: 0.04,
        attack: 0.004,
      },
    ]),
  bowl: () => [
    {
      freq: 220,
      at: 0,
      len: 6.5,
      vol: 0.48,
      attack: 0.03,
    },
    {
      freq: 221.3,
      at: 0,
      len: 6.5,
      vol: 0.38,
      attack: 0.03,
    },
    {
      freq: 220 * 2.76,
      at: 0,
      len: 4.2,
      vol: 0.12,
      attack: 0.03,
    },
    {
      freq: 220 * 5.4,
      at: 0,
      len: 2.2,
      vol: 0.03,
      attack: 0.02,
    },
  ],
  birds: () => [
    ...[0, 0.11, 0.22].map((e) => ({
      freq: 2400,
      to: 3500,
      at: e,
      len: 0.1,
      vol: 0.55,
      attack: 0.012,
    })),
    ...[0.72, 0.83].map((e) => ({
      freq: 2900,
      to: 3300,
      at: e,
      len: 0.09,
      vol: 0.5,
      attack: 0.012,
    })),
    {
      freq: 3100,
      to: 2500,
      at: 1.35,
      len: 0.3,
      vol: 0.42,
      attack: 0.02,
    },
    {
      freq: 2800,
      to: 2300,
      at: 1.7,
      len: 0.34,
      vol: 0.38,
      attack: 0.02,
    },
  ],
  digital: () =>
    [
      [0, 0.85],
      [0.95, 0.55],
    ].flatMap(([e, t]) => [
      {
        freq: 880,
        at: e,
        len: 0.55,
        vol: t,
        type: "triangle",
        attack: 0.006,
      },
      {
        freq: 1318.51,
        at: e + 0.17,
        len: 0.8,
        vol: t * 0.9,
        type: "triangle",
        attack: 0.006,
      },
    ]),
};
let Rv = null;
function Rimp(n) {
  if (Rv && Rv.ctx === n) return Rv.buf;
  const L = Math.floor(n.sampleRate * 2.6),
    b = n.createBuffer(2, L, n.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < L; i++)
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3);
  }
  return (
    (Rv = {
      ctx: n,
      buf: b,
    }),
    b
  );
}
function cu(e, t) {
  const n = $c();
  if (!n || t <= 0) return;
  const r = n.createGain();
  r.gain.value = t * 0.35;
  const f = n.createBiquadFilter();
  (f.type = "lowpass"),
    (f.frequency.value = auLP[e] || 4200),
    (f.Q.value = 0.5),
    r.connect(f);
  const d = n.createGain();
  (d.gain.value = 0.85), f.connect(d).connect(n.destination);
  const v = n.createConvolver();
  v.buffer = Rimp(n);
  const w = n.createGain();
  (w.gain.value = 0.4), f.connect(v), v.connect(w).connect(n.destination);
  const l = n.currentTime + 0.03;
  (au[e] ?? au.chimes)().forEach((s) => jp(n, r, l, s));
}
const Hr = {
    durations: {
      focus: 25,
      short: 5,
      long: 15,
    },
    longBreakEvery: 4,
    autoStartNext: !1,
  },
  Tt = "pomodoro-classic:v1";
function _p0() {
  try {
    const e = JSON.parse(localStorage.getItem(Tt + ":durations") || "null");
    if (e)
      return {
        ...Hr,
        durations: {
          ...Hr.durations,
          ...e,
        },
      };
  } catch {}
  return Hr;
}
function _p() {
  let a = !1,
    f = {};
  try {
    (a = localStorage.getItem(Tt + ":auto") === "true"),
      (f = JSON.parse(localStorage.getItem(Tt + ":flow") || "{}") || {});
  } catch {}
  const L = Math.round(Number(f.longBreakEvery));
  return {
    ..._p0(),
    autoStartNext: a,
    longBreakEvery: L >= 2 && L <= 8 ? L : 4,
    keepRunning: f.keepRunning !== !1,
    zen: f.zen !== !1,
  };
}
function SessCnt() {
  try {
    const x = JSON.parse(sessionStorage.getItem(Tt + ":count") || "null");
    if (x)
      return {
        cycleCount: x.cycleCount | 0,
        totalCompleted: x.totalCompleted | 0,
      };
  } catch {}
  return null;
}
function Cp(e) {
  const q = SessCnt();
  try {
    const t = localStorage.getItem(Tt);
    if (t) {
      const n = {
          ...initialTimer(e),
          ...JSON.parse(t),
          cycleCount: 0,
          totalCompleted: 0,
          ...(q || {}),
        },
        s = tickTimer(n, e, Date.now()).state;
      return q
        ? s
        : {
            ...s,
            cycleCount: 0,
            totalCompleted: 0,
          };
    }
  } catch {}
  return initialTimer(e);
}
function Np() {
  const e = {
    on: localStorage.getItem(Tt + ":muted") !== "1",
    id: "chimes",
    volume: 0.7,
  };
  try {
    const t = JSON.parse(localStorage.getItem(Tt + ":sound") || "null");
    if (t) {
      const n = {
        ...e,
        ...t,
      };
      return ou.some((r) => r.id === n.id)
        ? n
        : {
            ...n,
            id: e.id,
          };
    }
  } catch {}
  return e;
}
function ss(e, t) {
  try {
    localStorage.setItem(e, typeof t == "string" ? t : JSON.stringify(t));
  } catch {}
}
function useTimer(link) {
  const choice = N.useRef(link);
  choice.current = link;
  const [e, t] = N.useState(_p),
    [n, r] = N.useState(() => Cp(e)),
    [l, s] = N.useState(() => Date.now()),
    [i, u] = N.useState(Np),
    a = N.useRef(i);
  a.current = i;
  const c = N.useRef(e);
  (c.current = e),
    N.useEffect(() => {
      if (n.status !== "running") return;
      const g = () => {
        const h = Date.now();
        s(h),
          r((f) => {
            const m = tickTimer(f, c.current, h);
            if (!m.finished) return f;
            const x = a.current;
            if (m.state.mode === "focus" && m.state.status === "running")
              m.state.focusLink = choice.current;
            return x.on && queueMicrotask(() => cu(x.id, x.volume)), m.state;
          });
      };
      g();
      const C = window.setInterval(g, 250);
      return (
        document.addEventListener("visibilitychange", g),
        () => {
          window.clearInterval(C),
            document.removeEventListener("visibilitychange", g);
        }
      );
    }, [n.status]),
    N.useEffect(() => {
      const { cycleCount: x1, totalCompleted: x2, ...R } = n;
      ss(Tt, R);
      try {
        sessionStorage.setItem(
          Tt + ":count",
          JSON.stringify({
            cycleCount: x1,
            totalCompleted: x2,
          }),
        );
      } catch {}
    }, [n]),
    N.useEffect(() => ss(Tt + ":sound", i), [i]),
    N.useEffect(() => ss(Tt + ":durations", e.durations), [e]),
    N.useEffect(() => ss(Tt + ":auto", e.autoStartNext), [e]),
    N.useEffect(
      () =>
        ss(Tt + ":flow", {
          longBreakEvery: e.longBreakEvery,
          keepRunning: e.keepRunning,
          zen: e.zen,
        }),
      [e],
    );
  const p = remainingMs(n, l),
    d = durationMs(e, n.mode),
    v = formatClock(p);
  N.useEffect(() => {
    const g = n.status === "idle" && p === d;
    document.title = g
      ? "Pomodoro"
      : `${v} · ${modeLabels[n.mode]}${n.status === "paused" ? " (paused)" : ""}`;
  }, [v, n.mode, n.status, p, d]);
  const y = N.useCallback((g) => {
      uu();
      const C = Date.now();
      s(C), r((h) => g(h, C));
    }, []),
    k = N.useCallback(
      (g) => {
        const C = {
          ...c.current,
          durations: {
            ...c.current.durations,
            [n.mode]: g / 6e4,
          },
        };
        (c.current = C), t(C), y((h) => selectMode(h, C, h.mode));
      },
      [y, n.mode],
    );
  const SC = (g) => {
    const C = {
      ...c.current,
      ...g,
    };
    (c.current = C), t(C);
  };
  const Bk = {
    ...n,
    cfg: e,
    toggleActive: () =>
      y((g, C) =>
        g.status === "running" ? pauseTimer(g, C) : startTimer(g, C, link),
      ),
    beginFocus: (item) =>
      y((state, now) =>
        startTimer(selectMode(state, c.current, "focus"), now, item),
      ),
    remainingMs: p,
    totalMs: d,
    clock: v,
    progress: Math.min(1, Math.max(0, 1 - p / d)),
    sound: i,
    setSound: (g) =>
      u((C) => ({
        ...C,
        ...g,
      })),
    previewSound: (g, C) => {
      uu(), cu(g, C);
    },
    toggle: () =>
      y((g, C) =>
        g.status === "running" ? pauseTimer(g, C) : startTimer(g, C, link),
      ),
    start: () => y((g, C) => startTimer(g, C, link)),
    reset: () => y((g) => resetTimer(g, c.current)),
    setMode: (g) =>
      y((C, T) =>
        C.mode === g
          ? C.view
            ? {
                ...C,
                view: null,
              }
            : C
          : C.status !== "idle" && c.current.keepRunning
            ? {
                ...C,
                view: g,
              }
            : switchMode(C, c.current, g, T),
      ),
    setTime: k,
    dismiss: () =>
      r((g) => ({
        ...g,
        lastFinished: null,
      })),
    back: () =>
      y((g) => ({
        ...g,
        view: null,
      })),
    setAuto: (g) =>
      SC({
        autoStartNext: g,
      }),
    setCfg: SC,
    setDuration: (m, g) => {
      const C = {
        ...c.current,
        durations: {
          ...c.current.durations,
          [m]: g,
        },
      };
      (c.current = C),
        t(C),
        y((h) =>
          h.mode === m && h.status === "idle"
            ? {
                ...h,
                remainingMs: durationMs(C, m),
              }
            : h,
        );
    },
    next: nextMode(n, e),
    real: {
      mode: n.mode,
      status: n.status,
    },
  };
  const SV = (md) => {
    const o2 = {};
    for (const [x, ms] of Object.entries(n.saved || {}))
      x !== md && ms > 0 && (o2[x] = formatClock(ms));
    return o2;
  };
  const V = n.view && n.view !== n.mode && n.status !== "idle" ? n.view : null;
  if (!V)
    return {
      ...Bk,
      parked: SV(n.mode),
    };
  const D = durationMs(e, V),
    W = (n.saved || {})[V],
    P = W ?? D,
    G = () =>
      y((g, C) =>
        startTimer(
          switchMode(
            {
              ...g,
              view: null,
            },
            c.current,
            V,
            C,
          ),
          C,
          link,
        ),
      );
  return {
    ...Bk,
    mode: V,
    status: W ? "paused" : "idle",
    remainingMs: P,
    totalMs: D,
    clock: formatClock(P),
    progress: Math.min(1, Math.max(0, 1 - P / D)),
    lastFinished: null,
    bg: {
      mode: n.mode,
      status: n.status,
      clock: v,
    },
    parked: SV(V),
    toggle: G,
    start: G,
    reset: () =>
      y((g) => ({
        ...g,
        saved: withoutMode(g.saved, V),
      })),
    setTime: (g) => {
      const C = {
        ...c.current,
        durations: {
          ...c.current.durations,
          [V]: g / 6e4,
        },
      };
      (c.current = C), t(C);
    },
  };
}
const fu = [
    {
      id: "classic",
      name: "Classic",
      description: "Clean, warm and calm. An everyday tool.",
      defaultAccent: "#e04e39",
    },
    {
      id: "panther",
      name: "Black",
      description: "Black and white with heavy type. Pick any button color.",
      defaultAccent: "#f5f5f7",
    },
    {
      id: "hacker",
      name: "Hacker",
      description: "A terminal console with phosphor glow.",
      defaultAccent: "#7dffa8",
    },
    {
      id: "scrapbook",
      name: "Rose Scrapbook",
      description:
        "A pink collage: paper notes, tape, a bow, blossoms and lilies.",
      defaultAccent: "#f4b6c6",
    },
    {
      id: "doodle",
      name: "Blossom Doodle",
      description: "Cherry blossoms and lilies with white doodles.",
      defaultAccent: "#f4b6c6",
    },
  ],
  du = [
    {
      name: "Blush",
      hex: "#f4b6c6",
    },
    {
      name: "Rose",
      hex: "#e98fa8",
    },
    {
      name: "Tomato",
      hex: "#e04e39",
    },
    {
      name: "Orange",
      hex: "#f08c2e",
    },
    {
      name: "Yellow",
      hex: "#f5c542",
    },
    {
      name: "Phosphor",
      hex: "#7dffa8",
    },
    {
      name: "Green",
      hex: "#3f8a6b",
    },
    {
      name: "Cyan",
      hex: "#38b6d8",
    },
    {
      name: "Blue",
      hex: "#3d6f99",
    },
    {
      name: "Violet",
      hex: "#8c6cf0",
    },
    {
      name: "Pink",
      hex: "#e0559a",
    },
    {
      name: "White",
      hex: "#f5f5f7",
    },
  ],
  Fc = "pomodoro-classic:v1:appearance",
  is = {
    theme: "classic",
    accent: {
      classic: null,
      panther: null,
      hacker: null,
      scrapbook: null,
      doodle: null,
    },
    weight: {
      classic: null,
      panther: null,
      hacker: null,
      scrapbook: null,
      doodle: null,
    },
  };
function Lp() {
  try {
    const e = JSON.parse(localStorage.getItem(Fc) || "null");
    if (e)
      return {
        ...is,
        ...e,
        accent: {
          ...is.accent,
          ...e.accent,
        },
        weight: {
          ...is.weight,
          ...e.weight,
        },
      };
  } catch {}
  return is;
}
function useAppearance() {
  const [e, t] = N.useState(Lp);
  return (
    N.useEffect(() => {
      try {
        localStorage.setItem(Fc, JSON.stringify(e));
      } catch {}
    }, [e]),
    {
      ...e,
      setTheme: (n) =>
        t((r) => ({
          ...r,
          theme: n,
        })),
      setAccent: (n) =>
        t((r) => ({
          ...r,
          accent: {
            ...r.accent,
            [r.theme]: n,
          },
        })),
      setWeight: (n) =>
        t((r) => ({
          ...r,
          weight: {
            ...r.weight,
            [r.theme]: n,
          },
        })),
    }
  );
}
function pu(e) {
  const t = parseInt(e.slice(1), 16),
    [n, r, l] = [(t >> 16) & 255, (t >> 8) & 255, t & 255].map((i) => {
      const u = i / 255;
      return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
    });
  return 0.2126 * n + 0.7152 * r + 0.0722 * l > 0.4 ? "#141414" : "#ffffff";
}
function Tp(e, t) {
  return e
    ? (t === "scrapbook" || t === "doodle") && pu(e) === "#141414"
      ? {
          "--accent": e,
        }
      : {
          "--accent": e,
          "--accent-strong": `color-mix(in srgb, ${e} 85%, #000)`,
          "--accent-fg": pu(e),
        }
    : {};
}
const Pp = 5 * 60 * 60;
function hu(e) {
  const t = e
    .trim()
    .replace(/\s+/g, "")
    .match(/^(\d{1,3})(?:[:.](\d{1,2}))?(?:[:.](\d{1,2}))?$/);
  if (!t) return null;
  const [n, r, l] = [t[1], t[2], t[3]].map((i) =>
    i === void 0 ? void 0 : Number(i),
  );
  let s;
  if (l !== void 0) {
    if (r > 59 || l > 59) return null;
    s = n * 3600 + r * 60 + l;
  } else if (r !== void 0) {
    if (r > 59) return null;
    s = n * 60 + r;
  } else s = n * 60;
  return s < 1 || s > Pp ? null : s * 1e3;
}
function Yi({ clock: e, className: t, onSet: n }) {
  const [r, l] = N.useState(!1),
    [s, i] = N.useState(""),
    [u, a] = N.useState(!1),
    c = N.useRef(null),
    p = N.useRef(!1);
  if (
    (N.useEffect(() => {
      var y, k;
      r &&
        ((p.current = !1),
        (y = c.current) == null || y.focus(),
        (k = c.current) == null || k.select());
    }, [r]),
    N.useEffect(() => {
      n || l(!1);
    }, [n]),
    !r || !n)
  )
    return n
      ? o.jsx("button", {
          type: "button",
          className: `${t} time-btn`,
          onClick: () => {
            i(e), a(!1), l(!0);
          },
          title: "Click to change the time",
          "aria-label": `${e}. Change the time`,
          children: e,
        })
      : o.jsx("span", {
          className: `${t} time-btn is-locked`,
          title: "Reset the timer to change its length",
          children: e,
        });
  const d = () => {
      (p.current = !0), l(!1);
    },
    v = () => {
      if (p.current) return;
      const y = hu(s);
      return y === null ? (a(!0), !1) : (y !== hu(e) && n(y), d(), !0);
    };
  return o.jsxs("span", {
    className: "time-edit",
    children: [
      o.jsx("input", {
        ref: c,
        className: `${t} time-input${u ? " is-error" : ""}`,
        value: s,
        inputMode: "numeric",
        autoComplete: "off",
        spellCheck: !1,
        maxLength: 8,
        style: {
          width: `${Math.max(4, s.length) + 0.4}ch`,
        },
        "aria-label": "New time, for example 25, 45:00 or 1:15:00",
        "aria-invalid": u,
        onChange: (y) => {
          i(y.target.value), a(!1);
        },
        onKeyDown: (y) => {
          y.key === "Enter"
            ? (y.preventDefault(), v())
            : y.key === "Escape" && (y.preventDefault(), d());
        },
        onBlur: () => {
          p.current || (hu(s) === null ? d() : v());
        },
      }),
      o.jsx("span", {
        className: `time-hint${u ? " is-error" : ""}`,
        "aria-live": "polite",
        children: u
          ? "Try 25, 45:00 or 1:15:00"
          : "Enter to set · Esc to cancel",
      }),
    ],
  });
}
const Ic = {
  idle: "ready",
  running: "running",
  paused: "paused",
};
const NXL = {
  focus: "Focus",
  short: "Break",
  long: "Long break",
};
function BB({ bg: e, onBack: t }) {
  return o.jsxs("button", {
    type: "button",
    className: "bg-back",
    onClick: t,
    children: [
      o.jsx("i", {
        "aria-hidden": "true",
      }),
      `${modeLabels[e.mode]} is ${e.status === "paused" ? "paused" : "running"} · ${e.clock} left · `,
      o.jsx("u", {
        children: `Back to ${modeLabels[e.mode].toLowerCase()}`,
      }),
    ],
  });
}
function AC({ status: e, next: t }) {
  return o.jsxs("span", {
    className: "auto-chip",
    children: [
      o.jsx("svg", {
        viewBox: "0 0 24 24",
        "aria-hidden": "true",
        children: o.jsx("path", {
          d: "M20 12a8 8 0 0 1-14.3 4.9M4 12A8 8 0 0 1 18.3 7.1M18.5 3v4.3h-4.3M5.5 21v-4.3h4.3",
        }),
      }),
      e === "running" ? `Auto · ${NXL[t]} next` : "Auto",
    ],
  });
}
function zp({
  mode: e,
  status: t,
  clock: n,
  progress: r,
  onSetTime: l,
  task: s,
  bg: BG,
  onBack: OB,
  auto: AT,
  next: NX,
}) {
  return o.jsxs("div", {
    className: "face",
    children: [
      o.jsx(Yi, {
        className: "digits",
        clock: n,
        onSet: l,
      }),
      o.jsx("div", {
        className: "progress",
        "aria-hidden": "true",
        children: o.jsx("span", {}),
      }),
      o.jsxs("div", {
        className: "meta",
        "aria-hidden": BG ? void 0 : "true",
        children: [
          BG
            ? o.jsx(BB, {
                bg: BG,
                onBack: OB,
              })
            : o.jsxs("span", {
                className: "meta__left",
                children: [
                  s && e === "focus"
                    ? o.jsxs(o.Fragment, {
                        children: [
                          "Now: ",
                          o.jsx("b", {
                            children: s,
                          }),
                        ],
                      })
                    : `${modeLabels[e]} · ${Ic[t]}`,
                  AT && !(s && e === "focus")
                    ? o.jsx(AC, {
                        status: t,
                        next: NX,
                      })
                    : null,
                ],
              }),
          o.jsxs("span", {
            children: [Math.round(r * 100), "%"],
          }),
        ],
      }),
    ],
  });
}
const mu = {
  focus: "focus",
  short: "short_break",
  long: "long_break",
};
function Rp(e, t) {
  return t === "paused"
    ? "PAUSED"
    : t === "running"
      ? e === "focus"
        ? "FOCUS RUNNING"
        : "BREAK RUNNING"
      : e === "focus"
        ? "READY"
        : "BREAK · READY";
}
function Dp({
  mode: e,
  status: t,
  clock: n,
  progress: r,
  totalMs: l,
  cycle: s,
  completed: i,
  onSetTime: u,
  task: a,
  bg: BG,
  onBack: OB,
  auto: AT,
  next: NX,
}) {
  const p = Math.round(r * 28);
  return o.jsxs("div", {
    className: "hk-window",
    children: [
      o.jsxs("div", {
        className: "hk-titlebar",
        "aria-hidden": "true",
        children: [
          o.jsxs("span", {
            className: "hk-dots",
            children: [o.jsx("i", {}), o.jsx("i", {}), o.jsx("i", {})],
          }),
          o.jsxs("span", {
            children: ["pomodoro — tty1 — ", mu[e], ".proc"],
          }),
        ],
      }),
      o.jsxs("div", {
        className: "hk-body",
        children: [
          o.jsxs("div", {
            className: "hk-line hk-dim",
            "aria-hidden": BG ? void 0 : "true",
            children: [
              o.jsx("span", {
                className: "hk-prompt",
                children: "~$",
              }),
              BG
                ? o.jsx("button", {
                    type: "button",
                    className: "hk-cmd hk-back",
                    onClick: OB,
                    children: `fg %1  # ${mu[BG.mode]} ${BG.status === "paused" ? "paused" : "running"} · ${BG.clock} left · back`,
                  })
                : o.jsx("span", {
                    className: "hk-cmd",
                    children:
                      a && e === "focus"
                        ? `pomodoro run --task="${a}"`
                        : `pomodoro run --mode=${mu[e]} --len=${Math.round(l / 6e4)}m`,
                  }),
            ],
          }),
          o.jsxs("div", {
            className: "hk-line",
            "aria-hidden": "true",
            children: [
              o.jsxs("span", {
                className: `hk-badge hk-badge--${t}`,
                children: ["[ ", Ic[t].toUpperCase(), " ]"],
              }),
              o.jsxs("span", {
                className: "hk-status",
                children: [
                  "STATUS: ",
                  Rp(e, t),
                  AT
                    ? t === "running"
                      ? ` · AUTO → ${mu[NX]}`
                      : " · AUTO"
                    : "",
                ],
              }),
            ],
          }),
          o.jsx(Yi, {
            className: "digits hk-digits",
            clock: n,
            onSet: u,
          }),
          o.jsxs("div", {
            className: "hk-line",
            "aria-hidden": "true",
            children: [
              o.jsxs("span", {
                className: "hk-bar",
                children: [
                  "█".repeat(p),
                  o.jsx("span", {
                    className: "hk-dim",
                    children: "░".repeat(28 - p),
                  }),
                ],
              }),
              o.jsxs("span", {
                children: [Math.round(r * 100), "%"],
              }),
            ],
          }),
          o.jsxs("div", {
            className: "hk-line hk-dim",
            "aria-hidden": "true",
            children: [
              "cycle ",
              s,
              " · done ",
              i,
              o.jsx("span", {
                className: "hk-cursor",
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
const vu = [0, 72, 144, 216, 288],
  Op = [0, 60, 120, 180, 240, 300],
  yu = [
    [0, 19],
    [36, 17],
    [72, 20],
    [108, 16],
    [144, 19],
    [180, 17],
    [216, 20],
    [252, 16],
    [288, 19],
    [324, 17],
  ];
function Pl() {
  return o.jsx("svg", {
    width: "0",
    height: "0",
    style: {
      position: "absolute",
    },
    "aria-hidden": "true",
    focusable: "false",
    children: o.jsxs("defs", {
      children: [
        o.jsx("path", {
          id: "rs-petal",
          d: "M0 0 C -16 -6 -22 -30 -12 -40 C -7 -44 -3 -41 0 -37 C 3 -41 7 -44 12 -40 C 22 -30 16 -6 0 0 Z",
        }),
        o.jsx("g", {
          id: "rs-blossom-sil",
          children: vu.map((e) =>
            o.jsx(
              "use",
              {
                href: "#rs-petal",
                transform: `rotate(${e})`,
              },
              e,
            ),
          ),
        }),
        o.jsxs("g", {
          id: "rs-blossom",
          children: [
            o.jsx("use", {
              href: "#rs-blossom-sil",
              fill: "var(--r-200)",
              stroke: "var(--r-300)",
              strokeWidth: "0.8",
            }),
            o.jsx("g", {
              stroke: "var(--r-250)",
              strokeWidth: "0.9",
              children: vu.map((e) =>
                o.jsx(
                  "path",
                  {
                    d: "M0 -6 L 0 -30",
                    transform: `rotate(${e})`,
                  },
                  e,
                ),
              ),
            }),
            o.jsx("circle", {
              r: "15",
              fill: "var(--r-50)",
            }),
            o.jsx("g", {
              stroke: "var(--r-500)",
              strokeWidth: "1",
              strokeLinecap: "round",
              children: yu.map(([e, t]) =>
                o.jsx(
                  "line",
                  {
                    x1: "0",
                    y1: "0",
                    x2: "0",
                    y2: -t,
                    transform: `rotate(${e})`,
                  },
                  e,
                ),
              ),
            }),
            o.jsx("g", {
              fill: "var(--r-600)",
              children: yu.map(([e, t]) =>
                o.jsx(
                  "circle",
                  {
                    cx: "0",
                    cy: -t,
                    r: "1.9",
                    transform: `rotate(${e})`,
                  },
                  e,
                ),
              ),
            }),
            o.jsx("circle", {
              r: "5",
              fill: "var(--r-600)",
            }),
          ],
        }),
        o.jsxs("g", {
          id: "rs-bud",
          children: [
            o.jsx("ellipse", {
              rx: "10",
              ry: "13",
              fill: "var(--r-400)",
            }),
            o.jsx("path", {
              d: "M-6 -6 C -3 -10 3 -10 6 -6",
              fill: "none",
              stroke: "var(--r-200)",
              strokeWidth: "2",
              strokeLinecap: "round",
            }),
          ],
        }),
        o.jsx("path", {
          id: "rs-lpetal",
          d: "M0 0 C -18 -18 -22 -58 -6 -88 C -3 -94 3 -94 6 -88 C 22 -58 18 -18 0 0 Z",
        }),
        o.jsx("g", {
          id: "rs-lily-sil",
          children: Op.map((e) =>
            o.jsx(
              "use",
              {
                href: "#rs-lpetal",
                transform: `rotate(${e})`,
              },
              e,
            ),
          ),
        }),
        o.jsxs("g", {
          id: "rs-lily",
          children: [
            o.jsx("g", {
              transform: "rotate(30) scale(0.92)",
              fill: "var(--r-50)",
              stroke: "var(--r-250)",
              strokeWidth: "1.3",
              children: [0, 120, 240].map((e) =>
                o.jsx(
                  "use",
                  {
                    href: "#rs-lpetal",
                    transform: `rotate(${e})`,
                  },
                  e,
                ),
              ),
            }),
            o.jsx("g", {
              fill: "#ffffff",
              stroke: "var(--r-250)",
              strokeWidth: "1.3",
              children: [0, 120, 240].map((e) =>
                o.jsx(
                  "use",
                  {
                    href: "#rs-lpetal",
                    transform: `rotate(${e})`,
                  },
                  e,
                ),
              ),
            }),
            o.jsx("g", {
              fill: "var(--r-150)",
              children: [0, 120, 240].map((e) =>
                o.jsx(
                  "path",
                  {
                    d: "M0 -8 C -4 -30 -3 -54 0 -68 C 3 -54 4 -30 0 -8 Z",
                    transform: `rotate(${e})`,
                  },
                  e,
                ),
              ),
            }),
            o.jsx("circle", {
              r: "9",
              fill: "var(--r-100)",
            }),
            o.jsxs("g", {
              fill: "none",
              stroke: "var(--r-300)",
              strokeWidth: "1.5",
              strokeLinecap: "round",
              children: [
                o.jsx("path", {
                  d: "M0 0 C 4 -18 10 -34 12 -46",
                }),
                o.jsx("path", {
                  d: "M0 0 C 18 -6 32 -4 42 4",
                }),
                o.jsx("path", {
                  d: "M0 0 C 14 14 18 28 16 40",
                }),
                o.jsx("path", {
                  d: "M0 0 C -6 18 -16 30 -24 36",
                }),
                o.jsx("path", {
                  d: "M0 0 C -18 2 -32 -6 -40 -16",
                }),
                o.jsx("path", {
                  d: "M0 0 C -10 -14 -12 -30 -8 -44",
                }),
              ],
            }),
            o.jsxs("g", {
              fill: "var(--r-700)",
              children: [
                o.jsx("ellipse", {
                  cx: "12",
                  cy: "-48",
                  rx: "2.6",
                  ry: "6",
                  transform: "rotate(20 12 -48)",
                }),
                o.jsx("ellipse", {
                  cx: "44",
                  cy: "5",
                  rx: "2.6",
                  ry: "6",
                  transform: "rotate(80 44 5)",
                }),
                o.jsx("ellipse", {
                  cx: "16",
                  cy: "42",
                  rx: "2.6",
                  ry: "6",
                  transform: "rotate(5 16 42)",
                }),
                o.jsx("ellipse", {
                  cx: "-25",
                  cy: "38",
                  rx: "2.6",
                  ry: "6",
                  transform: "rotate(-40 -25 38)",
                }),
                o.jsx("ellipse", {
                  cx: "-42",
                  cy: "-17",
                  rx: "2.6",
                  ry: "6",
                  transform: "rotate(-70 -42 -17)",
                }),
                o.jsx("ellipse", {
                  cx: "-8",
                  cy: "-46",
                  rx: "2.6",
                  ry: "6",
                  transform: "rotate(-10 -8 -46)",
                }),
              ],
            }),
          ],
        }),
        o.jsx("path", {
          id: "rs-heart",
          d: "M0 6 C -8 -1 -13 -6 -8 -12 C -4 -16 0 -12 0 -9 C 0 -12 4 -16 8 -12 C 13 -6 8 -1 0 6 Z",
        }),
        o.jsx("path", {
          id: "rs-spark",
          d: "M0 -10 C 1 -3 3 -1 10 0 C 3 1 1 3 0 10 C -1 3 -3 1 -10 0 C -3 -1 -1 -3 0 -10 Z",
        }),
        o.jsx("pattern", {
          id: "rs-stripe",
          width: "10",
          height: "10",
          patternUnits: "userSpaceOnUse",
          patternTransform: "rotate(45)",
          children: o.jsx("rect", {
            width: "5",
            height: "10",
            fill: "#ffffff",
            fillOpacity: "0.5",
          }),
        }),
      ],
    }),
  });
}
const Bt = ([e, t, n, r]) => `translate(${e} ${t}) rotate(${n}) scale(${r})`;
function en({ blossoms: e = [], lilies: t = [], buds: n = [] }) {
  return o.jsxs(o.Fragment, {
    children: [
      o.jsxs("g", {
        fill: "#ffffff",
        stroke: "#ffffff",
        strokeWidth: "12",
        strokeLinejoin: "round",
        children: [
          t.map((r, l) =>
            o.jsx(
              "use",
              {
                href: "#rs-lily-sil",
                transform: Bt(r),
              },
              `l${l}`,
            ),
          ),
          e.map((r, l) =>
            o.jsx(
              "use",
              {
                href: "#rs-blossom-sil",
                transform: Bt(r),
              },
              `b${l}`,
            ),
          ),
          n.map((r, l) =>
            o.jsx(
              "ellipse",
              {
                rx: "10",
                ry: "13",
                transform: Bt(r),
              },
              `u${l}`,
            ),
          ),
        ],
      }),
      t.map((r, l) =>
        o.jsx(
          "use",
          {
            href: "#rs-lily",
            transform: Bt(r),
          },
          `L${l}`,
        ),
      ),
      [...e].reverse().map((r, l) =>
        o.jsx(
          "use",
          {
            href: "#rs-blossom",
            transform: Bt(r),
          },
          `B${l}`,
        ),
      ),
      n.map((r, l) =>
        o.jsx(
          "use",
          {
            href: "#rs-bud",
            transform: Bt(r),
          },
          `U${l}`,
        ),
      ),
    ],
  });
}
function tn({ paths: e, width: t = 4 }) {
  return o.jsx("g", {
    fill: "none",
    stroke: "#ffffff",
    strokeWidth: t,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    children: e.map((n) =>
      o.jsx(
        "path",
        {
          d: n,
        },
        n,
      ),
    ),
  });
}
const ot = ({ x: e, y: t, s: n = 1, fill: r = "#ffffff" }) =>
    o.jsx("use", {
      href: "#rs-spark",
      transform: `translate(${e} ${t}) scale(${n})`,
      fill: r,
    }),
  lt = ({ x: e, y: t, s: n = 1, r = 0, fill: l = "var(--r-500)" }) =>
    o.jsx("use", {
      href: "#rs-heart",
      transform: `translate(${e} ${t}) rotate(${r}) scale(${n})`,
      fill: l,
    }),
  $p = ({ x: e, y: t, w: n = 92, r = 0 }) =>
    o.jsxs("g", {
      transform: `translate(${e} ${t}) rotate(${r})`,
      children: [
        o.jsx("rect", {
          width: n,
          height: "26",
          fill: "var(--r-400)",
          fillOpacity: "0.65",
        }),
        o.jsx("rect", {
          width: n,
          height: "26",
          fill: "url(#rs-stripe)",
        }),
      ],
    }),
  Mn = {
    fontFamily: "Caveat, cursive",
    fontWeight: 500,
  };
function Fp() {
  return o.jsxs("div", {
    className: "rose-decor",
    "aria-hidden": "true",
    children: [
      o.jsx(Pl, {}),
      o.jsxs("svg", {
        className: "rd rd-tl",
        viewBox: "30 80 410 380",
        children: [
          o.jsxs("g", {
            transform: "translate(64 116) rotate(-5)",
            children: [
              o.jsx("rect", {
                width: "300",
                height: "200",
                fill: "var(--r-50)",
                stroke: "var(--r-250)",
                strokeWidth: "1.2",
              }),
              o.jsx($p, {
                x: 104,
                y: -14,
              }),
              o.jsx("text", {
                x: "150",
                y: "80",
                textAnchor: "middle",
                fontSize: "36",
                fill: "var(--r-700)",
                ...Mn,
                children: "one small step,",
              }),
              o.jsx("text", {
                x: "150",
                y: "120",
                textAnchor: "middle",
                fontSize: "36",
                fill: "var(--r-700)",
                ...Mn,
                children: "then another",
              }),
              o.jsx("use", {
                href: "#rs-heart",
                transform: "translate(150 160) scale(1.1)",
                fill: "none",
                stroke: "var(--r-600)",
                strokeWidth: "1.6",
              }),
            ],
          }),
          o.jsxs("g", {
            transform: "translate(310 360) rotate(7)",
            children: [
              o.jsx("rect", {
                x: "-62",
                y: "-78",
                width: "124",
                height: "156",
                fill: "#ffffff",
              }),
              o.jsx("rect", {
                x: "-62",
                y: "-78",
                width: "124",
                height: "156",
                fill: "none",
                stroke: "var(--r-bg)",
                strokeWidth: "9",
                strokeDasharray: "0 11",
                strokeLinecap: "round",
              }),
              o.jsx("rect", {
                x: "-50",
                y: "-66",
                width: "100",
                height: "112",
                fill: "var(--r-200)",
                stroke: "var(--r-300)",
              }),
              o.jsx("text", {
                x: "0",
                y: "-48",
                textAnchor: "middle",
                fontFamily: "Nunito, sans-serif",
                fontSize: "11",
                fontWeight: "800",
                letterSpacing: "2",
                fill: "var(--r-700)",
                children: "FOCUS",
              }),
              o.jsx("use", {
                href: "#rs-blossom",
                transform: "scale(0.8)",
              }),
              o.jsx("text", {
                x: "0",
                y: "66",
                textAnchor: "middle",
                fontFamily: "Nunito, sans-serif",
                fontSize: "12",
                fontWeight: "800",
                letterSpacing: "2",
                fill: "var(--r-700)",
                children: "EN ROSE",
              }),
            ],
          }),
          o.jsx(lt, {
            x: 430,
            y: 150,
            s: 1.2,
            r: -10,
          }),
          o.jsx(ot, {
            x: 410,
            y: 92,
            s: 0.9,
          }),
        ],
      }),
      o.jsxs("svg", {
        className: "rd rd-tr",
        viewBox: "1030 100 400 290",
        children: [
          o.jsx(en, {
            blossoms: [
              [1180, 205, 10, 1.15],
              [1272, 172, -20, 1],
              [1300, 262, 30, 0.95],
              [1200, 292, -5, 0.85],
              [1116, 250, 40, 0.7],
            ],
            buds: [
              [1356, 200, 25, 1],
              [1136, 160, -30, 0.8],
              [1340, 326, 40, 0.9],
            ],
          }),
          o.jsx(tn, {
            paths: [
              "M1070 310 C 1050 280 1064 250 1080 240 C 1060 210 1080 180 1104 186 C 1110 150 1150 140 1170 156",
              "M1230 120 C 1250 104 1280 110 1290 124 C 1310 112 1340 120 1344 146",
              "M1380 240 C 1396 262 1392 292 1374 304",
              "M1140 350 C 1170 362 1210 360 1236 344",
              "M1090 140 L 1076 124",
              "M1110 128 L 1106 108",
              "M1066 162 L 1046 156",
            ],
          }),
          o.jsx(lt, {
            x: 1396,
            y: 352,
            s: 1.2,
            fill: "#ffffff",
          }),
          o.jsx(lt, {
            x: 1372,
            y: 374,
            s: 0.8,
            fill: "#ffffff",
          }),
        ],
      }),
      o.jsxs("svg", {
        className: "rd rd-br",
        viewBox: "1000 420 440 480",
        children: [
          o.jsxs("g", {
            transform: "translate(1114 650) rotate(4)",
            children: [
              o.jsx("rect", {
                width: "262",
                height: "214",
                fill: "var(--r-100)",
                stroke: "var(--r-250)",
                strokeWidth: "1.2",
              }),
              o.jsx("text", {
                x: "26",
                y: "62",
                fontFamily: "Nunito, sans-serif",
                fontSize: "34",
                fontWeight: "800",
                letterSpacing: "5",
                fill: "none",
                stroke: "var(--r-700)",
                strokeWidth: "1.4",
                children: "TO DO:",
              }),
              o.jsx("text", {
                x: "28",
                y: "108",
                fontSize: "32",
                fill: "var(--r-muted)",
                ...Mn,
                children: "♡ focus",
              }),
              o.jsx("text", {
                x: "28",
                y: "146",
                fontSize: "32",
                fill: "var(--r-muted)",
                ...Mn,
                children: "♡ rest",
              }),
              o.jsx("text", {
                x: "28",
                y: "184",
                fontSize: "32",
                fill: "var(--r-muted)",
                ...Mn,
                children: "♡ repeat",
              }),
            ],
          }),
          o.jsx(Ip, {
            x: 1282,
            y: 496,
            s: 0.86,
            r: -6,
          }),
          o.jsx(Ap, {
            x: 1040,
            y: 800,
            r: -12,
          }),
          o.jsx(lt, {
            x: 1050,
            y: 610,
            r: 12,
          }),
          o.jsx(ot, {
            x: 1060,
            y: 440,
            s: 1.1,
          }),
        ],
      }),
      o.jsxs("svg", {
        className: "rd rd-bl",
        viewBox: "0 440 450 460",
        children: [
          o.jsxs("g", {
            transform: "translate(272 486) rotate(-4)",
            children: [
              o.jsx("rect", {
                width: "172",
                height: "224",
                fill: "#ffffff",
                stroke: "var(--r-250)",
              }),
              o.jsx("rect", {
                x: "11",
                y: "11",
                width: "150",
                height: "142",
                fill: "var(--accent)",
              }),
              o.jsx("text", {
                x: "14",
                y: "180",
                fontFamily: "Nunito, sans-serif",
                fontSize: "13",
                fontWeight: "800",
                letterSpacing: "1.5",
                fill: "var(--r-text)",
                children: "ROSE QUARTZ",
              }),
              o.jsx("text", {
                x: "14",
                y: "200",
                fontFamily: "Nunito, sans-serif",
                fontSize: "12",
                fontWeight: "600",
                fill: "var(--r-muted)",
                children: "focus · 25 min",
              }),
            ],
          }),
          o.jsx(Up, {
            x: 52,
            y: 560,
            r: -25,
          }),
          o.jsx(en, {
            lilies: [
              [350, 832, -20, 0.95],
              [140, 668, 15, 1.18],
            ],
          }),
          o.jsx(tn, {
            width: 3.5,
            paths: [
              "M30 470 C 50 456 72 462 80 476",
              "M420 690 C 432 712 428 736 414 750",
              "M246 880 C 270 892 300 890 318 878",
              "M108 470 L 104 450",
              "M128 476 L 136 458",
            ],
          }),
          o.jsx(ot, {
            x: 420,
            y: 520,
            s: 1.3,
          }),
          o.jsx(ot, {
            x: 30,
            y: 760,
            s: 0.9,
          }),
          o.jsx(lt, {
            x: 40,
            y: 470,
            s: 0.9,
          }),
        ],
      }),
    ],
  });
}
function Ip({ x: e, y: t, s: n, r }) {
  const l = "M-8 -6 C -64 -76 -128 -62 -118 -10 C -110 32 -52 22 -8 6 Z",
    s = "M8 -6 C 64 -76 128 -62 118 -10 C 110 32 52 22 8 6 Z",
    i =
      "M-6 8 C -30 60 -52 112 -74 154 L -42 146 L -36 176 C -10 116 4 62 4 10 Z",
    u = "M6 8 C 30 60 50 108 70 150 L 40 144 L 34 172 C 10 114 -4 62 -4 10 Z";
  return o.jsxs("g", {
    transform: `translate(${e} ${t}) scale(${n}) rotate(${r})`,
    children: [
      o.jsxs("g", {
        fill: "#ffffff",
        stroke: "#ffffff",
        strokeWidth: "12",
        strokeLinejoin: "round",
        children: [
          o.jsx("path", {
            d: l,
          }),
          o.jsx("path", {
            d: s,
          }),
          o.jsx("path", {
            d: i,
          }),
          o.jsx("path", {
            d: u,
          }),
        ],
      }),
      o.jsx("path", {
        d: i,
        fill: "var(--r-400)",
      }),
      o.jsx("path", {
        d: u,
        fill: "var(--r-300)",
      }),
      o.jsx("path", {
        d: l,
        fill: "var(--r-400)",
      }),
      o.jsx("path", {
        d: s,
        fill: "var(--r-400)",
      }),
      o.jsxs("g", {
        fill: "none",
        strokeLinecap: "round",
        children: [
          o.jsx("path", {
            d: "M-16 -4 C -56 -44 -98 -42 -100 -14",
            stroke: "var(--r-600)",
            strokeWidth: "2.2",
          }),
          o.jsx("path", {
            d: "M16 -4 C 56 -44 98 -42 100 -14",
            stroke: "var(--r-600)",
            strokeWidth: "2.2",
          }),
          o.jsx("path", {
            d: "M-44 -48 C -74 -60 -100 -48 -106 -26",
            stroke: "var(--r-100)",
            strokeWidth: "4",
          }),
          o.jsx("path", {
            d: "M44 -48 C 74 -60 100 -48 106 -26",
            stroke: "var(--r-100)",
            strokeWidth: "4",
          }),
        ],
      }),
      o.jsx("rect", {
        x: "-17",
        y: "-18",
        width: "34",
        height: "36",
        rx: "11",
        fill: "var(--r-500)",
      }),
      o.jsx("path", {
        d: "M-8 -10 C -4 -4 4 -4 8 -10",
        fill: "none",
        stroke: "var(--r-200)",
        strokeWidth: "2.4",
        strokeLinecap: "round",
      }),
    ],
  });
}
function Ap({ x: e, y: t, r: n }) {
  const r =
      "M0 -40 L 11 -14 L 39 -12 L 18 7 L 24 35 L 0 20 L -24 35 L -18 7 L -39 -12 L -11 -14 Z",
    l = [
      [-4, -20, 1.8],
      [6, -8, 1.4],
      [-10, -4, 1.6],
      [16, 2, 1.4],
      [2, 6, 2],
      [-16, 12, 1.4],
      [12, 18, 1.6],
      [-6, 22, 1.4],
    ];
  return o.jsxs("g", {
    transform: `translate(${e} ${t}) rotate(${n})`,
    children: [
      o.jsx("path", {
        d: r,
        fill: "#ffffff",
        stroke: "#ffffff",
        strokeWidth: "10",
        strokeLinejoin: "round",
      }),
      o.jsx("path", {
        d: r,
        fill: "var(--accent)",
        stroke: "var(--r-500)",
        strokeWidth: "1.2",
        strokeLinejoin: "round",
      }),
      l.map(([s, i, u], a) =>
        o.jsx(
          "circle",
          {
            cx: s,
            cy: i,
            r: u,
            fill: a % 3 ? "#ffffff" : "var(--r-600)",
          },
          a,
        ),
      ),
    ],
  });
}
function Up({ x: e, y: t, r: n }) {
  const r = "M0 0 C -14 -16 -14 -60 0 -84 C 14 -60 14 -16 0 0 Z";
  return o.jsxs("g", {
    transform: `translate(${e} ${t}) rotate(${n})`,
    children: [
      o.jsx("path", {
        d: r,
        fill: "#ffffff",
        stroke: "#ffffff",
        strokeWidth: "12",
        strokeLinejoin: "round",
      }),
      o.jsx("path", {
        d: r,
        fill: "#ffffff",
        stroke: "var(--r-250)",
        strokeWidth: "1.3",
      }),
      o.jsx("path", {
        d: "M0 -6 C -4 -30 -3 -56 0 -74",
        fill: "none",
        stroke: "var(--r-150)",
        strokeWidth: "3",
        strokeLinecap: "round",
      }),
    ],
  });
}
function Bp() {
  return o.jsxs("div", {
    className: "rose-decor",
    "aria-hidden": "true",
    children: [
      o.jsx(Pl, {}),
      o.jsxs("svg", {
        className: "rd rd-tl",
        viewBox: "0 40 410 360",
        children: [
          o.jsx("path", {
            d: "M-40 60 C 60 20 220 40 330 110 C 420 170 400 300 300 360 C 200 420 60 400 -40 380 Z",
            fill: "var(--r-150)",
          }),
          o.jsx(en, {
            blossoms: [
              [110, 170, 10, 1.25],
              [210, 140, -15, 1.05],
              [240, 240, 28, 1.15],
              [130, 280, -8, 0.95],
              [320, 190, 40, 0.75],
            ],
            buds: [
              [300, 110, 30, 1],
              [44, 250, -20, 0.9],
              [330, 290, 50, 0.9],
            ],
          }),
          o.jsx(tn, {
            width: 4.5,
            paths: [
              "M40 340 C 20 310 34 280 52 272",
              "M150 350 C 190 366 240 362 270 340 C 300 360 340 340 350 312",
              "M370 230 C 392 200 386 160 362 146",
              "M330 70 L 342 52",
              "M356 84 L 374 74",
            ],
          }),
          o.jsx(lt, {
            x: 380,
            y: 320,
            s: 1.2,
            fill: "#ffffff",
          }),
        ],
      }),
      o.jsxs("svg", {
        className: "rd rd-tr",
        viewBox: "1120 70 320 290",
        children: [
          o.jsx("path", {
            d: "M1170 130 C 1230 80 1340 90 1380 150 C 1420 210 1390 300 1320 320 C 1250 340 1170 300 1150 240 C 1140 200 1140 160 1170 130 Z",
            fill: "var(--r-150)",
          }),
          o.jsx(en, {
            lilies: [[1270, 220, -15, 0.95]],
          }),
          o.jsx(ot, {
            x: 1160,
            y: 130,
            s: 1.2,
          }),
          o.jsx(ot, {
            x: 1390,
            y: 300,
            s: 0.9,
          }),
          o.jsx(ot, {
            x: 1186,
            y: 300,
            s: 0.7,
          }),
          o.jsx(tn, {
            width: 3.5,
            paths: [
              "M1360 110 C 1380 96 1400 104 1404 122",
              "M1150 220 C 1140 200 1146 180 1160 172",
            ],
          }),
        ],
      }),
      o.jsxs("svg", {
        className: "rd rd-br",
        viewBox: "1040 500 400 400",
        children: [
          o.jsx("path", {
            d: "M1480 520 C 1380 500 1220 520 1130 600 C 1050 670 1080 800 1160 860 C 1240 920 1400 940 1480 930 Z",
            fill: "var(--r-150)",
          }),
          o.jsx(en, {
            lilies: [
              [1390, 620, -10, 0.85],
              [1270, 730, 20, 1.3],
            ],
            blossoms: [
              [1150, 700, 15, 1],
              [1180, 820, -25, 0.85],
            ],
          }),
          o.jsx(tn, {
            width: 4.5,
            paths: [
              "M1110 640 C 1090 610 1100 580 1124 570 C 1130 546 1160 536 1180 546",
              "M1100 880 C 1080 850 1086 820 1100 806",
              "M1110 560 L 1094 544",
              "M1132 548 L 1128 526",
            ],
          }),
          o.jsx(lt, {
            x: 1110,
            y: 760,
            s: 1.1,
            fill: "#ffffff",
          }),
          o.jsx(lt, {
            x: 1066,
            y: 640,
            s: 0.9,
            r: 10,
            fill: "var(--r-400)",
          }),
        ],
      }),
      o.jsxs("svg", {
        className: "rd rd-bl",
        viewBox: "0 600 260 300",
        children: [
          o.jsx("path", {
            d: "M-40 640 C 40 600 160 620 210 690 C 260 760 220 860 140 900 L -40 900 Z",
            fill: "var(--r-150)",
          }),
          o.jsx(en, {
            blossoms: [
              [110, 760, 20, 1.1],
              [40, 690, -10, 0.8],
            ],
            buds: [[180, 700, 35, 0.9]],
          }),
          o.jsx(tn, {
            paths: ["M190 780 C 206 806 200 836 182 848"],
          }),
          o.jsx(ot, {
            x: 236,
            y: 640,
            s: 0.9,
            fill: "var(--r-400)",
          }),
        ],
      }),
    ],
  });
}
const Wp = {
    focus: "focus time ♡",
    short: "short break ♡",
    long: "long break ♡",
  },
  Vp = {
    focus: "bloom where you are ♡",
    short: "breathe a little ♡",
    long: "rest & refill ♡",
  };
function Hp({
  mode: e,
  clock: t,
  variant: n,
  onSetTime: r,
  task: l,
  bg: BG,
  onBack: OB,
  auto: AT,
}) {
  return o.jsxs("div", {
    className: "rose-face",
    children: [
      BG
        ? o.jsxs("button", {
            type: "button",
            className: "rose-face__label bg-back",
            onClick: OB,
            children: [
              `${modeLabels[BG.mode].toLowerCase()} is ${BG.status === "paused" ? "paused" : "running"} · ${BG.clock} · `,
              o.jsx("u", {
                children: "back",
              }),
              " ♡",
            ],
          })
        : o.jsx("span", {
            className: "rose-face__label",
            "aria-hidden": "true",
            children:
              (l && e === "focus"
                ? `now: ${l} ♡`
                : n === "scrapbook"
                  ? Wp[e]
                  : Vp[e]) + (AT ? " · auto" : ""),
          }),
      o.jsx(Yi, {
        className: "digits rose-face__digits",
        clock: t,
        onSet: r,
      }),
      o.jsxs("div", {
        className: "rose-progress",
        "aria-hidden": "true",
        children: [
          o.jsx("span", {
            className: "rose-progress__fill",
          }),
          o.jsx("svg", {
            className: "rose-progress__knob",
            viewBox: n === "scrapbook" ? "-16 -18 32 28" : "-28 -28 56 56",
            children:
              n === "scrapbook"
                ? o.jsx("use", {
                    href: "#rs-heart",
                    fill: "var(--accent)",
                    stroke: "#ffffff",
                    strokeWidth: "2.5",
                  })
                : o.jsx("use", {
                    href: "#rs-blossom",
                    transform: "scale(0.6)",
                  }),
          }),
        ],
      }),
    ],
  });
}
function Qp({ color: e }) {
  return o.jsxs("div", {
    className: "pv pv-scrap",
    style: {
      "--pv": e,
    },
    children: [
      o.jsx(Pl, {}),
      o.jsxs("svg", {
        className: "pv-scrap__art",
        viewBox: "0 0 160 100",
        "aria-hidden": "true",
        children: [
          o.jsx("rect", {
            x: "6",
            y: "8",
            width: "38",
            height: "28",
            fill: "var(--r-50)",
            stroke: "var(--r-250)",
            transform: "rotate(-6 25 22)",
          }),
          o.jsxs("g", {
            fill: "#ffffff",
            stroke: "#ffffff",
            strokeWidth: "12",
            children: [
              o.jsx("use", {
                href: "#rs-blossom-sil",
                transform: "translate(140 18) scale(0.32)",
              }),
              o.jsx("use", {
                href: "#rs-lily-sil",
                transform: "translate(20 84) scale(0.2)",
              }),
            ],
          }),
          o.jsx("use", {
            href: "#rs-blossom",
            transform: "translate(140 18) scale(0.32)",
          }),
          o.jsx("use", {
            href: "#rs-lily",
            transform: "translate(20 84) scale(0.2)",
          }),
          o.jsx("rect", {
            x: "46",
            y: "20",
            width: "68",
            height: "62",
            fill: "var(--r-paper)",
            stroke: "var(--r-250)",
            transform: "rotate(-2 80 51)",
          }),
          o.jsx("rect", {
            x: "42",
            y: "16",
            width: "20",
            height: "6",
            fill: "var(--r-400)",
            fillOpacity: "0.7",
            transform: "rotate(-30 52 19)",
          }),
          o.jsx("text", {
            x: "80",
            y: "58",
            textAnchor: "middle",
            fontFamily: "'Playfair Display', serif",
            fontSize: "19",
            fontWeight: "500",
            fill: "var(--r-700)",
            children: "25:00",
          }),
          o.jsx("rect", {
            x: "64",
            y: "66",
            width: "32",
            height: "7",
            rx: "3.5",
            fill: e,
          }),
        ],
      }),
    ],
  });
}
function Kp({ color: e }) {
  return o.jsxs("div", {
    className: "pv pv-doodle",
    style: {
      "--pv": e,
    },
    children: [
      o.jsx(Pl, {}),
      o.jsxs("svg", {
        className: "pv-scrap__art",
        viewBox: "0 0 160 100",
        "aria-hidden": "true",
        children: [
          o.jsx("path", {
            d: "M-10 -4 C 30 -8 60 6 56 30 C 52 48 20 50 -10 44 Z",
            fill: "var(--r-150)",
          }),
          o.jsx("path", {
            d: "M170 64 C 130 60 104 74 110 92 L 170 104 Z",
            fill: "var(--r-150)",
          }),
          o.jsxs("g", {
            fill: "#ffffff",
            stroke: "#ffffff",
            strokeWidth: "12",
            children: [
              o.jsx("use", {
                href: "#rs-blossom-sil",
                transform: "translate(18 16) scale(0.36)",
              }),
              o.jsx("use", {
                href: "#rs-blossom-sil",
                transform: "translate(40 26) scale(0.28)",
              }),
              o.jsx("use", {
                href: "#rs-lily-sil",
                transform: "translate(140 84) scale(0.22)",
              }),
            ],
          }),
          o.jsx("use", {
            href: "#rs-blossom",
            transform: "translate(40 26) scale(0.28)",
          }),
          o.jsx("use", {
            href: "#rs-blossom",
            transform: "translate(18 16) scale(0.36)",
          }),
          o.jsx("use", {
            href: "#rs-lily",
            transform: "translate(140 84) scale(0.22)",
          }),
          o.jsx("text", {
            x: "82",
            y: "42",
            textAnchor: "middle",
            fontFamily: "Caveat, cursive",
            fontSize: "11",
            fill: "var(--r-700)",
            children: "bloom ♡",
          }),
          o.jsx("text", {
            x: "82",
            y: "66",
            textAnchor: "middle",
            fontFamily: "'Playfair Display', serif",
            fontSize: "24",
            fontWeight: "500",
            fill: "var(--r-700)",
            children: "25:00",
          }),
          o.jsx("rect", {
            x: "66",
            y: "74",
            width: "32",
            height: "7",
            rx: "3.5",
            fill: e,
          }),
        ],
      }),
    ],
  });
}
function Yp({ id: e, color: t }) {
  const n = {
    "--pv": t,
  };
  return e === "scrapbook"
    ? o.jsx(Qp, {
        color: t,
      })
    : e === "doodle"
      ? o.jsx(Kp, {
          color: t,
        })
      : e === "hacker"
        ? o.jsxs("div", {
            className: "pv pv-hacker",
            style: n,
            children: [
              o.jsx("span", {
                className: "pv-hacker__bar",
                children: "tty1 — focus.proc",
              }),
              o.jsx("span", {
                className: "pv-hacker__digits",
                children: "25:00",
              }),
              o.jsx("span", {
                className: "pv-hacker__line",
                children: "█████░░░░░ 48%",
              }),
            ],
          })
        : o.jsxs("div", {
            className: `pv pv-classic${e === "panther" ? " pv-panther" : ""}`,
            style: n,
            children: [
              o.jsx("span", {
                className: "pv-classic__digits",
                children: "25:00",
              }),
              o.jsx("span", {
                className: "pv-classic__bar",
                children: o.jsx("i", {}),
              }),
              o.jsx("span", {
                className: "pv-classic__btn",
                children: "Start",
              }),
            ],
          });
}
function Zp({
  open: e,
  onClose: t,
  theme: n,
  accent: r,
  setTheme: l,
  setAccent: s,
  weight: WT,
  setWeight: SWT,
}) {
  const EW = (WT && WT[n]) ?? DW[n],
    i = N.useRef(null),
    u = fu.find((d) => d.id === n),
    a = r[n],
    c = a ?? u.defaultAccent,
    p = !!a && !du.some((d) => d.hex === a);
  return (
    N.useEffect(() => {
      var v, y;
      if (!e) return;
      (y =
        (v = i.current) == null
          ? void 0
          : v.querySelector(".theme-card.is-selected")) == null || y.focus();
      const d = (k) => {
        if ((k.key === "Escape" && t(), k.key !== "Tab" || !i.current)) return;
        const g = i.current.querySelectorAll("button, input"),
          C = g[0],
          h = g[g.length - 1];
        k.shiftKey && document.activeElement === C
          ? (k.preventDefault(), h.focus())
          : !k.shiftKey &&
            document.activeElement === h &&
            (k.preventDefault(), C.focus());
      };
      return (
        window.addEventListener("keydown", d),
        () => window.removeEventListener("keydown", d)
      );
    }, [e, t]),
    e
      ? o.jsx("div", {
          className: "dialog-backdrop",
          onMouseDown: (d) => d.target === d.currentTarget && t(),
          children: o.jsxs("div", {
            ref: i,
            className: "dialog",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "theme-title",
            children: [
              o.jsxs("div", {
                className: "dialog__head",
                children: [
                  o.jsx("h2", {
                    id: "theme-title",
                    children: "Theme",
                  }),
                  o.jsx("button", {
                    type: "button",
                    className: "icon-btn",
                    onClick: t,
                    "aria-label": "Close",
                    children: o.jsx("svg", {
                      viewBox: "0 0 24 24",
                      "aria-hidden": "true",
                      children: o.jsx("path", {
                        d: "M6 6l12 12M18 6L6 18",
                      }),
                    }),
                  }),
                ],
              }),
              o.jsx("div", {
                className: "theme-list",
                role: "radiogroup",
                "aria-label": "Theme",
                children: fu.map((d) =>
                  o.jsxs(
                    "button",
                    {
                      type: "button",
                      role: "radio",
                      "aria-checked": n === d.id,
                      className: `theme-card${n === d.id ? " is-selected" : ""}`,
                      onClick: () => l(d.id),
                      children: [
                        o.jsx(Yp, {
                          id: d.id,
                          color: r[d.id] ?? d.defaultAccent,
                        }),
                        o.jsxs("span", {
                          className: "theme-card__text",
                          children: [
                            o.jsx("span", {
                              className: "theme-card__name",
                              children: d.name,
                            }),
                            o.jsx("span", {
                              className: "theme-card__desc",
                              children: d.description,
                            }),
                          ],
                        }),
                        o.jsx("span", {
                          className: "theme-card__check",
                          "aria-hidden": "true",
                        }),
                      ],
                    },
                    d.id,
                  ),
                ),
              }),
              o.jsxs("section", {
                className: "accent",
                children: [
                  o.jsxs("div", {
                    className: "accent__head",
                    children: [
                      o.jsx("h3", {
                        children: "Accent color",
                      }),
                      o.jsxs("span", {
                        className: "accent__for",
                        children: ["for ", u.name],
                      }),
                    ],
                  }),
                  o.jsxs("div", {
                    className: "swatches",
                    role: "radiogroup",
                    "aria-label": "Accent color",
                    children: [
                      o.jsxs("button", {
                        type: "button",
                        role: "radio",
                        "aria-checked": a === null,
                        className: `swatch swatch--default${a === null ? " is-selected" : ""}`,
                        onClick: () => s(null),
                        title: "Theme default",
                        children: [
                          o.jsx("span", {
                            style: {
                              background: u.defaultAccent,
                            },
                          }),
                          "Default",
                        ],
                      }),
                      du.map((d) =>
                        o.jsx(
                          "button",
                          {
                            type: "button",
                            role: "radio",
                            "aria-checked": a === d.hex,
                            "aria-label": d.name,
                            title: d.name,
                            className: `swatch${a === d.hex ? " is-selected" : ""}`,
                            onClick: () => s(d.hex),
                            children: o.jsx("span", {
                              style: {
                                background: d.hex,
                              },
                            }),
                          },
                          d.hex,
                        ),
                      ),
                      o.jsxs("label", {
                        className: `swatch swatch--custom${p ? " is-selected" : ""}`,
                        title: "Pick any color",
                        children: [
                          o.jsx("span", {
                            style: p
                              ? {
                                  background: c,
                                }
                              : void 0,
                          }),
                          "Custom",
                          o.jsx("input", {
                            type: "color",
                            value: c,
                            onChange: (d) => s(d.target.value),
                            "aria-label": "Custom accent color",
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              o.jsxs("section", {
                className: "accent weight",
                children: [
                  o.jsxs("div", {
                    className: "accent__head",
                    children: [
                      o.jsx("h3", {
                        children: "Time thickness",
                      }),
                      o.jsxs("span", {
                        className: "accent__for",
                        children: ["for ", u.name],
                      }),
                    ],
                  }),
                  o.jsx("div", {
                    className: "weights",
                    role: "radiogroup",
                    "aria-label": "Time thickness",
                    children: DWS.map((x) =>
                      o.jsxs(
                        "button",
                        {
                          type: "button",
                          role: "radio",
                          "aria-checked": EW === x.w,
                          className: `weight-opt${EW === x.w ? " is-selected" : ""}`,
                          onClick: () => SWT(x.w),
                          children: [
                            o.jsx("span", {
                              className: `weight-opt__digits weight-opt__digits--${n}`,
                              style: {
                                fontWeight: x.w,
                              },
                              children: "25",
                            }),
                            o.jsx("span", {
                              className: "weight-opt__name",
                              children: x.name,
                            }),
                          ],
                        },
                        x.w,
                      ),
                    ),
                  }),
                ],
              }),
            ],
          }),
        })
      : null
  );
}
function Gp({ on: e, volume: t }) {
  return o.jsxs("svg", {
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    children: [
      o.jsx("path", {
        d: "M4 9.5h3.5L12 6v12l-4.5-3.5H4z",
      }),
      !e || t === 0
        ? o.jsx("path", {
            d: "M16 9.5l5 5M21 9.5l-5 5",
          })
        : o.jsxs(o.Fragment, {
            children: [
              o.jsx("path", {
                d: "M15.5 9a4 4 0 0 1 0 6",
              }),
              t > 0.45 &&
                o.jsx("path", {
                  d: "M18 6.5a7.5 7.5 0 0 1 0 11",
                }),
            ],
          }),
    ],
  });
}
function Xp({
  sound: e,
  setSound: t,
  preview: n,
  onOpenChange: r,
  auto: AU,
  setAuto: SU,
}) {
  var p;
  const [l, s] = N.useState(!1),
    i = N.useRef(null),
    u = N.useRef(null),
    a = (d) => {
      s(d), r == null || r(d);
    };
  N.useEffect(() => {
    var y, k;
    if (!l) return;
    const d = (g) => {
        var C;
        g.key === "Escape" && (a(!1), (C = u.current) == null || C.focus());
      },
      v = (g) => {
        var C;
        ((C = i.current) != null && C.contains(g.target)) || a(!1);
      };
    return (
      window.addEventListener("keydown", d),
      window.addEventListener("pointerdown", v),
      (k =
        (y = i.current) == null
          ? void 0
          : y.querySelector(".sound-row.is-selected")) == null || k.focus(),
      () => {
        window.removeEventListener("keydown", d),
          window.removeEventListener("pointerdown", v);
      }
    );
  }, [l]);
  const c = e.on
    ? `Sound: ${(p = ou.find((d) => d.id === e.id)) == null ? void 0 : p.name}`
    : "Sound is off";
  return o.jsxs("div", {
    className: "sound-menu",
    ref: i,
    children: [
      o.jsx("button", {
        ref: u,
        type: "button",
        className: "icon-btn",
        onClick: () => a(!l),
        "aria-haspopup": "dialog",
        "aria-expanded": l,
        "aria-label": `${c}. Sound settings`,
        title: c,
        children: o.jsx(Gp, {
          on: e.on,
          volume: e.volume,
        }),
      }),
      l &&
        o.jsxs("div", {
          className: "sound-panel",
          role: "dialog",
          "aria-label": "Sound settings",
          children: [
            o.jsxs("div", {
              className: "sound-panel__head",
              children: [
                o.jsx("span", {
                  className: "sound-panel__title",
                  children: "Sound",
                }),
                o.jsxs("label", {
                  className: "sound-switch",
                  children: [
                    o.jsx("span", {
                      children: e.on ? "On" : "Off",
                    }),
                    o.jsx("input", {
                      type: "checkbox",
                      role: "switch",
                      checked: e.on,
                      onChange: (d) =>
                        t({
                          on: d.target.checked,
                        }),
                      "aria-label": "Play a sound when the timer ends",
                    }),
                    o.jsx("span", {
                      className: "sound-switch__track",
                      "aria-hidden": "true",
                      children: o.jsx("span", {}),
                    }),
                  ],
                }),
              ],
            }),
            o.jsxs("div", {
              className: `sound-panel__body${e.on ? "" : " is-off"}`,
              children: [
                o.jsx("p", {
                  className: "sound-panel__hint",
                  children: "Plays when a session ends. Tap one to hear it.",
                }),
                o.jsx("div", {
                  className: "sound-list",
                  role: "radiogroup",
                  "aria-label": "End-of-session sound",
                  children: ou.map((d) =>
                    o.jsxs(
                      "button",
                      {
                        type: "button",
                        role: "radio",
                        "aria-checked": e.id === d.id,
                        disabled: !e.on,
                        className: `sound-row${e.id === d.id ? " is-selected" : ""}`,
                        onClick: () => {
                          t({
                            id: d.id,
                          }),
                            n(d.id, e.volume);
                        },
                        children: [
                          o.jsx("span", {
                            className: "sound-row__play",
                            "aria-hidden": "true",
                            children: o.jsx("svg", {
                              viewBox: "0 0 24 24",
                              children: o.jsx("path", {
                                d: "M8 5.5v13l10.5-6.5z",
                              }),
                            }),
                          }),
                          o.jsxs("span", {
                            className: "sound-row__text",
                            children: [
                              o.jsx("span", {
                                className: "sound-row__name",
                                children: d.name,
                              }),
                              o.jsx("span", {
                                className: "sound-row__note",
                                children: d.note,
                              }),
                            ],
                          }),
                          o.jsx("span", {
                            className: "sound-row__check",
                            "aria-hidden": "true",
                          }),
                        ],
                      },
                      d.id,
                    ),
                  ),
                }),
                o.jsxs("label", {
                  className: "sound-volume",
                  children: [
                    o.jsxs("span", {
                      className: "sound-volume__label",
                      children: [
                        "Volume ",
                        o.jsxs("b", {
                          children: [Math.round(e.volume * 100), "%"],
                        }),
                      ],
                    }),
                    o.jsx("input", {
                      type: "range",
                      min: 0,
                      max: 100,
                      step: 5,
                      value: Math.round(e.volume * 100),
                      disabled: !e.on,
                      style: {
                        "--fill": `${e.volume * 100}%`,
                      },
                      onChange: (d) =>
                        t({
                          volume: Number(d.target.value) / 100,
                        }),
                      onPointerUp: (d) => n(e.id, Number(d.target.value) / 100),
                      onKeyUp: (d) => {
                        d.key.startsWith("Arrow") &&
                          n(e.id, Number(d.target.value) / 100);
                      },
                    }),
                  ],
                }),
              ],
            }),
            o.jsxs("div", {
              className: "timer-opts",
              children: [
                o.jsx("span", {
                  className: "sound-panel__title",
                  children: "Timer",
                }),
                o.jsxs("label", {
                  className: "sound-switch auto-row",
                  children: [
                    o.jsxs("span", {
                      className: "auto-row__text",
                      children: [
                        o.jsx("span", {
                          className: "auto-row__name",
                          children: "Auto-start next session",
                        }),
                        o.jsx("span", {
                          className: "auto-row__note",
                          children: `Focus → break → focus, without pressing Start. A long break after every ${Hr.longBreakEvery} focus sessions.`,
                        }),
                      ],
                    }),
                    o.jsx("input", {
                      type: "checkbox",
                      role: "switch",
                      checked: !!AU,
                      onChange: (d) => SU(d.target.checked),
                    }),
                    o.jsx("span", {
                      className: "sound-switch__track",
                      "aria-hidden": "true",
                      children: o.jsx("span", {}),
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
    ],
  });
}
const Ac = "pomodoro-classic:v1:tasks";
function qp() {
  try {
    const e = JSON.parse(localStorage.getItem(Ac) || "null");
    if (e && Array.isArray(e.tasks))
      return {
        tasks: e.tasks,
        hidden: !!e.hidden,
      };
  } catch {}
  return {
    tasks: [],
    hidden: !1,
  };
}
const Jp = () => Math.random().toString(36).slice(2, 10);
function useTasks() {
  const [e, t] = N.useState(qp);
  N.useEffect(() => {
    try {
      localStorage.setItem(Ac, JSON.stringify(e));
    } catch {}
  }, [e]);
  const n = (l) =>
      t((s) => ({
        ...s,
        tasks: l(s.tasks),
      })),
    r = e.tasks.filter((l) => !l.done);
  return {
    update: n,
    tasks: e.tasks,
    open: r,
    current: r[0] ?? null,
    doneCount: e.tasks.length - r.length,
    hidden: e.hidden,
    add: (l) => {
      const s = l.trim();
      s &&
        n((i) => [
          ...i,
          {
            id: Jp(),
            text: s,
            done: !1,
          },
        ]);
    },
    rename: (l, s) => {
      const i = s.trim();
      i &&
        n((u) =>
          u.map((a) =>
            a.id === l
              ? {
                  ...a,
                  text: i,
                }
              : a,
          ),
        );
    },
    remove: (l) => n((s) => s.filter((i) => i.id !== l)),
    move: (l, s, i) =>
      n((u) => {
        if (l === s) return u;
        const a = u.find((d) => d.id === l);
        if (!a) return u;
        const c = u.filter((d) => d.id !== l),
          p = c.findIndex((d) => d.id === s);
        return p < 0 ? u : (c.splice(i ? p + 1 : p, 0, a), c);
      }),
    toggle: (l) =>
      n((s) =>
        s.map((i) =>
          i.id === l
            ? {
                ...i,
                done: !i.done,
              }
            : i,
        ),
      ),
    clear: () =>
      t({
        tasks: [],
        hidden: !1,
      }),
    setHidden: (l) =>
      t((s) => ({
        ...s,
        hidden: l,
      })),
  };
}
const e0 = {
    panelTitle: "Tasks",
    editorTitle: "Tasks",
    editorHint: "Write what you want to get done. Press Enter after each one.",
    placeholder: "Write a task…",
    nowLabel: "Now",
    doneLabel: "Done",
    addLabel: "Add tasks",
    deleteLabel: "Delete task list",
    editLabel: "Edit tasks",
    check: "circle",
  },
  t0 = {
    classic: {},
    hacker: {
      panelTitle: "tasks.todo",
      editorTitle: "tasks --edit",
      editorHint: "Type a task and press Enter. One per line.",
      placeholder: "new task",
      nowLabel: ">> now",
      check: "square",
    },
    scrapbook: {
      panelTitle: "TO DO:",
      editorTitle: "my to-do ♡",
      placeholder: "write a task…",
      nowLabel: "now ♡",
      doneLabel: "done ♡",
      check: "heart",
    },
    doodle: {
      panelTitle: "today ♡",
      editorTitle: "today ♡",
      placeholder: "write a task…",
      nowLabel: "blooming now",
      doneLabel: "done ♡",
      check: "flower",
    },
  },
  n0 = (e) => ({
    ...e0,
    ...t0[e],
  });
function Uc({ shape: e, done: t }) {
  const n = `task-check task-check--${e}${t ? " is-done" : ""}`;
  return e === "heart"
    ? o.jsx("svg", {
        className: n,
        viewBox: "-16 -18 32 28",
        "aria-hidden": "true",
        children: o.jsx("path", {
          d: "M0 6 C -8 -1 -13 -6 -8 -12 C -4 -16 0 -12 0 -9 C 0 -12 4 -16 8 -12 C 13 -6 8 -1 0 6 Z",
        }),
      })
    : e === "flower"
      ? o.jsxs("svg", {
          className: n,
          viewBox: "-26 -26 52 52",
          "aria-hidden": "true",
          children: [
            [0, 72, 144, 216, 288].map((r) =>
              o.jsx(
                "circle",
                {
                  cy: "-12",
                  r: "9.5",
                  transform: `rotate(${r})`,
                },
                r,
              ),
            ),
            o.jsx("circle", {
              className: "task-check__center",
              r: "6",
            }),
          ],
        })
      : o.jsxs("svg", {
          className: n,
          viewBox: "0 0 24 24",
          "aria-hidden": "true",
          children: [
            e === "square"
              ? o.jsx("rect", {
                  x: "3",
                  y: "3",
                  width: "18",
                  height: "18",
                })
              : o.jsx("circle", {
                  cx: "12",
                  cy: "12",
                  r: "9.5",
                }),
            o.jsx("path", {
              className: "task-check__tick",
              d: "M7 12.5l3.2 3.2L17 8.8",
            }),
          ],
        });
}
const Bc = () =>
    o.jsx("svg", {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      className: "ti ti--stroke",
      children: o.jsx("path", {
        d: "M12 5v14M5 12h14",
      }),
    }),
  Wc = () =>
    o.jsxs("svg", {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      className: "ti ti--stroke",
      children: [
        o.jsx("path", {
          d: "M4 7h16",
        }),
        o.jsx("path", {
          d: "M9 7V4.5h6V7",
        }),
        o.jsx("path", {
          d: "M6.5 7l1 13h9l1-13",
        }),
        o.jsx("path", {
          d: "M10 11v5M14 11v5",
        }),
      ],
    }),
  Vc = () =>
    o.jsx("svg", {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      className: "ti ti--stroke",
      children: o.jsx("path", {
        d: "M6 6l12 12M18 6L6 18",
      }),
    }),
  r0 = () =>
    o.jsxs("svg", {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      className: "ti ti--stroke",
      children: [
        o.jsx("path", {
          d: "M4 20h4L19 9l-4-4L4 16z",
        }),
        o.jsx("path", {
          d: "M13.5 6.5l4 4",
        }),
      ],
    }),
  l0 = () =>
    o.jsx("svg", {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      className: "ti",
      children: [8, 16].map((e) =>
        [6, 12, 18].map((t) =>
          o.jsx(
            "circle",
            {
              cx: e,
              cy: t,
              r: "1.7",
              fill: "currentColor",
            },
            `${e}${t}`,
          ),
        ),
      ),
    });
function Hc(e) {
  const [t, n] = N.useState(null),
    r = N.useRef(e);
  r.current = e;
  const l = (a) => [...a.querySelectorAll(":scope > li[data-id]")],
    s = (a, c) => {
      if (a.button !== 0) return;
      a.preventDefault();
      const p = a.currentTarget.closest("ul");
      n(c), document.body.classList.add("is-reordering");
      const d = (y) => {
          const k = l(p),
            g = k.findIndex((h) => h.dataset.id === c);
          let C = null;
          k.forEach((h, f) => {
            const m = h.getBoundingClientRect(),
              x = m.top + m.height / 2;
            f > g &&
              y.clientY > x &&
              (C = {
                id: h.dataset.id,
                after: !0,
              }),
              f < g &&
                y.clientY < x &&
                !C &&
                (C = {
                  id: h.dataset.id,
                  after: !1,
                });
          }),
            C && r.current(c, C.id, C.after);
        },
        v = () => {
          n(null),
            document.body.classList.remove("is-reordering"),
            window.removeEventListener("pointermove", d),
            window.removeEventListener("pointerup", v),
            window.removeEventListener("pointercancel", v);
        };
      window.addEventListener("pointermove", d),
        window.addEventListener("pointerup", v),
        window.addEventListener("pointercancel", v);
    },
    i = (a, c) => {
      if (a.key !== "ArrowUp" && a.key !== "ArrowDown") return;
      a.preventDefault();
      const p = a.currentTarget.closest("ul"),
        d = l(p),
        v = d.findIndex((g) => g.dataset.id === c),
        y = d[a.key === "ArrowUp" ? v - 1 : v + 1];
      if (!y) return;
      r.current(c, y.dataset.id, a.key === "ArrowDown");
      const k = a.currentTarget;
      requestAnimationFrame(() => k.focus());
    };
  return {
    dragId: t,
    handle: (a, c) =>
      o.jsx("button", {
        type: "button",
        className: "task-row__grip",
        onPointerDown: (p) => s(p, a),
        onKeyDown: (p) => i(p, a),
        "aria-label": `Reorder “${c}”. Drag, or use the arrow keys`,
        title: "Drag to reorder",
        children: o.jsx(l0, {}),
      }),
  };
}
const gu = ({ dir: e }) =>
  o.jsx("svg", {
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    className: "ti ti--stroke",
    children: o.jsx("path", {
      d: e === "right" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6",
    }),
  });
function Qc(e, t) {
  if (e.key !== "Tab" || !t) return;
  const n = t.querySelectorAll("button:not([disabled]), input");
  if (!n.length) return;
  const r = n[0],
    l = n[n.length - 1];
  e.shiftKey && document.activeElement === r
    ? (e.preventDefault(), l.focus())
    : !e.shiftKey &&
      document.activeElement === l &&
      (e.preventDefault(), r.focus());
}
function s0({ tasks: e, skin: t, onAdd: n, onDelete: r }) {
  const l = e.tasks.length > 0;
  return o.jsx("div", {
    className: "tasks-cta",
    children: l
      ? o.jsxs("button", {
          type: "button",
          className: "tasks-cta__btn is-delete",
          onClick: r,
          children: [
            o.jsx(Wc, {}),
            o.jsx("span", {
              children: t.deleteLabel,
            }),
          ],
        })
      : o.jsxs("button", {
          type: "button",
          className: "tasks-cta__btn",
          onClick: n,
          "aria-keyshortcuts": "T",
          children: [
            o.jsx("span", {
              className: "tasks-cta__plus",
              children: o.jsx(Bc, {}),
            }),
            o.jsx("span", {
              children: t.addLabel,
            }),
          ],
        }),
  });
}
function i0({
  task: e,
  skin: t,
  onRename: n,
  onRemove: r,
  grip: l,
  dragging: s,
}) {
  const [i, u] = N.useState(!1),
    [a, c] = N.useState(e.text),
    p = N.useRef(null),
    d = N.useRef(!1);
  N.useEffect(() => {
    var y, k;
    i &&
      ((d.current = !1),
      (y = p.current) == null || y.focus(),
      (k = p.current) == null || k.select());
  }, [i]);
  const v = (y, k = !1) => {
    d.current ||
      ((d.current = !0),
      y && a.trim() ? n(a) : c(e.text),
      u(!1),
      k &&
        requestAnimationFrame(() => {
          var g;
          return (g = document.querySelector(".task-new__input")) == null
            ? void 0
            : g.focus();
        }));
  };
  return o.jsxs("li", {
    "data-id": e.id,
    className: `task-row${e.done ? " is-done" : ""}${i ? " is-editing" : ""}${s ? " is-dragging" : ""}`,
    children: [
      i
        ? o.jsx("span", {
            className: "task-row__grip-space",
          })
        : l,
      o.jsx(Uc, {
        shape: t.check,
        done: e.done,
      }),
      i
        ? o.jsxs("span", {
            className: "task-row__edit",
            children: [
              o.jsx("input", {
                ref: p,
                className: "task-row__input",
                value: a,
                maxLength: 140,
                "aria-label": "Edit task",
                onChange: (y) => c(y.target.value),
                onKeyDown: (y) => {
                  y.key === "Enter"
                    ? (y.preventDefault(), v(!0, !0))
                    : y.key === "Escape" &&
                      (y.preventDefault(), y.stopPropagation(), v(!1, !0));
                },
                onBlur: () => v(!0),
              }),
              o.jsx("span", {
                className: "task-row__hint",
                children: "Enter to save · Esc to cancel",
              }),
            ],
          })
        : o.jsx("button", {
            type: "button",
            className: "task-row__text",
            onClick: () => {
              c(e.text), u(!0);
            },
            title: "Click to edit",
            "aria-label": `${e.text}. Edit task`,
            children: e.text,
          }),
      !i &&
        o.jsx("button", {
          type: "button",
          className: "task-row__delete",
          onClick: r,
          "aria-label": `Delete “${e.text}”`,
          children: o.jsx(Vc, {}),
        }),
    ],
  });
}
function o0({ tasks: e, skin: t, onClose: n }) {
  const [r, l] = N.useState(""),
    s = N.useRef(null),
    i = Hc(e.move),
    u = N.useRef(null);
  N.useEffect(() => {
    var p;
    (p = u.current) == null || p.focus();
    const c = (d) => {
      d.key === "Escape" && n(), Qc(d, s.current);
    };
    return (
      window.addEventListener("keydown", c),
      () => window.removeEventListener("keydown", c)
    );
  }, [n]);
  const a = e.tasks.length;
  return o.jsx("div", {
    className: "dialog-backdrop",
    onMouseDown: (c) => c.target === c.currentTarget && n(),
    children: o.jsxs("div", {
      ref: s,
      className: "dialog task-editor",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "task-editor-title",
      children: [
        o.jsxs("div", {
          className: "dialog__head task-editor__head",
          children: [
            o.jsxs("div", {
              children: [
                o.jsx("h2", {
                  id: "task-editor-title",
                  children: t.editorTitle,
                }),
                o.jsx("p", {
                  className: "task-editor__hint",
                  children: t.editorHint,
                }),
              ],
            }),
            o.jsx("button", {
              type: "button",
              className: "icon-btn",
              onClick: n,
              "aria-label": "Close",
              children: o.jsx(Vc, {}),
            }),
          ],
        }),
        o.jsxs("form", {
          className: "task-new",
          onSubmit: (c) => {
            var p;
            c.preventDefault(),
              e.add(r),
              l(""),
              (p = u.current) == null || p.focus();
          },
          children: [
            o.jsx("button", {
              type: "submit",
              className: "task-new__plus",
              "aria-label": "Add task",
              title: "Add task",
              disabled: !r.trim(),
              children: o.jsx(Bc, {}),
            }),
            o.jsx("input", {
              ref: u,
              className: "task-new__input",
              value: r,
              maxLength: 140,
              placeholder: t.placeholder,
              "aria-label": "New task",
              onChange: (c) => l(c.target.value),
            }),
            o.jsx("kbd", {
              className: "task-new__kbd",
              "aria-hidden": "true",
              children: "Enter ↵",
            }),
          ],
        }),
        a > 0 &&
          o.jsx("ul", {
            className: "task-list task-list--editor",
            "aria-label": "Tasks",
            children: e.tasks.map((c) =>
              o.jsx(
                i0,
                {
                  task: c,
                  skin: t,
                  onRename: (p) => e.rename(c.id, p),
                  onRemove: () => e.remove(c.id),
                  grip: i.handle(c.id, c.text),
                  dragging: i.dragId === c.id,
                },
                c.id,
              ),
            ),
          }),
        o.jsxs("div", {
          className: "task-editor__foot",
          children: [
            o.jsx("span", {
              className: "task-editor__count",
              children:
                a === 0
                  ? "No tasks yet"
                  : `${a} task${a === 1 ? "" : "s"} · click a task to edit it`,
            }),
            o.jsx("button", {
              type: "button",
              className: "btn btn--primary task-editor__done",
              onClick: n,
              children: "Done",
            }),
          ],
        }),
      ],
    }),
  });
}
function u0({ count: e, onKeep: t, onDelete: n }) {
  const r = N.useRef(null);
  return (
    N.useEffect(() => {
      var s, i;
      (i =
        (s = r.current) == null ? void 0 : s.querySelector(".confirm__keep")) ==
        null || i.focus();
      const l = (u) => {
        u.key === "Escape" && t(), Qc(u, r.current);
      };
      return (
        window.addEventListener("keydown", l),
        () => window.removeEventListener("keydown", l)
      );
    }, [t]),
    o.jsx("div", {
      className: "dialog-backdrop",
      onMouseDown: (l) => l.target === l.currentTarget && t(),
      children: o.jsxs("div", {
        ref: r,
        className: "dialog confirm",
        role: "alertdialog",
        "aria-modal": "true",
        "aria-labelledby": "confirm-title",
        "aria-describedby": "confirm-text",
        children: [
          o.jsx("span", {
            className: "confirm__icon",
            "aria-hidden": "true",
            children: o.jsx(Wc, {}),
          }),
          o.jsx("h2", {
            id: "confirm-title",
            children: "Delete task list?",
          }),
          o.jsxs("p", {
            id: "confirm-text",
            children: [
              "Are you sure you want to delete ",
              e === 1 ? "your task" : `all ${e} tasks`,
              "?",
              o.jsx("br", {}),
              "This can’t be undone.",
            ],
          }),
          o.jsxs("div", {
            className: "confirm__actions",
            children: [
              o.jsx("button", {
                type: "button",
                className: "btn confirm__keep",
                onClick: t,
                children: "Keep tasks",
              }),
              o.jsx("button", {
                type: "button",
                className: "btn confirm__delete",
                onClick: n,
                children: "Delete",
              }),
            ],
          }),
        ],
      }),
    })
  );
}
function a0() {
  const e = "(max-width: 1180px)",
    [t, n] = N.useState(() => window.matchMedia(e).matches);
  return (
    N.useEffect(() => {
      const r = window.matchMedia(e),
        l = () => n(r.matches);
      return (
        r.addEventListener("change", l),
        () => r.removeEventListener("change", l)
      );
    }, []),
    t
  );
}
function c0({ tasks: e, skin: t, onEdit: n }) {
  const r = N.useRef(null),
    l = a0(),
    s = e.hidden && !l,
    i = Hc(e.move);
  N.useEffect(() => {
    const p = r.current;
    p && (p.inert = s);
  }, [s]);
  const u = e.tasks.length,
    a = e.tasks.filter((p) => p.done),
    c = (p, d) =>
      o.jsxs(
        "li",
        {
          "data-id": p.id,
          className: `task-row${p.done ? " is-done" : ""}${d ? " is-now" : ""}${i.dragId === p.id ? " is-dragging" : ""}`,
          children: [
            p.done
              ? o.jsx("span", {
                  className: "task-row__grip-space",
                })
              : i.handle(p.id, p.text),
            o.jsx("button", {
              type: "button",
              role: "checkbox",
              "aria-checked": p.done,
              className: "task-row__check",
              onClick: () => e.toggle(p.id),
              "aria-label": p.text,
              children: o.jsx(Uc, {
                shape: t.check,
                done: p.done,
              }),
            }),
            o.jsxs("span", {
              className: "task-row__label",
              children: [
                o.jsx("span", {
                  className: "task-row__name",
                  children: p.text,
                }),
                d &&
                  o.jsx("span", {
                    className: "task-row__now",
                    children: t.nowLabel,
                  }),
              ],
            }),
          ],
        },
        p.id,
      );
  return o.jsxs(o.Fragment, {
    children: [
      o.jsxs("aside", {
        ref: r,
        className: `task-panel${s ? " is-hidden" : ""}`,
        "aria-label": "Tasks",
        "aria-hidden": s || void 0,
        children: [
          !l &&
            o.jsx("div", {
              className: "task-panel__edge",
              children: o.jsx("button", {
                type: "button",
                className: "task-panel__hide",
                onClick: () => e.setHidden(!0),
                "aria-label": "Hide tasks",
                title: "Hide tasks",
                children: o.jsx(gu, {
                  dir: "right",
                }),
              }),
            }),
          o.jsxs("div", {
            className: "task-panel__head",
            children: [
              o.jsx("h2", {
                className: "task-panel__title",
                children: t.panelTitle,
              }),
              o.jsxs("span", {
                className: "task-panel__count",
                children: [
                  o.jsx("b", {
                    children: a.length,
                  }),
                  " of ",
                  u,
                  " done",
                ],
              }),
            ],
          }),
          o.jsx("div", {
            className: "task-panel__bar",
            "aria-hidden": "true",
            children: o.jsx("span", {
              style: {
                width: `${u ? (a.length / u) * 100 : 0}%`,
              },
            }),
          }),
          o.jsxs("div", {
            className: "task-panel__scroll",
            children: [
              o.jsx("ul", {
                className: "task-list task-list--panel",
                children: e.open.map((p, d) => c(p, d === 0)),
              }),
              e.open.length === 0 &&
                o.jsx("p", {
                  className: "task-panel__empty",
                  children: "All done — nice work.",
                }),
              a.length > 0 &&
                o.jsxs(o.Fragment, {
                  children: [
                    o.jsx("div", {
                      className: "task-panel__section",
                      children: t.doneLabel,
                    }),
                    o.jsx("ul", {
                      className: "task-list task-list--panel",
                      children: a.map((p) => c(p, !1)),
                    }),
                  ],
                }),
            ],
          }),
          o.jsxs("button", {
            type: "button",
            className: "btn task-panel__edit",
            onClick: n,
            children: [
              o.jsx(r0, {}),
              o.jsx("span", {
                children: t.editLabel,
              }),
            ],
          }),
        ],
      }),
      s &&
        o.jsx("div", {
          className: "task-reveal",
          children: o.jsxs("button", {
            type: "button",
            className: "task-reveal__tab",
            onClick: () => e.setHidden(!1),
            "aria-label": `Show tasks, ${e.open.length} left`,
            children: [
              o.jsx(gu, {
                dir: "left",
              }),
              o.jsxs("span", {
                className: "task-reveal__text",
                children: [t.panelTitle, " · ", e.open.length, " left"],
              }),
            ],
          }),
        }),
    ],
  });
}
const GEAR =
  "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z";
// Default digit weight per theme, and the choices in "Time thickness".
const DW = {
  classic: 700,
  panther: 800,
  hacker: 300,
  scrapbook: 500,
  doodle: 500,
};
const DWS = [
  {
    w: 200,
    name: "Thin",
  },
  {
    w: 300,
    name: "Light",
  },
  {
    w: 500,
    name: "Regular",
  },
  {
    w: 700,
    name: "Bold",
  },
  {
    w: 800,
    name: "Heavy",
  },
];
// Small helper: element with any number of children.
const Hx = (t, p, ...k) =>
  o.jsx(t, {
    ...p,
    children: k.length > 1 ? k : k[0],
  });

// ---------- Focus sounds: generated noise, looped seamlessly ----------
const AMS = [
  {
    id: "white",
    name: "White noise",
    note: "Bright, even hiss",
  },
  {
    id: "pink",
    name: "Pink noise",
    note: "Softer, like steady rain",
  },
  {
    id: "brown",
    name: "Brown noise",
    note: "Deep, warm rumble",
  },
  {
    id: "rain",
    name: "Rain",
    note: "Light rain on a window",
  },
  {
    id: "ocean",
    name: "Ocean",
    note: "Slow waves rolling in",
  },
  {
    id: "fire",
    name: "Fireplace",
    note: "Soft crackle and warmth",
  },
];
const AMI = {
  white:
    "M5 6h.01M11 4h.01M17 7h.01M8 11h.01M14 12h.01M20 12h.01M5 17h.01M11 19h.01M17 18h.01",
  pink: "M2 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0",
  brown: "M5 19v-6M9 19V7M13 19v-9M17 19V5M21 19v-4",
  rain: "M7 15a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19 9a3.5 3.5 0 0 1-.5 6.9H7zM8 19l-1 2M12 19l-1 2M16 19l-1 2",
  ocean:
    "M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2",
  fire: "M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5.5 1 1.5 1.5 2.5 1.5 3.5 1-1.5 1.5-4.5 1.5-8z",
};
let AE = null,
  AD = null,
  AV = 0.4,
  APT = 0;
const ABC = new WeakMap();
function ABf(c, k) {
  let m = ABC.get(c);
  m || ((m = {}), ABC.set(c, m));
  if (m[k]) return m[k];
  const S = c.sampleRate,
    L = S * 8,
    b = c.createBuffer(2, L, S);
  for (let ch = 0; ch < 2; ch++) {
    const x = new Float32Array(L * 2);
    let l = 0,
      b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < L * 2; i++) {
      const w = Math.random() * 2 - 1;
      if (k === "white") x[i] = w * 0.3;
      else if (k === "pink") {
        (b0 = 0.99886 * b0 + w * 0.0555179),
          (b1 = 0.99332 * b1 + w * 0.0750759),
          (b2 = 0.969 * b2 + w * 0.153852),
          (b3 = 0.8665 * b3 + w * 0.3104856),
          (b4 = 0.55 * b4 + w * 0.5329522),
          (b5 = -0.7616 * b5 - w * 0.016898),
          (x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09),
          (b6 = w * 0.115926);
      } else if (k === "brown") (l = (l + 0.02 * w) / 1.02), (x[i] = l * 3.5);
    }
    if (k === "crackle")
      for (let n = 0; n < 16 * 7; n++) {
        const p = Math.floor(Math.random() * (L * 2 - 4e3)),
          q = Math.floor(S * (0.002 + Math.random() * 0.012)),
          A = 0.15 + Math.random() * 0.85;
        for (let j = 0; j < q; j++)
          x[p + j] += (Math.random() * 2 - 1) * A * Math.exp(-j / (q / 4));
      }
    // Equal-power crossfade of the two halves makes the loop point seamless.
    const d = b.getChannelData(ch);
    for (let i = 0; i < L; i++) {
      const f = i / L;
      d[i] = x[i] * Math.sqrt(f) + x[i + L] * Math.sqrt(1 - f);
    }
  }
  return (m[k] = b), b;
}
function ABuild(c, id) {
  const out = c.createGain();
  out.gain.value = 0;
  const src = [];
  const S = (k) => {
    const s = c.createBufferSource();
    return (
      (s.buffer = ABf(c, k)),
      (s.loop = !0),
      s.start(0, Math.random() * 8),
      src.push(s),
      s
    );
  };
  const F = (t, f) => {
    const x = c.createBiquadFilter();
    return (x.type = t), (x.frequency.value = f), x;
  };
  const G = (v) => {
    const g = c.createGain();
    return (g.gain.value = v), g;
  };
  if (id === "white")
    S("white").connect(F("lowpass", 8e3)).connect(G(0.5)).connect(out);
  else if (id === "pink") S("pink").connect(G(0.8)).connect(out);
  else if (id === "rain")
    S("pink")
      .connect(F("highpass", 400))
      .connect(F("lowpass", 7e3))
      .connect(G(0.7))
      .connect(out),
      S("brown").connect(G(0.3)).connect(out);
  else if (id === "ocean") {
    const lp = F("lowpass", 700),
      g = G(0.55);
    S("brown").connect(lp).connect(g).connect(out);
    const w = c.createOscillator();
    (w.frequency.value = 0.09),
      w.connect(G(0.4)).connect(g.gain),
      w.connect(G(500)).connect(lp.frequency),
      w.start(),
      src.push(w),
      S("pink").connect(F("highpass", 1500)).connect(G(0.05)).connect(out);
  } else if (id === "fire")
    S("brown").connect(F("lowpass", 500)).connect(G(0.8)).connect(out),
      S("crackle").connect(F("highpass", 1200)).connect(G(0.55)).connect(out);
  else S("brown").connect(G(0.9)).connect(out);
  return (
    out.connect(c.destination),
    {
      out,
      src,
    }
  );
}
// Play focus sound `id` at volume v (null stops it), with gentle fades.
function AmbSet(id, v) {
  if (!id && !AE) return;
  const c = $c();
  if (!c) return;
  const t = c.currentTime;
  if (AE && AE.id !== id) {
    const z = AE;
    z.out.gain.cancelScheduledValues(t),
      z.out.gain.setTargetAtTime(0, t, 0.3),
      setTimeout(() => {
        z.src.forEach((s) => {
          try {
            s.stop();
          } catch {}
        }),
          z.out.disconnect();
      }, 2e3),
      (AE = null);
  }
  if (!id) return;
  AE ||
    (AE = {
      id,
      ...ABuild(c, id),
    });
  AE.out.gain.cancelScheduledValues(t),
    AE.out.gain.setTargetAtTime(v * 0.6, t, 0.6);
}
// Short preview from the settings, then back to whatever the timer wants.
function Apv(id, v) {
  uu(),
    clearTimeout(APT),
    AmbSet(id, v),
    (APT = setTimeout(() => AmbSet(AD, AV), 4e3));
}
function useAmbient() {
  const [e, t] = N.useState(() => {
    const d = {
      on: !1,
      id: "brown",
      volume: 0.4,
      breaks: !1,
    };
    try {
      const x = JSON.parse(localStorage.getItem(Tt + ":ambient") || "null");
      if (x) {
        const m = {
          ...d,
          ...x,
        };
        return AMS.some((s) => s.id === m.id)
          ? m
          : {
              ...m,
              id: d.id,
            };
      }
    } catch {}
    return d;
  });
  return (
    N.useEffect(() => ss(Tt + ":ambient", e), [e]),
    {
      ...e,
      set: (g) =>
        t((C) => ({
          ...C,
          ...g,
        })),
    }
  );
}

// ---------- Clock & date ----------
function useClock() {
  const [e, t] = N.useState(() => {
    const d = {
      time: !0,
      date: !0,
      h24: !0,
      seconds: !1,
      fmt: "short",
    };
    try {
      const x = JSON.parse(localStorage.getItem(Tt + ":clock") || "null");
      if (x)
        return {
          ...d,
          ...x,
        };
    } catch {}
    return d;
  });
  return (
    N.useEffect(() => ss(Tt + ":clock", e), [e]),
    {
      ...e,
      set: (g) =>
        t((C) => ({
          ...C,
          ...g,
        })),
    }
  );
}
function CkTxt(c, d) {
  const p = (x) => String(x).padStart(2, "0");
  let h = d.getHours();
  const s = c.h24 ? p(h) : String(h % 12 || 12),
    tm = `${s}:${p(d.getMinutes())}${c.seconds ? ":" + p(d.getSeconds()) : ""}${c.h24 ? "" : h < 12 ? " AM" : " PM"}`;
  const dt =
    c.fmt === "long"
      ? d.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
        })
      : c.fmt === "num"
        ? `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
        : d.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          });
  return {
    tm,
    dt,
  };
}
function CK({ cfg: c, className: k }) {
  const [, f] = N.useState(0);
  N.useEffect(() => {
    const t = setInterval(() => f((x) => x + 1), 1e3);
    return () => clearInterval(t);
  }, []);
  if (!c.time && !c.date) return null;
  const { tm, dt } = CkTxt(c, new Date());
  return o.jsxs("div", {
    className: k,
    children: [
      c.time &&
        o.jsx("span", {
          className: "clock__time",
          children: tm,
        }),
      c.date &&
        o.jsx("span", {
          className: "clock__date",
          children: dt,
        }),
    ],
  });
}

// ---------- Settings dialog ----------
const SEC = [
  {
    id: "timer",
    name: "Timer",
    ico: "M20 13a8 8 0 1 1-16 0a8 8 0 0 1 16 0zM12 9v4l2.5 2.5M9.5 2.5h5",
  },
  {
    id: "sounds",
    name: "Sounds",
    ico: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
  },
  {
    id: "focus",
    name: "Focus sounds",
    ico: "M4 14v-2a8 8 0 0 1 16 0v2M3 15.5A1.5 1.5 0 0 1 4.5 14h1A1.5 1.5 0 0 1 7 15.5v3A1.5 1.5 0 0 1 5.5 20h-1A1.5 1.5 0 0 1 3 18.5zM17 15.5a1.5 1.5 0 0 1 1.5-1.5h1a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5z",
  },
  {
    id: "clock",
    name: "Clock & date",
    ico: "M6 5h12a2.5 2.5 0 0 1 2.5 2.5v10A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10A2.5 2.5 0 0 1 6 5zM3.5 10h17M8 3v4M16 3v4",
  },
];
const Ico = (d) =>
  Hx(
    "svg",
    {
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      className: "set-ico",
    },
    Hx("path", {
      d,
    }),
  );
function SwR({ label: a, note: b, checked: c, onChange: d }) {
  return Hx(
    "label",
    {
      className: "set-row",
    },
    Hx(
      "span",
      {
        className: "set-row__text",
      },
      Hx(
        "span",
        {
          className: "set-row__label",
        },
        a,
      ),
      b
        ? Hx(
            "span",
            {
              className: "set-row__note",
            },
            b,
          )
        : null,
    ),
    Hx("input", {
      type: "checkbox",
      role: "switch",
      className: "set-switch__input",
      checked: !!c,
      onChange: (x) => d(x.target.checked),
    }),
    Hx(
      "span",
      {
        className: "set-switch",
        "aria-hidden": "true",
      },
      Hx("span", null),
    ),
  );
}
function StR({
  label: a,
  note: b,
  value: v,
  text: x,
  min: lo,
  max: hi,
  onChange: d,
}) {
  return Hx(
    "div",
    {
      className: "set-row",
    },
    Hx(
      "span",
      {
        className: "set-row__text",
      },
      Hx(
        "span",
        {
          className: "set-row__label",
        },
        a,
      ),
      b
        ? Hx(
            "span",
            {
              className: "set-row__note",
            },
            b,
          )
        : null,
    ),
    Hx(
      "div",
      {
        className: "stepper",
        role: "group",
        "aria-label": a,
      },
      Hx(
        "button",
        {
          type: "button",
          className: "stepper__btn",
          "aria-label": `Less (${a})`,
          disabled: v <= lo,
          onClick: () => d(Math.max(lo, Math.ceil(v) - 1)),
        },
        "−",
      ),
      Hx(
        "span",
        {
          className: "stepper__val",
          "aria-live": "polite",
        },
        x,
      ),
      Hx(
        "button",
        {
          type: "button",
          className: "stepper__btn",
          "aria-label": `More (${a})`,
          disabled: v >= hi,
          onClick: () => d(Math.min(hi, Math.floor(v) + 1)),
        },
        "+",
      ),
    ),
  );
}
function VolR({ value: v, onChange: d, onCommit: m }) {
  const P = (x) => Number(x.target.value) / 100;
  return Hx(
    "label",
    {
      className: "set-vol",
    },
    Hx(
      "span",
      {
        className: "set-vol__head",
      },
      Hx("span", null, "Volume"),
      Hx("b", null, `${Math.round(v * 100)}%`),
    ),
    Hx("input", {
      type: "range",
      min: 0,
      max: 100,
      step: 5,
      value: Math.round(v * 100),
      style: {
        "--fill": `${v * 100}%`,
      },
      onChange: (x) => d(P(x)),
      onPointerUp: (x) => m && m(P(x)),
      onKeyUp: (x) => {
        x.key.startsWith("Arrow") && m && m(P(x));
      },
    }),
  );
}
const PLAY = Hx(
  "svg",
  {
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
  },
  Hx("path", {
    d: "M8 5.5v13l10.5-6.5z",
  }),
);
function SettingsDialog({ onClose: oc, e, am, cl }) {
  const [s, S] = N.useState("timer"),
    R = N.useRef(null),
    OC = N.useRef(oc);
  OC.current = oc;
  N.useEffect(() => {
    const a = R.current && R.current.querySelector(".set-nav__btn.is-active");
    a && a.focus();
    const d = (k) => {
      if (k.key === "Escape") {
        OC.current();
        return;
      }
      if (k.key !== "Tab" || !R.current) return;
      const g = R.current.querySelectorAll(
          "button:not(:disabled), input:not(:disabled)",
        ),
        C = g[0],
        H = g[g.length - 1];
      k.shiftKey && document.activeElement === C
        ? (k.preventDefault(), H.focus())
        : !k.shiftKey &&
          document.activeElement === H &&
          (k.preventDefault(), C.focus());
    };
    return (
      window.addEventListener("keydown", d),
      () => window.removeEventListener("keydown", d)
    );
  }, []);
  const cf = e.cfg,
    sd = e.sound,
    cur = SEC.find((x) => x.id === s);
  let body;
  if (s === "timer")
    body = [
      Hx(
        "p",
        {
          className: "set-label",
          key: "l1",
        },
        "Durations",
      ),
      ...["focus", "short", "long"].map((m) =>
        o.jsx(
          StR,
          {
            label: modeLabels[m],
            value: cf.durations[m],
            text: `${xu(cf.durations[m])} min`,
            min: 1,
            max: 240,
            onChange: (v) => e.setDuration(m, v),
          },
          m,
        ),
      ),
      Hx(
        "p",
        {
          className: "set-label",
          key: "l2",
        },
        "Flow",
      ),
      o.jsx(
        StR,
        {
          label: "Long break after",
          note: "Focus sessions in one cycle",
          value: cf.longBreakEvery,
          text: String(cf.longBreakEvery),
          min: 2,
          max: 8,
          onChange: (v) =>
            e.setCfg({
              longBreakEvery: v,
            }),
        },
        "lb",
      ),
      o.jsx(
        SwR,
        {
          label: "Auto-start next session",
          note: "Focus → break → focus, without pressing Start",
          checked: cf.autoStartNext,
          onChange: e.setAuto,
        },
        "au",
      ),
      o.jsx(
        SwR,
        {
          label: "Keep the timer running when I switch modes",
          note: "Look at a break while focus keeps going",
          checked: cf.keepRunning,
          onChange: (v) =>
            e.setCfg({
              keepRunning: v,
            }),
        },
        "kr",
      ),
      o.jsx(
        SwR,
        {
          label: "Hide controls while the timer runs",
          note: "Tabs, buttons and hints fade away until you pause",
          checked: cf.zen,
          onChange: (v) =>
            e.setCfg({
              zen: v,
            }),
        },
        "zn",
      ),
    ];
  else if (s === "sounds")
    body = [
      o.jsx(
        SwR,
        {
          label: "Play a sound when a session ends",
          note: "Tap a sound to hear it",
          checked: sd.on,
          onChange: (v) =>
            e.setSound({
              on: v,
            }),
        },
        "on",
      ),
      Hx(
        "div",
        {
          className: "set-grid",
          role: "radiogroup",
          "aria-label": "End-of-session sound",
          key: "g",
        },
        ou.map((d) =>
          o.jsxs(
            "button",
            {
              type: "button",
              role: "radio",
              "aria-checked": sd.id === d.id,
              disabled: !sd.on,
              className: `set-card${sd.id === d.id ? " is-selected" : ""}`,
              onClick: () => {
                e.setSound({
                  id: d.id,
                }),
                  e.previewSound(d.id, sd.volume);
              },
              children: [
                Hx(
                  "span",
                  {
                    className: "set-card__play",
                  },
                  PLAY,
                ),
                Hx(
                  "span",
                  {
                    className: "set-card__text",
                  },
                  Hx(
                    "span",
                    {
                      className: "set-card__name",
                    },
                    d.name,
                  ),
                  Hx(
                    "span",
                    {
                      className: "set-card__note",
                    },
                    d.note,
                  ),
                ),
              ],
            },
            d.id,
          ),
        ),
      ),
      o.jsx(
        VolR,
        {
          value: sd.volume,
          onChange: (v) =>
            e.setSound({
              volume: v,
            }),
          onCommit: (v) => e.previewSound(sd.id, v),
        },
        "v",
      ),
    ];
  else if (s === "focus")
    body = [
      o.jsx(
        SwR,
        {
          label: "Play a background sound while I focus",
          note: "Starts with the timer, pauses when it pauses",
          checked: am.on,
          onChange: (v) =>
            am.set({
              on: v,
            }),
        },
        "on",
      ),
      Hx(
        "div",
        {
          className: "set-grid set-grid--3",
          role: "radiogroup",
          "aria-label": "Focus sound",
          key: "g",
        },
        AMS.map((d) =>
          o.jsxs(
            "button",
            {
              type: "button",
              role: "radio",
              "aria-checked": am.id === d.id,
              className: `set-card set-card--tile${am.id === d.id ? " is-selected" : ""}`,
              onClick: () => {
                am.set({
                  id: d.id,
                }),
                  Apv(d.id, am.volume);
              },
              children: [
                Ico(AMI[d.id]),
                Hx(
                  "span",
                  {
                    className: "set-card__text",
                  },
                  Hx(
                    "span",
                    {
                      className: "set-card__name",
                    },
                    d.name,
                  ),
                  Hx(
                    "span",
                    {
                      className: "set-card__note",
                    },
                    d.note,
                  ),
                ),
              ],
            },
            d.id,
          ),
        ),
      ),
      o.jsx(
        VolR,
        {
          value: am.volume,
          onChange: (v) =>
            am.set({
              volume: v,
            }),
          onCommit: (v) => Apv(am.id, v),
        },
        "v",
      ),
      o.jsx(
        SwR,
        {
          label: "Keep playing during breaks",
          checked: am.breaks,
          onChange: (v) =>
            am.set({
              breaks: v,
            }),
        },
        "br",
      ),
    ];
  else
    body = [
      Hx(
        "div",
        {
          className: "set-preview",
          key: "pv",
        },
        Hx(
          "span",
          {
            className: "set-preview__label",
          },
          "Preview · top right",
        ),
        cl.time || cl.date
          ? o.jsx(CK, {
              cfg: cl,
              className: "clock",
            })
          : Hx(
              "span",
              {
                className: "set-row__note",
              },
              "Hidden",
            ),
      ),
      o.jsx(
        SwR,
        {
          label: "Show the current time",
          checked: cl.time,
          onChange: (v) =>
            cl.set({
              time: v,
            }),
        },
        "t",
      ),
      o.jsx(
        SwR,
        {
          label: "Show the date",
          checked: cl.date,
          onChange: (v) =>
            cl.set({
              date: v,
            }),
        },
        "d",
      ),
      o.jsx(
        SwR,
        {
          label: "24-hour time",
          note: "14:32 instead of 2:32 PM",
          checked: cl.h24,
          onChange: (v) =>
            cl.set({
              h24: v,
            }),
        },
        "h",
      ),
      o.jsx(
        SwR,
        {
          label: "Show seconds",
          checked: cl.seconds,
          onChange: (v) =>
            cl.set({
              seconds: v,
            }),
        },
        "s",
      ),
      Hx(
        "p",
        {
          className: "set-label",
          key: "lf",
        },
        "Date format",
      ),
      Hx(
        "div",
        {
          className: "set-seg",
          role: "radiogroup",
          "aria-label": "Date format",
          key: "f",
        },
        [
          ["short", "Tue, Oct 20"],
          ["long", "20 October"],
          ["num", "20.10.2026"],
        ].map(([k, t]) =>
          o.jsx(
            "button",
            {
              type: "button",
              role: "radio",
              "aria-checked": cl.fmt === k,
              className: cl.fmt === k ? "is-selected" : "",
              onClick: () =>
                cl.set({
                  fmt: k,
                }),
              children:
                k === "short"
                  ? CkTxt(
                      {
                        ...cl,
                        fmt: k,
                      },
                      new Date(),
                    ).dt
                  : k === "long"
                    ? CkTxt(
                        {
                          ...cl,
                          fmt: k,
                        },
                        new Date(),
                      ).dt
                    : CkTxt(
                        {
                          ...cl,
                          fmt: k,
                        },
                        new Date(),
                      ).dt,
            },
            k,
          ),
        ),
      ),
    ];
  return Hx(
    "div",
    {
      className: "dialog-backdrop",
      onMouseDown: (x) => x.target === x.currentTarget && oc(),
    },
    Hx(
      "div",
      {
        ref: R,
        className: "dialog settings",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "set-title",
      },
      Hx(
        "nav",
        {
          className: "set-nav",
          "aria-label": "Settings sections",
        },
        Hx(
          "h2",
          {
            id: "set-title",
            className: "set-nav__title",
          },
          "Settings",
        ),
        Hx(
          "div",
          {
            className: "set-nav__list",
          },
          SEC.map((x) =>
            o.jsxs(
              "button",
              {
                type: "button",
                className: `set-nav__btn${s === x.id ? " is-active" : ""}`,
                "aria-current": s === x.id ? "page" : void 0,
                onClick: () => S(x.id),
                children: [Ico(x.ico), x.name],
              },
              x.id,
            ),
          ),
        ),
      ),
      Hx(
        "div",
        {
          className: "set-body",
        },
        Hx("h3", null, cur.name),
        body,
      ),
      Hx(
        "button",
        {
          type: "button",
          className: "icon-btn set-close",
          onClick: oc,
          "aria-label": "Close settings",
        },
        Hx(
          "svg",
          {
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
          },
          Hx("path", {
            d: "M6 6l12 12M18 6L6 18",
          }),
        ),
      ),
    ),
  );
}
const f0 = [
    {
      mode: "focus",
      short: "Focus",
    },
    {
      mode: "short",
      short: "Break",
    },
    {
      mode: "long",
      short: "Long",
    },
  ],
  xu = (e) =>
    Number.isInteger(e) ? String(e) : formatClock(e * 6e4).replace(/^0/, ""),
  d0 = {
    idle: "ready",
    running: "running",
    paused: "paused",
  };
function PomodoroApp() {
  var pe;
  const p = useTasks(),
    desk = useDesk(p),
    e = useTimer(desk.link),
    t = useAppearance(),
    AM = useAmbient(),
    CL = useClock(),
    [n, r] = N.useState(!1),
    [l, s] = N.useState(!1),
    [i, u] = N.useState(!1),
    [a, c] = N.useState(!1),
    d = n0(t.theme),
    v = N.useRef(null),
    y = N.useRef(null),
    k = N.useRef(null),
    [g, C] = N.useState(0),
    h = N.useRef(0);
  h.current = g;
  const AP =
      AM.on &&
      e.real.status === "running" &&
      (e.real.mode === "focus" || AM.breaks),
    AN = (AMS.find((x) => x.id === AM.id) || AMS[2]).name;
  N.useEffect(() => {
    (AD = AP ? AM.id : null), (AV = AM.volume), AmbSet(AD, AV);
  }, [AP, AM.id, AM.volume]);
  const ZA = e.cfg.zen && e.status === "running" && !n && !l && !i && !a;
  const f = e.cfg.longBreakEvery,
    m = e.cycleCount === 0 ? 0 : e.cycleCount % f || f,
    x = e.status === "idle" && e.remainingMs === e.totalMs,
    S = e.status === "running",
    E = N.useCallback(() => {
      u(!1), p.setHidden(!1);
    }, []),
    L = N.useCallback(() => c(!1), []),
    M = N.useCallback(() => {
      r(!1),
        requestAnimationFrame(() => {
          var W;
          return (W = v.current) == null ? void 0 : W.focus();
        });
    }, []);
  N.useEffect(() => {
    const W = (I) => {
      if (desk.page || n || l || i || a || I.metaKey || I.ctrlKey || I.altKey)
        return;
      const te = I.target;
      te.closest("input, textarea") ||
        (I.code === "Space" && !te.closest("button")
          ? (I.preventDefault(), e.toggle())
          : I.code === "KeyR"
            ? e.reset()
            : I.key === "1"
              ? e.setMode("focus")
              : I.key === "2"
                ? e.setMode("short")
                : I.key === "3"
                  ? e.setMode("long")
                  : I.code === "KeyT" && (I.preventDefault(), u(!0)));
    };
    return (
      window.addEventListener("keydown", W),
      () => window.removeEventListener("keydown", W)
    );
  }, [e, n, l, i, a]),
    N.useEffect(() => {
      y.current &&
        (document.documentElement.style.background = getComputedStyle(
          y.current,
        ).backgroundColor);
    }, [t.theme, t.accent, e.mode]);
  let O = "";
  e.lastFinished &&
    e.status === "idle" &&
    (O =
      e.lastFinished.mode !== "focus"
        ? "Break is over"
        : e.mode === "long"
          ? `${f} focus sessions done — time for a long break`
          : "Focus session complete"),
    N.useLayoutEffect(() => {
      const W = () => {
        const te = k.current,
          dr = te == null ? void 0 : te.querySelector(".stage-below"),
          It = document.querySelector(".topbar");
        if (!O || !te || !dr || !It) return C(0);
        const At = h.current,
          j = te.getBoundingClientRect().top + At,
          P =
            dr.getBoundingClientRect().bottom + At - (window.innerHeight - 12),
          V = j - It.getBoundingClientRect().bottom - 8;
        C(Math.max(0, Math.min(P, V)));
      };
      W();
      const I = O
        ? window.setTimeout(() => {
            const te = document.querySelector(".notice");
            te &&
              te.getBoundingClientRect().bottom > window.innerHeight &&
              te.scrollIntoView({
                block: "nearest",
                behavior: "smooth",
              });
          }, 350)
        : 0;
      return (
        window.addEventListener("resize", W),
        () => {
          window.clearTimeout(I), window.removeEventListener("resize", W);
        }
      );
    }, [O, t.theme, p.tasks.length]);
  const z = {
    mode: e.mode,
    status: e.status,
    clock: e.clock,
    progress: e.progress,
    totalMs: e.totalMs,
    cycle: `${m}/${f}`,
    completed: e.totalCompleted,
    onSetTime:
      e.status === "idle" && e.remainingMs === e.totalMs ? e.setTime : null,
    task:
      (e.real.status !== "idle" && e.real.mode === "focus"
        ? e.focusLink?.name
        : desk.link?.name) ?? null,
    bg: e.bg,
    onBack: e.back,
    auto: e.cfg.autoStartNext,
    next: e.next,
  };
  return o.jsxs("div", {
    ref: y,
    className: "app",
    "data-theme": t.theme,
    "data-mode": e.mode,
    "data-bg": e.bg ? e.bg.mode : void 0,
    "data-notice": O ? "shown" : void 0,
    "data-tasks": p.tasks.length === 0 ? "none" : p.hidden ? "hidden" : "shown",
    style: {
      "--progress": e.progress,
      ...Tp(t.accent[t.theme], t.theme),
      ...(t.weight[t.theme]
        ? {
            "--dw": t.weight[t.theme],
          }
        : {}),
    },
    "data-dw": t.weight[t.theme] ? "" : void 0,
    "data-zen": ZA ? "" : void 0,
    children: [
      <Workspace key="workspace" desk={desk} tasks={p} timer={e} />,
      o.jsx("div", {
        className: "backdrop",
        "aria-hidden": "true",
      }),
      t.theme === "scrapbook" && o.jsx(Fp, {}),
      t.theme === "doodle" && o.jsx(Bp, {}),
      o.jsxs("header", {
        className: "topbar",
        children: [
          o.jsxs("div", {
            className: "brand",
            children: [
              <button
                key="menu"
                className="desk-menu"
                aria-label="Open workspace"
                onClick={() => desk.go("Today")}
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 20 20"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.6"
                >
                  <rect x="2" y="3" width="16" height="14" rx="3" />
                  <path d="M8 3v14" />
                </svg>
              </button>,
              o.jsx("span", {
                className: "brand__mark",
                "aria-hidden": "true",
              }),
              o.jsx("span", {
                className: "brand__name",
                children: "Pomodoro",
              }),
              o.jsx(CK, {
                cfg: CL,
                className: "clock clock--narrow",
              }),
            ],
          }),
          o.jsxs("button", {
            ref: v,
            type: "button",
            className: "theme-btn",
            onClick: () => r(!0),
            "aria-haspopup": "dialog",
            "aria-expanded": n,
            children: [
              o.jsxs("svg", {
                viewBox: "0 0 24 24",
                "aria-hidden": "true",
                children: [
                  o.jsx("path", {
                    d: "M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z",
                  }),
                  o.jsx("circle", {
                    cx: "7.5",
                    cy: "11",
                    r: "1.2",
                  }),
                  o.jsx("circle", {
                    cx: "10",
                    cy: "7",
                    r: "1.2",
                  }),
                  o.jsx("circle", {
                    cx: "14.5",
                    cy: "7",
                    r: "1.2",
                  }),
                  o.jsx("circle", {
                    cx: "17",
                    cy: "10.5",
                    r: "1.2",
                  }),
                ],
              }),
              "Theme",
            ],
          }),
          o.jsxs("div", {
            className: "topbar__right",
            children: [
              o.jsx(CK, {
                cfg: CL,
                className: "clock clock--wide",
              }),
              AM.on &&
                o.jsxs("button", {
                  type: "button",
                  className: `amb-chip${AP ? " is-playing" : ""}`,
                  onClick: () =>
                    AM.set({
                      on: !1,
                    }),
                  title: "Turn off the focus sound",
                  "aria-label": `${AN} ${AP ? "is playing" : "is on"}. Turn it off`,
                  children: [
                    o.jsxs("span", {
                      className: "amb-chip__bars",
                      "aria-hidden": "true",
                      children: [
                        o.jsx("i", {}),
                        o.jsx("i", {}),
                        o.jsx("i", {}),
                        o.jsx("i", {}),
                      ],
                    }),
                    o.jsx("span", {
                      className: "amb-chip__name",
                      children: AN,
                    }),
                  ],
                }),
              o.jsx("button", {
                type: "button",
                className: "icon-btn",
                onClick: () => s(!0),
                "aria-haspopup": "dialog",
                "aria-expanded": l,
                "aria-label": "Settings",
                title: "Settings",
                children: o.jsx("svg", {
                  viewBox: "0 0 24 24",
                  "aria-hidden": "true",
                  children: [
                    o.jsx(
                      "circle",
                      {
                        cx: "12",
                        cy: "12",
                        r: "3",
                      },
                      "c",
                    ),
                    o.jsx(
                      "path",
                      {
                        d: GEAR,
                      },
                      "p",
                    ),
                  ],
                }),
              }),
            ],
          }),
        ],
      }),
      o.jsxs("main", {
        className: "stage",
        ref: k,
        style: g
          ? {
              translate: `0 ${-g}px`,
            }
          : void 0,
        children: [
          o.jsx("div", {
            className: "modes",
            role: "radiogroup",
            "aria-label": "Timer mode",
            children: f0.map(({ mode: W, short: I }, te) =>
              o.jsxs(
                "button",
                {
                  type: "button",
                  role: "radio",
                  "aria-checked": e.mode === W,
                  className: `mode${e.mode === W ? " is-active" : ""}`,
                  onClick: () => e.setMode(W),
                  title: `Key ${te + 1}`,
                  "aria-label":
                    e.bg && e.bg.mode === W
                      ? `${modeLabels[W]}, ${e.bg.status === "paused" ? "paused" : "running"} in the background, ${e.bg.clock} left`
                      : e.parked && e.parked[W]
                        ? `${modeLabels[W]}, paused at ${e.parked[W]}`
                        : void 0,
                  children: [
                    o.jsx("span", {
                      className: "mode__full",
                      children: modeLabels[W],
                    }),
                    o.jsx("span", {
                      className: "mode__short",
                      children: I,
                    }),
                    o.jsxs("span", {
                      className: "mode__min",
                      children: [xu(e.cfg.durations[W]), "′"],
                    }),
                    e.bg && e.bg.mode === W
                      ? o.jsxs("span", {
                          className: `mode__bg${e.bg.status === "paused" ? " is-paused" : ""}`,
                          "aria-hidden": "true",
                          children: [o.jsx("i", {}), e.bg.clock],
                        })
                      : e.parked && e.parked[W]
                        ? o.jsxs("span", {
                            className: "mode__bg is-paused",
                            "aria-hidden": "true",
                            children: [o.jsx("i", {}), e.parked[W]],
                          })
                        : null,
                  ],
                },
                W,
              ),
            ),
          }),
          o.jsxs("h1", {
            className: "sr-only",
            children: [modeLabels[e.mode], ": ", e.clock, ", ", d0[e.status]],
          }),
          t.theme === "hacker"
            ? o.jsx(Dp, {
                ...z,
              })
            : t.theme === "scrapbook" || t.theme === "doodle"
              ? o.jsx(Hp, {
                  ...z,
                  variant: t.theme,
                })
              : o.jsx(zp, {
                  ...z,
                }),
          o.jsxs("div", {
            className: "controls",
            children: [
              o.jsxs("button", {
                type: "button",
                className: "btn btn--primary",
                onClick: e.toggle,
                children: [
                  o.jsx("svg", {
                    viewBox: "0 0 24 24",
                    "aria-hidden": "true",
                    children: S
                      ? o.jsx("path", {
                          d: "M6.5 5.5h3.6v13H6.5zM13.9 5.5h3.6v13h-3.6z",
                        })
                      : o.jsx("path", {
                          d: "M8 5.5v13l10.5-6.5z",
                        }),
                  }),
                  o.jsx("span", {
                    className: "btn__label",
                    children: S
                      ? "Pause"
                      : e.status === "paused"
                        ? "Resume"
                        : e.bg
                          ? "Start " +
                            modeLabels[e.mode]
                              .toLowerCase()
                              .replace("short ", "")
                          : "Start",
                  }),
                ],
              }),
              o.jsxs("button", {
                type: "button",
                className: "btn",
                onClick: e.reset,
                disabled: x,
                children: [
                  o.jsxs("svg", {
                    viewBox: "0 0 24 24",
                    "aria-hidden": "true",
                    className: "stroke",
                    children: [
                      o.jsx("path", {
                        d: "M4 12a8 8 0 1 0 2.4-5.7",
                      }),
                      o.jsx("path", {
                        d: "M4 4.5v4h4",
                      }),
                    ],
                  }),
                  o.jsx("span", {
                    className: "btn__label",
                    children: "Reset",
                  }),
                ],
              }),
            ],
          }),
          o.jsxs("div", {
            className: "track",
            children: [
              o.jsx("div", {
                className: "dots",
                role: "img",
                "aria-label": `${m} of ${f} focus sessions in this cycle`,
                children: Array.from(
                  {
                    length: f,
                  },
                  (W, I) =>
                    o.jsx(
                      "span",
                      {
                        className: `dot${I < m ? " is-done" : ""}`,
                      },
                      I,
                    ),
                ),
              }),
              o.jsxs("span", {
                children: [
                  "Completed: ",
                  o.jsx("b", {
                    children: e.totalCompleted,
                  }),
                ],
              }),
            ],
          }),
          o.jsxs("div", {
            className: "stage-below",
            children: [
              o.jsx(s0, {
                tasks: p,
                skin: d,
                onAdd: () => u(!0),
                onDelete: () => c(!0),
              }),
              O &&
                o.jsxs("div", {
                  className: "notice",
                  role: "status",
                  "aria-live": "polite",
                  children: [
                    o.jsxs("div", {
                      className: "notice__text",
                      children: [
                        o.jsx("b", {
                          children: O,
                        }),
                        o.jsxs("span", {
                          children: [
                            "Up next: ",
                            modeLabels[e.mode].toLowerCase(),
                            " · ",
                            xu(e.cfg.durations[e.mode]),
                            " min",
                          ],
                        }),
                      ],
                    }),
                    o.jsxs("div", {
                      className: "notice__actions",
                      children: [
                        o.jsx("button", {
                          type: "button",
                          className: "btn btn--primary btn--small",
                          onClick: e.start,
                          children: o.jsx("span", {
                            className: "btn__label",
                            children: "Start",
                          }),
                        }),
                        o.jsx("button", {
                          type: "button",
                          className: "btn btn--small",
                          onClick: e.dismiss,
                          children: o.jsx("span", {
                            className: "btn__label",
                            children: "Later",
                          }),
                        }),
                      ],
                    }),
                  ],
                }),
            ],
          }),
        ],
      }),
      p.tasks.length > 0 &&
        o.jsx(c0, {
          tasks: p,
          skin: d,
          onEdit: () => u(!0),
        }),
      o.jsxs("footer", {
        className: "hints",
        "aria-hidden": "true",
        children: [
          o.jsxs("span", {
            children: [
              o.jsx("kbd", {
                children: "Space",
              }),
              " start/pause",
            ],
          }),
          o.jsxs("span", {
            children: [
              o.jsx("kbd", {
                children: "R",
              }),
              " reset",
            ],
          }),
          o.jsxs("span", {
            children: [
              o.jsx("kbd", {
                children: "1",
              }),
              o.jsx("kbd", {
                children: "2",
              }),
              o.jsx("kbd", {
                children: "3",
              }),
              " modes",
            ],
          }),
          o.jsxs("span", {
            children: [
              o.jsx("kbd", {
                children: "T",
              }),
              " tasks",
            ],
          }),
        ],
      }),
      i &&
        o.jsx(o0, {
          tasks: p,
          skin: d,
          onClose: E,
        }),
      a &&
        o.jsx(u0, {
          count: p.tasks.length,
          onKeep: L,
          onDelete: () => {
            p.clear(), c(!1);
          },
        }),
      o.jsx(Zp, {
        open: n,
        onClose: M,
        theme: t.theme,
        accent: t.accent,
        setTheme: t.setTheme,
        setAccent: t.setAccent,
        weight: t.weight,
        setWeight: t.setWeight,
      }),
      l &&
        o.jsx(SettingsDialog, {
          onClose: () => s(!1),
          e: e,
          am: AM,
          cl: CL,
        }),
    ],
  });
}
zc(document.getElementById("root")).render(
  o.jsx(N.StrictMode, {
    children: o.jsx(PomodoroApp, {}),
  }),
);
