(function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      (t.credentials =
        e.crossOrigin === `use-credentials`
          ? `include`
          : e.crossOrigin === `anonymous`
            ? `omit`
            : `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})();
function e(e, t = !1) {
  return window.__TAURI_INTERNALS__.transformCallback(e, t);
}
async function t(e, t = {}, n) {
  const result = await window.__TAURI_INTERNALS__.invoke(e, t, n);
  const rows = todoReceiveTasks(e,result);
  if (rows === todoRows && Array.isArray(result))
    C = await window.__TAURI_INTERNALS__.invoke("list_upcoming").catch(() => C);
  return rows;
}
var n;
(function (e) {
  ((e.Nsis = `nsis`),
    (e.Msi = `msi`),
    (e.Deb = `deb`),
    (e.Rpm = `rpm`),
    (e.AppImage = `appimage`),
    (e.App = `app`));
})((n ||= {}));
async function r() {
  return t(`plugin:app|version`);
}
var i;
(function (e) {
  ((e.WINDOW_RESIZED = `tauri://resize`),
    (e.WINDOW_MOVED = `tauri://move`),
    (e.WINDOW_CLOSE_REQUESTED = `tauri://close-requested`),
    (e.WINDOW_DESTROYED = `tauri://destroyed`),
    (e.WINDOW_FOCUS = `tauri://focus`),
    (e.WINDOW_BLUR = `tauri://blur`),
    (e.WINDOW_SCALE_FACTOR_CHANGED = `tauri://scale-change`),
    (e.WINDOW_THEME_CHANGED = `tauri://theme-changed`),
    (e.WINDOW_CREATED = `tauri://window-created`),
    (e.WINDOW_SUSPENDED = `tauri://suspended`),
    (e.WINDOW_RESUMED = `tauri://resumed`),
    (e.WEBVIEW_CREATED = `tauri://webview-created`),
    (e.DRAG_ENTER = `tauri://drag-enter`),
    (e.DRAG_OVER = `tauri://drag-over`),
    (e.DRAG_DROP = `tauri://drag-drop`),
    (e.DRAG_LEAVE = `tauri://drag-leave`));
})((i ||= {}));
async function a(e, n) {
  (window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener(e, n),
    await t(`plugin:event|unlisten`, { event: e, eventId: n }));
}
async function o(n, r, i) {
  return t(`plugin:event|listen`, {
    event: n,
    target:
      typeof i?.target == `string`
        ? { kind: `AnyLabel`, label: i.target }
        : (i?.target ?? { kind: `Any` }),
    handler: e(r),
  }).then((e) => async () => a(n, e));
}
var s = 0;
function c(e) {
  s = Number.isFinite(e) ? e : 0;
}
function l() {
  return new Date(Date.now() + s);
}
var u = (e) =>
    `${String(e.getHours()).padStart(2, `0`)}:${String(e.getMinutes()).padStart(2, `0`)}`,
  d = (e) => new Date(e.getFullYear(), e.getMonth(), e.getDate()).getTime();
function f(e, t = l()) {
  return Math.round((d(t) - d(new Date(e))) / 864e5);
}
function p(e = l()) {
  let t = (e) => String(e).padStart(2, `0`);
  return `${e.getFullYear()}-${t(e.getMonth() + 1)}-${t(e.getDate())}`;
}
function m(e, t = l()) {
  let n = new Date(e);
  if (Number.isNaN(n.getTime())) return ``;
  let r = -f(e, t);
  return r === 0
    ? `今天 ${u(n)}`
    : r === 1
      ? `明天 ${u(n)}`
      : r === -1
        ? `昨天 ${u(n)}`
        : `${n.getMonth() + 1}月${n.getDate()}日`;
}
function h(e, t = l()) {
  return !!e && new Date(e).getTime() < t.getTime();
}
var g = {
    "！": `!`,
    "＠": `@`,
    "＃": `#`,
    "＄": `$`,
    "１": `1`,
    "２": `2`,
    "３": `3`,
    "４": `4`,
  },
  _ = { "!": 1, "@": 2, "#": 3, $: 4 };
function v(e) {
  let t = e.replace(/[！＠＃＄１-４]/g, (e) => g[e]),
    n = t.match(/\s*!\s*([1-4])\s*$/),
    r = n ? Number(n[1]) : 0;
  return (
    n || ((n = t.match(/\s+!\s*([!@#$])\s*$/)), n && (r = _[n[1]])),
    n
      ? { title: e.slice(0, n.index).trim(), quadrant: r, matched: !0 }
      : { title: e.trim(), quadrant: 0, matched: !1 }
  );
}
function y(e) {
  return e === 0 ? 5 : e;
}
function b(e = l()) {
  let t = `日一二三四五六`[e.getDay()];
  return `${e.getMonth() + 1}月${e.getDate()}日 周${t}`;
}
function x(e, t) {
  let n = Math.max(
    0,
    Math.floor((new Date(t).getTime() - new Date(e).getTime()) / 6e4),
  );
  if (Number.isNaN(n) || n < 1) return `不到 1 分钟`;
  if (n < 60) return `${n} 分`;
  let r = Math.floor(n / 60);
  if (r < 24) return n % 60 == 0 ? `${r} 小时` : `${r} 小时 ${n % 60} 分`;
  let i = Math.floor(r / 24);
  return r % 24 == 0 ? `${i} 天` : `${i} 天 ${r % 24} 小时`;
}
function S(e, t = l()) {
  let n = new Date(e);
  return f(e, t) <= 1 ? u(n) : `${n.getMonth() + 1}/${n.getDate()} ${u(n)}`;
}
var C = [];
function w() {
  return C;
}
async function T(e, n) { return t(e, n); }
var E = {
    list: () => T(`list_tasks`),
    create: (e, t, n = null) =>
      T(`create_task`, { title: e, quadrant: t, dueAt: n }),
    parseDue: (e) => t(`parse_due`, { text: e }),
    makeDue: (e, n) => t(`make_due`, { date: e, time: n }),
    scanDue: () => t(`scan_due`),
    skipDueScan: (e) => t(`skip_due_scan`, { ids: e }),
    setDue: (e, t) => T(`set_due_task`, { id: e, dueAt: t }),
    snooze: (e, t, n) => T(`snooze_task`, { id: e, kind: t, minutes: n }),
    star: (e, t) => T(`star_task`, { id: e, on: t }),
    complete: (e) => T(`complete_task`, { id: e }),
    reopen: (e) => T(`reopen_task`, { id: e }),
    setQuadrant: (e, t, n = null) =>
      T(`set_quadrant`, { id: e, q: t, order: n }),
    setNote: (e, t) => T(`set_note_task`, { id: e, text: t }),
    reorder: (e, t, n) => T(`reorder_task`, { id: e, anchor: t, after: n }),
    rename: (e, t) => T(`rename_task`, { id: e, title: t }),
    remove: (e) => T(`delete_task`, { id: e }),
    restore: (e) => T(`restore_task`, { id: e }),
    setRepeat: (e, t) => T(`set_repeat_task`, { id: e, rule: t }),
    stopRepeat: (e) => T(`stop_repeat_task`, { id: e }),
    restoreRepeat: (e, t) => T(`restore_repeat_task`, { id: e, repeat: t }),
    skipRepeat: (e) => T(`skip_repeat_task`, { id: e }),
    dataUpgraded: () => t(`data_upgraded`),
    settings: () => t(`get_settings`),
    clockOffsetMs: () => t(`clock_offset_ms`),
    setPinned: (e) => t(`set_pinned`, { pinned: e }),
    setView: (e) => t(`set_view`, { view: e }),
    hideWindow: () => t(`hide_window`),
    windowMode: () => t(`get_window_mode`),
    glassOff: () => t(`get_glass_off`),
    takeBriefing: () => t(`take_briefing`),
    finishBriefing: () => t(`finish_briefing`),
    startupNotice: () => t(`take_startup_notice`),
    setOpacity: (e, n) => t(`set_opacity`, { opacity: e, save: n }),
    autostart: () => t(`get_autostart`),
    autostartProblem: () => t(`get_autostart_problem`),
    setHotkey: (e) => t(`set_hotkey`, { hotkey: e }),
    pauseHotkey: () => t(`pause_hotkey`),
    resumeHotkey: () => t(`resume_hotkey`),
    hotkeyRegistered: () => t(`hotkey_registered`),
    setCollapseMode: (e) => t(`set_collapse_mode`, { mode: e }),
    startDrag: (e, n) => t(`start_drag`, { x: e, y: n }),
    setEdgeHold: (e, n) => t(`set_edge_hold`, { hold: e, reason: n }),
    setClickAwayHold: (e) => t(`set_click_away_hold`, { hold: e }),
    edgeReveal: () => t(`edge_reveal`),
    setAutostart: (e) => t(`set_autostart`, { on: e }),
    loadDraft: () => t(`load_draft`),
    saveDraft: (e) => t(`save_draft`, { draft: e }),
    clearDraft: () => t(`clear_draft`),
    flatOrder: () => t(`get_flat_order`),
    reorderFlat: (e, n, r) => t(`reorder_flat`, { ids: e, id: n, index: r }),
    setSimpleMode: (e, t) => T(`set_simple_mode`, { on: e, ids: t }),
    setQuadrantNames: (e) => t(`set_quadrant_names`, { names: e }),
    setGrain: (e) => t(`set_grain`, { grain: e }),
    reorderByDate: async (e) => {
      let n = await t(`reorder_by_date`, { quadrant: e });
      return ((n.tasks = await T(`list_tasks`)), n);
    },
    restoreOrder: (e) => T(`restore_order`, { before: e }),
    saveFlatByDate: (e, n, r) =>
      t(`save_flat_by_date`, { ids: e, moved: n, undo: r }),
  },
  D = (e, t = `none`) =>
    `<svg class="icon" viewBox="0 0 16 16" fill="${t}" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e}</svg>`,
  ee = `<path d="M8 2.3l1.7 3.5 3.8.5-2.75 2.65.65 3.8L8 10.95l-3.4 1.8.65-3.8L2.5 6.3l3.8-.5z"/>`,
  O = {
    check: D(`<path d="M3.5 8.4l2.9 2.9 6.1-6.6"/>`),
    clock: D(`<circle cx="8" cy="8" r="5.6"/><path d="M8 4.9v3.3l2.1 1.3"/>`),
    sort: D(
      `<path d="M2.6 4h6.2M2.6 8h4.6M2.6 12h3"/><path d="M11.8 3v10"/><path d="M9.8 11l2 2 2-2"/>`,
    ),
    star: D(ee),
    starFilled: D(ee, `currentColor`),
    pencil: D(
      `<path d="M10.4 2.9l2.7 2.7-7.3 7.3-3.3.6.6-3.3z"/><path d="M9.2 4.1l2.7 2.7"/>`,
    ),
    trash: D(
      `<path d="M2.8 4.4h10.4"/><path d="M6.3 4.4V2.8h3.4v1.6"/><path d="M4.3 4.4l.6 8.8h6.2l.6-8.8"/>`,
    ),
    repeat: D(
      `<path d="M2.9 7.3a5.1 5.1 0 0 1 9-2.9"/><path d="M12.4 1.9v2.8H9.6"/><path d="M13.1 8.7a5.1 5.1 0 0 1-9 2.9"/><path d="M3.6 14.1v-2.8h2.8"/>`,
    ),
    note: D(
      `<path d="M4 2.5h8a.8.8 0 0 1 .8.8v9.4a.8.8 0 0 1-.8.8H4a.8.8 0 0 1-.8-.8V3.3a.8.8 0 0 1 .8-.8z"/><path d="M5.6 5.6h4.8M5.6 8h4.8M5.6 10.4h2.8"/>`,
    ),
    cross: D(`<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>`),
    pin: D(
      `<path d="M5.6 2.5h4.8"/><path d="M6.4 2.5l-.5 4.3-1.9 2.2h8l-1.9-2.2-.5-4.3"/><path d="M8 9v4.6"/>`,
    ),
    back: D(`<path d="M10 3.2L5.2 8l4.8 4.8"/>`),
    gear: D(
      `<path d="M6 3.65Q6.56 3.42 6.66 2.83L6.72 2.54Q6.85 1.81 7.6 1.81L8.4 1.81Q9.15 1.81 9.28 2.54L9.34 2.83Q9.44 3.42 10 3.65L9.66 3.51Q10.22 3.74 10.71 3.4L10.95 3.23Q11.57 2.81 12.1 3.34L12.66 3.9Q13.19 4.43 12.77 5.05L12.6 5.29Q12.26 5.78 12.49 6.34L12.35 6Q12.58 6.56 13.17 6.66L13.46 6.72Q14.19 6.85 14.19 7.6L14.19 8.4Q14.19 9.15 13.46 9.28L13.17 9.34Q12.58 9.44 12.35 10L12.49 9.66Q12.26 10.22 12.6 10.71L12.77 10.95Q13.19 11.57 12.66 12.1L12.1 12.66Q11.57 13.19 10.95 12.77L10.71 12.6Q10.22 12.26 9.66 12.49L10 12.35Q9.44 12.58 9.34 13.17L9.28 13.46Q9.15 14.19 8.4 14.19L7.6 14.19Q6.85 14.19 6.72 13.46L6.66 13.17Q6.56 12.58 6 12.35L6.34 12.49Q5.78 12.26 5.29 12.6L5.05 12.77Q4.43 13.19 3.9 12.66L3.34 12.1Q2.81 11.57 3.23 10.95L3.4 10.71Q3.74 10.22 3.51 9.66L3.65 10Q3.42 9.44 2.83 9.34L2.54 9.28Q1.81 9.15 1.81 8.4L1.81 7.6Q1.81 6.85 2.54 6.72L2.83 6.66Q3.42 6.56 3.65 6L3.51 6.34Q3.74 5.78 3.4 5.29L3.23 5.05Q2.81 4.43 3.34 3.9L3.9 3.34Q4.43 2.81 5.05 3.23L5.29 3.4Q5.78 3.74 6.34 3.51z"/><circle cx="8" cy="8" r="2.1"/>`,
    ),
  };
