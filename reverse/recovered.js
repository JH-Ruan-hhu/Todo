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
  return window.__TAURI_INTERNALS__.invoke(e, t, n);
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
async function T(e, n) {
  let r = await t(e, n);
  return (
    (C = await t(`list_upcoming`).catch(() => C)),
    c(await t(`clock_offset_ms`).catch(() => 0)),
    r
  );
}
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
    takeUpdateStatus: () => t(`take_update_status`),
    setAutoUpdate: (e) => t(`set_auto_update`, { on: e }),
    setOpacity: (e, n) => t(`set_opacity`, { opacity: e, save: n }),
    autostart: () => t(`get_autostart`),
    autostartProblem: () => t(`get_autostart_problem`),
    checkUpdate: () => t(`check_update`),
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
    skipUpdate: () => t(`skip_update`),
    openUpdatePage: () => t(`open_update_page`),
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
function te(e, t) {
  let n = document.createElement(`template`);
  n.innerHTML = e;
  let r = document.createElement(`span`);
  r.textContent = t;
  let i = document.createDocumentFragment();
  return (i.append(n.content, r), i);
}
var ne = [1, 2, 3, 4, 0],
  k = 6,
  re = null,
  ie = null;
function ae() {
  return re !== null;
}
function A() {
  (document.documentElement.classList.remove(`menu-open`),
    ie?.(),
    (ie = null),
    re?.remove(),
    (re = null));
}
function j(e, t, n, r = ``, i = ``) {
  let a = document.createElement(`button`);
  ((a.type = `button`),
    (a.className = `ctx-menu__item ${i}`.trim()),
    a.setAttribute(`role`, `menuitem`));
  let o = document.createElement(`span`);
  ((o.className = `ctx-menu__icon`), (o.innerHTML = e));
  let s = document.createElement(`span`);
  if (
    ((s.className = `ctx-menu__text`), (s.textContent = t), a.append(o, s), r)
  ) {
    let e = document.createElement(`span`);
    ((e.className = `ctx-menu__key`), (e.textContent = r), a.append(e));
  }
  return (
    a.addEventListener(`click`, () => {
      (A(), n());
    }),
    a
  );
}
var oe = 4;
function se(e, t, n, r) {
  A();
  let i = document.createElement(`div`);
  ((i.className = `ctx-menu`), i.setAttribute(`role`, `menu`));
  for (let t of e) {
    let e = j(t.icon, t.label, t.run);
    ((e.dataset.action = t.action), i.append(e));
  }
  (document.body.append(i),
    (re = i),
    document.documentElement.classList.add(`menu-open`));
  let a = ce(i.offsetWidth, i.offsetHeight, t, n, r);
  ((i.style.left = `${a.left}px`), (i.style.top = `${a.top}px`));
  let o = (e) => {
      i.contains(e.target) || A();
    },
    s = (e) => {
      (e.key === `Escape` && (e.preventDefault(), A()),
        e.stopImmediatePropagation());
    },
    c = () => A();
  (document.addEventListener(`pointerdown`, o, !0),
    document.addEventListener(`keydown`, s, !0),
    document.addEventListener(`wheel`, c, !0),
    window.addEventListener(`resize`, c),
    (ie = () => {
      (document.removeEventListener(`pointerdown`, o, !0),
        document.removeEventListener(`keydown`, s, !0),
        document.removeEventListener(`wheel`, c, !0),
        window.removeEventListener(`resize`, c));
    }));
}
function ce(e, t, n, r, i) {
  let a = (t) => Math.max(k, Math.min(t, innerWidth - e - k)),
    o = (e) => Math.max(k, Math.min(e, innerHeight - t - k));
  if (i) {
    let r = a(n);
    if (i.bottom + oe + t <= innerHeight - k)
      return { left: r, top: i.bottom + oe };
    if (i.top - oe - t >= k) return { left: r, top: i.top - oe - t };
    if (i.right + oe + e <= innerWidth - k)
      return { left: i.right + oe, top: o(i.top) };
    if (i.left - oe - e >= k) return { left: i.left - oe - e, top: o(i.top) };
  }
  return { left: a(n), top: o(r) };
}
function le(e, t, n, r, i, a = { done: !1, hasDue: !1, starred: !1 }, o) {
  let s = a.done;
  A();
  let c = document.createElement(`div`);
  ((c.className = `ctx-menu`), c.setAttribute(`role`, `menu`));
  let l = () => {
      let e = document.createElement(`div`);
      return ((e.className = `ctx-menu__sep`), e);
    },
    u = j(O.check, s ? `撤销完成` : `完成`, () => e.toggle(t), `Enter`);
  if (((u.dataset.action = `toggle`), c.append(u), !s)) {
    let n = j(O.clock, a.hasDue ? `修改时间…` : `设置时间…`, () =>
      e.setTime(t),
    );
    if (((n.dataset.action = `set-time`), c.append(n), a.hasDue)) {
      let n = j(O.clock, `清除时间`, () => e.clearTime(t), ``, `is-dim-icon`);
      ((n.dataset.action = `clear-time`), c.append(n));
    }
  }
  if (a.repeat && a.repeat !== `hidden`) {
    let n = j(O.repeat, `循环…`, () => e.repeat(t));
    ((n.dataset.action = `repeat`),
      a.repeat === `disabled` &&
        ((n.disabled = !0),
        (n.title = `数据升级没完成，循环这次先不能用，下次启动会再试`)),
      c.append(n));
  }
  if (!s) {
    let n = j(
      a.starred ? O.starFilled : O.star,
      a.starred ? `取消今日焦点` : `今日焦点`,
      () => e.star(t, !a.starred),
    );
    ((n.dataset.action = `star`), c.append(n));
  }
  let d = document.createElement(`div`);
  d.className = `ctx-menu__move`;
  let f = document.createElement(`span`);
  ((f.className = `ctx-menu__move-label`), (f.textContent = `移到`));
  let p = document.createElement(`span`);
  p.className = `ctx-menu__dots`;
  for (let r of ne) {
    let i = document.createElement(`button`);
    ((i.type = `button`),
      (i.className = `ctx-menu__q`),
      i.classList.toggle(`is-current`, r === n),
      (i.dataset.q = String(r)),
      (i.title = `${e.names[r]}　${r}`),
      i.setAttribute(`aria-label`, e.names[r]),
      i.setAttribute(`role`, `menuitem`),
      i.addEventListener(`click`, () => {
        (A(), r !== n && e.moveTo(t, r));
      }),
      p.append(i));
  }
  d.append(f, p);
  let m = j(O.sort, `按日期整理`, () => e.sortByDate(t));
  if (
    ((m.dataset.action = `by-date`),
    a.hideMove
      ? c.append(l(), ...(s ? [] : [m, l()]))
      : c.append(l(), d, ...(s ? [] : [m]), l()),
    a.note)
  ) {
    let n = j(O.note, a.note === `edit` ? `编辑备注` : `添加备注`, () =>
      e.note(t),
    );
    ((n.dataset.action = `note`),
      a.note === `disabled` &&
        ((n.disabled = !0),
        (n.title = `数据升级没完成，备注这次先不能用，下次启动会再试`)),
      c.append(n));
  }
  (c.append(
    j(O.pencil, `重命名`, () => e.rename(t), `F2`),
    j(O.trash, `删除`, () => e.remove(t), `Del`, `is-danger`),
  ),
    document.body.append(c),
    (re = c),
    document.documentElement.classList.add(`menu-open`));
  let h = ce(c.offsetWidth, c.offsetHeight, r, i, o);
  ((c.style.left = `${h.left}px`), (c.style.top = `${h.top}px`));
  let g = Array.from(
      c.querySelectorAll(`.ctx-menu__item, .ctx-menu__q`),
    ).filter((e) => !e.disabled),
    _ = (e) => {
      c.contains(e.target) || A();
    },
    v = (e) => {
      if (e.key === `Escape`)
        (e.preventDefault(), e.stopImmediatePropagation(), A());
      else if (e.key === `ArrowDown` || e.key === `ArrowUp`) {
        (e.preventDefault(), e.stopImmediatePropagation());
        let t = g.indexOf(document.activeElement),
          n = e.key === `ArrowDown` ? 1 : -1;
        g[(t + n + g.length) % g.length].focus();
      } else
        (e.key === `Enter` && g.includes(document.activeElement),
          e.stopImmediatePropagation());
    },
    y = () => A();
  (document.addEventListener(`pointerdown`, _, !0),
    document.addEventListener(`keydown`, v, !0),
    document.addEventListener(`wheel`, y, !0),
    window.addEventListener(`resize`, y),
    (ie = () => {
      (document.removeEventListener(`pointerdown`, _, !0),
        document.removeEventListener(`keydown`, v, !0),
        document.removeEventListener(`wheel`, y, !0),
        window.removeEventListener(`resize`, y));
    }));
}
var ue = `cubic-bezier(0.32, 0.72, 0, 1)`;
function de(e) {
  let t = e.getBoundingClientRect(),
    n = getComputedStyle(e),
    r =
      (n.transform === `none` ? 0 : new DOMMatrix(n.transform).m42) +
      (parseFloat(n.translate.split(` `)[1] ?? `0`) || 0);
  return new DOMRect(t.left, t.top - r, t.width, t.height);
}
function fe(e) {
  let [t, n, r, i] = [0.32, 0.72, 0, 1],
    a = (e, t, n) =>
      3 * e * n * (1 - n) ** 2 + 3 * t * n * n * (1 - n) + n ** 3;
  if (e <= 0) return 0;
  if (e >= 1) return 1;
  let o = 0,
    s = 1,
    c = e;
  for (let n = 0; n < 30; n++)
    ((c = (o + s) / 2), a(t, r, c) < e ? (o = c) : (s = c));
  return a(n, i, c);
}
function M(e) {
  let t = getComputedStyle(document.documentElement).getPropertyValue(e).trim(),
    n = parseFloat(t) || 0;
  return /\ds$/.test(t) && !t.endsWith(`ms`) ? n * 1e3 : n;
}
function pe() {
  return matchMedia(`(prefers-reduced-motion: reduce)`).matches;
}
var me = `--dur-fast`,
  he = 4,
  ge = 28,
  N = null,
  _e = !1;
function ve() {
  return !!N?.ghost;
}
var ye = -1 / 0;
function be() {
  return performance.now() - ye < 500;
}
function xe() {
  let e = _e;
  return ((_e = !1), e);
}
function Se(e, t) {
  return Promise.race([
    e.finished.then(
      () => {},
      () => {},
    ),
    new Promise((e) => setTimeout(e, t + 400)),
  ]);
}
function Ce(e, t) {
  if (pe()) return t();
  let n = new Map(e.map((e) => [e, e.getBoundingClientRect().top]));
  t();
  for (let t of e) {
    if (!t.isConnected) continue;
    let e = n.get(t) - t.getBoundingClientRect().top;
    Math.abs(e) < 0.5 ||
      t.animate([{ translate: `0 ${e}px` }, { translate: `0 0` }], {
        duration: M(`--dur`),
        easing: ue,
      });
  }
}
function we(e) {
  e.listEl.addEventListener(`pointerdown`, (t) => {
    if (t.button !== 0 || N) return;
    let r = t.target;
    if (
      r.closest(`.rename`) ||
      r.closest(`.task__check`) ||
      e.listEl.querySelector(`.is-editing, .is-editing-note`)
    )
      return;
    let i, a, o;
    if (e.isActive()) {
      a = r.closest(`.quad__item`);
      let e = a?.closest(`.quad`);
      if (!a || !e) return;
      ((i = `quadrant`), (o = Number(e.dataset.q)));
    } else if (e.listActive()) {
      if (
        ((a = r.closest(`.task[data-id]`)),
        !a || r.closest(`button, input, .task__suggest`))
      )
        return;
      ((i = `list`), (o = Number(a.dataset.q)));
    } else return;
    ((N = {
      mode: i,
      id: a.dataset.id,
      origin: a,
      originQ: o,
      pointerId: t.pointerId,
      startX: t.clientX,
      startY: t.clientY,
      x: t.clientX,
      y: t.clientY,
      rect: a.getBoundingClientRect(),
      ghost: null,
      gw: 0,
      gh: 0,
      target: null,
      slot: null,
      index: 0,
      startIndex: 0,
      scrollRaf: 0,
    }),
      e.select(N.id),
      document.addEventListener(`pointermove`, n),
      document.addEventListener(`pointerup`, _),
      document.addEventListener(`pointercancel`, y),
      window.addEventListener(`blur`, y),
      document.addEventListener(`keydown`, b, !0));
  });
  function t() {
    (document.removeEventListener(`pointermove`, n),
      document.removeEventListener(`pointerup`, _),
      document.removeEventListener(`pointercancel`, y),
      window.removeEventListener(`blur`, y),
      document.removeEventListener(`keydown`, b, !0));
  }
  function n(e) {
    let t = N;
    if (!t || e.pointerId !== t.pointerId) return;
    if (((t.x = e.clientX), (t.y = e.clientY), !t.ghost)) {
      if (Math.hypot(t.x - t.startX, t.y - t.startY) <= he) return;
      a(t);
    }
    let { dx: n, dy: i } = r(t);
    ((t.ghost.style.translate = `${n}px ${i}px`),
      t.mode === `quadrant` ? m(t) : f(t));
  }
  function r(t) {
    if (t.mode === `list`) {
      let n = e.listEl.getBoundingClientRect(),
        r = t.gh || t.rect.height,
        i = t.y - t.startY,
        a = n.top - t.rect.top,
        o = n.bottom - r - t.rect.top;
      return { dx: 0, dy: Math.min(Math.max(i, a), Math.max(a, o)) };
    }
    return i(t, t.x - t.startX, t.y - t.startY);
  }
  function i(e, t, n) {
    let r = e.gw || e.rect.width,
      i = e.gh || e.rect.height,
      a = 4 - e.rect.left,
      o = innerWidth - 4 - (e.rect.left + r),
      s = 4 - e.rect.top,
      c = innerHeight - 4 - (e.rect.top + i);
    return {
      dx: Math.min(Math.max(t, a), Math.max(a, o)),
      dy: Math.min(Math.max(n, s), Math.max(s, c)),
    };
  }
  function a(t) {
    try {
      t.origin.setPointerCapture?.(t.pointerId);
    } catch {}
    let n = t.origin.cloneNode(!0);
    (n.classList.remove(`is-selected`, `is-drag-origin`),
      n.classList.add(`drag-ghost`),
      t.mode === `list` && n.classList.add(`drag-ghost--row`),
      n.removeAttribute(`data-id`),
      (n.dataset.q = String(t.originQ)),
      n.removeAttribute(`title`),
      n.style.setProperty(
        `--c`,
        getComputedStyle(t.origin).getPropertyValue(`--c`),
      ),
      (n.style.left = `${t.rect.left}px`),
      (n.style.top = `${t.rect.top}px`));
    let r = getComputedStyle(t.origin);
    ((n.style.width = `${t.rect.width}px`),
      (n.style.height = `${t.rect.height}px`),
      (n.style.padding = r.padding),
      (n.style.borderRadius =
        r.borderRadius === `0px` ? `8px` : r.borderRadius),
      document.body.append(n),
      (t.gw = n.offsetWidth),
      (t.gh = n.offsetHeight),
      t.origin.classList.add(`is-drag-origin`),
      document.documentElement.classList.add(`is-dragging`),
      (t.ghost = n),
      e.onLift(),
      t.mode === `list` && (e.canReorder() && l(t), s(t), p(t)),
      requestAnimationFrame(() => n.classList.add(`is-lifted`)));
  }
  function o(t) {
    if (t.mode === `quadrant`) {
      let e = t.origin.parentElement;
      return Array.from(e.querySelectorAll(`.quad__item`)).filter(
        (e) => e !== t.origin,
      );
    }
    let n = t.origin.parentElement,
      r = e.listFlat();
    return Array.from(n.querySelectorAll(`:scope > .task[data-id]`)).filter(
      (e) => e !== t.origin && (r || e.dataset.q === t.origin.dataset.q),
    );
  }
  function s(t) {
    let n = new Set(o(t));
    e.listEl.querySelectorAll(`.task[data-id]`).forEach((e) => {
      e !== t.origin && !n.has(e) && e.classList.add(`is-drag-dim`);
    });
  }
  function c(e) {
    let t = e.origin.parentElement;
    return Array.from(t.children).filter((t) => t !== e.origin);
  }
  function l(e) {
    ((e.startIndex = o(e).filter(
      (t) =>
        t.compareDocumentPosition(e.origin) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).length),
      (e.index = e.startIndex));
    let t = document.createElement(`div`);
    t.className = e.mode === `list` ? `quad__slot list__slot` : `quad__slot`;
    let n =
      e.mode === `list`
        ? (e.origin.querySelector(`.task__check`) ?? e.origin)
        : e.origin;
    (t.style.setProperty(`--c`, getComputedStyle(n).getPropertyValue(`--c`)),
      e.mode === `list` && (t.style.height = `${e.rect.height}px`),
      (e.slot = t),
      Ce(c(e), () => {
        (e.origin.before(t), e.origin.classList.add(`is-drag-hidden`));
      }));
  }
  function u(e) {
    if (!e.slot) return;
    let t = e.slot;
    ((e.slot = null),
      Ce(c(e), () => {
        (t.remove(), e.origin.classList.remove(`is-drag-hidden`));
      }));
  }
  function d(e) {
    if (!e.slot) return;
    let t = o(e),
      n = t.filter((t) => {
        let n = t.getBoundingClientRect();
        return n.top + n.height / 2 < e.y;
      }).length;
    if (n === e.index && e.slot.isConnected) return;
    e.index = n;
    let r = e.slot;
    Ce(
      c(e).filter((e) => e !== r),
      () => {
        t.length !== 0 &&
          (n < t.length ? t[n].before(r) : t[t.length - 1].after(r));
      },
    );
  }
  function f(e) {
    d(e);
  }
  function p(t) {
    let n = () => {
      if (N !== t || !t.ghost) return;
      let r = e.listEl.getBoundingClientRect(),
        i = 0;
      if (
        (t.y < r.top + ge
          ? (i = -Math.ceil((r.top + ge - t.y) / 4))
          : t.y > r.bottom - ge && (i = Math.ceil((t.y - (r.bottom - ge)) / 4)),
        i)
      ) {
        let n = e.listEl.scrollTop;
        ((e.listEl.scrollTop += i), e.listEl.scrollTop !== n && d(t));
      }
      t.scrollRaf = requestAnimationFrame(n);
    };
    t.scrollRaf = requestAnimationFrame(n);
  }
  function m(t) {
    let n = null;
    for (let e of document.elementsFromPoint(t.x, t.y))
      if (((n = e.closest(`.quad`)), n)) break;
    let r = !!n && Number(n.dataset.q) === t.originQ;
    r && e.canReorder() ? (t.slot || l(t), d(t)) : u(t);
    let i = n && !r ? n : null;
    if (i !== t.target) {
      if ((h(t), i)) {
        i.classList.add(`is-drop-target`);
        let e = document.createElement(`div`);
        ((e.className = `quad__slot`),
          i.querySelector(`.quad__list`)?.append(e),
          e.scrollIntoView({ block: `nearest` }));
      }
      t.target = i;
    }
  }
  function h(e) {
    (e.target?.classList.remove(`is-drop-target`),
      e.target?.querySelector(`.quad__slot`)?.remove());
  }
  function g(e) {
    (t(), cancelAnimationFrame(e.scrollRaf), (N = null), h(e));
    try {
      e.origin.releasePointerCapture?.(e.pointerId);
    } catch {}
  }
  function _(t) {
    let n = N;
    if (!n || t.pointerId !== n.pointerId) return;
    let r = n.target;
    if ((g(n), n.ghost)) {
      if (
        ((ye = performance.now()), (_e = !0), setTimeout(() => (_e = !1), 0), r)
      ) {
        let t = Number(r.dataset.q);
        C(n, () => e.moveTo(n.id, t), t);
      } else n.slot ? v(n) : E(n);
    }
  }
  async function v(t) {
    let n = o(t);
    if (t.index === t.startIndex || n.length === 0) return E(t);
    let r = t.index >= n.length,
      i = (r ? n[n.length - 1] : n[t.index]).dataset.id;
    await C(t, () => e.reorder(t.id, i, r));
  }
  function y() {
    let e = N;
    e && (g(e), e.ghost && E(e));
  }
  function b(e) {
    e.key === `Escape` &&
      N?.ghost &&
      (e.preventDefault(), e.stopImmediatePropagation(), y());
  }
  function x() {
    e.listEl
      .querySelectorAll(`.is-drag-dim`)
      .forEach((e) => e.classList.remove(`is-drag-dim`));
  }
  function S(t) {
    (x(),
      t.ghost?.remove(),
      t.origin.classList.remove(`is-drag-origin`, `is-drag-hidden`),
      t.slot?.remove(),
      (t.slot = null),
      document.documentElement.classList.remove(`is-dragging`),
      e.onSettled?.());
  }
  async function C(t, n, i) {
    let a = t.ghost;
    setTimeout(() => a.remove(), 2e3);
    let { dx: o, dy: s } = r(t),
      c = w();
    try {
      await n();
    } catch (n) {
      return (e.onError(String(n)), E(t));
    }
    (document.documentElement.classList.remove(`is-dragging`), x());
    let l =
        t.mode === `list`
          ? `.task[data-id="${t.id}"]`
          : `.quad__item[data-id="${t.id}"]`,
      u = e.listEl.querySelector(l),
      d =
        !u && t.mode === `quadrant`
          ? ((t) =>
              t === void 0
                ? null
                : e.listEl.querySelector(`.quad[data-q="${t}"]`))(i)
          : null,
      f =
        u ??
        d?.querySelector(`.quad__more`) ??
        d?.querySelector(`.quad__list`) ??
        null;
    if (!f || pe()) {
      (a.remove(), e.onSettled?.());
      return;
    }
    let p = w();
    if ((T(c), u && (u.style.opacity = `0`), t.mode === `quadrant`)) {
      let e = f.closest(`.quad`);
      e &&
        (a.style.setProperty(
          `--c`,
          getComputedStyle(e).getPropertyValue(`--c`),
        ),
        (a.dataset.q = e.dataset.q));
    }
    let m = () => {
        let n = (
          (f.isConnected ? f : f === u ? e.listEl.querySelector(l) : null) ?? f
        ).getBoundingClientRect();
        return f === u || f.classList.contains(`quad__more`)
          ? n
          : { left: n.left, top: n.bottom - t.rect.height };
      },
      h = M(me);
    a.animate(
      [{}, { boxShadow: `0 0 0 rgba(0, 0, 0, 0), 0 0 0 rgba(0, 0, 0, 0)` }],
      { duration: h, easing: ue, fill: `forwards` },
    );
    let g = (e) => {
      let n = m(),
        r = fe(e),
        i = o + (n.left - t.rect.left - o) * r,
        c = s + (n.top - t.rect.top - s) * r;
      a.style.translate = `${i}px ${c}px`;
    };
    (g(0),
      await new Promise((e) => {
        let t = performance.now(),
          n = !1,
          r = () => {
            n || ((n = !0), g(1), e());
          },
          i = () => {
            if (n) return;
            let e = (performance.now() - t) / h;
            if (e >= 1) return r();
            (g(e), requestAnimationFrame(i));
          };
        (requestAnimationFrame(i), setTimeout(r, h + 400));
      }),
      T(p),
      u &&
        ((u.style.transition = `opacity 120ms ease-out`),
        (u.style.opacity = ``),
        setTimeout(() => (u.style.transition = ``), 200)),
      Se(
        a.animate({ opacity: [1, 0] }, { duration: 120, fill: `forwards` }),
        120,
      ).then(() => {
        (a.remove(), e.onSettled?.());
      }));
  }
  function w() {
    let t = new Map();
    return (
      e.listEl.querySelectorAll(`.quad`).forEach((e) => {
        let n = e.querySelector(`.quad__num`);
        n && t.set(e.dataset.q, n.textContent ?? ``);
      }),
      t
    );
  }
  function T(t) {
    e.listEl.querySelectorAll(`.quad`).forEach((e) => {
      let n = e.querySelector(`.quad__num`),
        r = t.get(e.dataset.q);
      n && r !== void 0 && (n.textContent = r);
    });
  }
  async function E(e) {
    let t = e.ghost;
    if ((x(), u(e), pe())) return S(e);
    let { dx: n, dy: i } = r(e),
      a = e.origin.getBoundingClientRect(),
      o = e.origin.isConnected ? a.left - e.rect.left : 0,
      s = e.origin.isConnected ? a.top - e.rect.top : 0;
    (await Se(
      t.animate(
        [
          { translate: `${n}px ${i}px` },
          {
            translate: `${o}px ${s}px`,
            boxShadow: `0 0 0 rgba(0, 0, 0, 0), 0 0 0 rgba(0, 0, 0, 0)`,
          },
        ],
        { duration: M(`--dur`), easing: ue, fill: `forwards` },
      ),
      M(`--dur`),
    ),
      S(e));
  }
}
function Te(e, t) {
  let n = t.querySelector(`.vscroll__thumb`),
    r = t.parentElement,
    i = !1,
    a = !1,
    o,
    s = () => {
      let n = t.clientHeight;
      return {
        track: n,
        max: e.scrollHeight - e.clientHeight,
        size: Math.max(28, (n * e.clientHeight) / e.scrollHeight),
      };
    };
  function c() {
    let { track: r, max: i, size: a } = s(),
      o = i > 1 && !e.classList.contains(`view--quadrant`);
    ((t.hidden = !o),
      e.classList.toggle(`is-more-above`, o && e.scrollTop > 1),
      e.classList.toggle(`is-more-below`, o && e.scrollTop < i - 1),
      o &&
        ((n.style.height = `${a}px`),
        (n.style.transform = `translateY(${(e.scrollTop / i) * (r - a)}px)`)));
  }
  function l() {
    (t.classList.add(`is-visible`),
      clearTimeout(o),
      !(i || a) &&
        (o = window.setTimeout(() => t.classList.remove(`is-visible`), 900)));
  }
  return (
    e.addEventListener(`scroll`, () => {
      (c(), l());
    }),
    new ResizeObserver(c).observe(e),
    new MutationObserver(c).observe(e, { childList: !0, subtree: !0 }),
    r.addEventListener(`pointerenter`, () => {
      ((i = !0), c(), t.hidden || l());
    }),
    r.addEventListener(`pointerleave`, () => {
      ((i = !1), a || l());
    }),
    n.addEventListener(`pointerenter`, () => {
      ((i = !0), l());
    }),
    n.addEventListener(`pointerdown`, (t) => {
      (t.preventDefault(), n.setPointerCapture(t.pointerId), (a = !0));
      let r = t.clientY,
        i = e.scrollTop,
        o = (t) => {
          let { track: n, max: a, size: o } = s();
          e.scrollTop = i + ((t.clientY - r) * a) / Math.max(1, n - o);
        },
        c = () => {
          ((a = !1),
            n.removeEventListener(`pointermove`, o),
            n.removeEventListener(`pointerup`, c),
            n.removeEventListener(`pointercancel`, c),
            l());
        };
      (n.addEventListener(`pointermove`, o),
        n.addEventListener(`pointerup`, c),
        n.addEventListener(`pointercancel`, c));
    }),
    c(),
    () => {
      (clearTimeout(o),
        (i = r.matches(`:hover`)),
        t.classList.remove(`is-visible`),
        c());
    }
  );
}
var Ee = [`一`, `二`, `三`, `四`, `五`, `六`, `日`],
  De = [`09:00`, `12:00`, `14:00`, `18:00`, `21:00`],
  Oe = (e) => String(e).padStart(2, `0`),
  ke = (e, t, n) => `${e}-${Oe(t + 1)}-${Oe(n)}`;
function P(e, t, n) {
  let r = document.createElement(e);
  return ((r.className = t), n !== void 0 && (r.textContent = n), r);
}
function Ae(e, t) {
  let n = P(`button`, e, t);
  return ((n.type = `button`), n);
}
function je(e) {
  let t = e.value,
    n = t ?? (e.today >= e.min ? e.today : e.min),
    r = Number(n.slice(0, 4)),
    i = Number(n.slice(5, 7)) - 1,
    a = P(`div`, `cal`),
    o = P(`div`, `cal__head`),
    s = Ae(`cal__nav`, ``);
  ((s.innerHTML = O.back), s.setAttribute(`aria-label`, `上个月`));
  let c = P(`span`, `cal__title`),
    l = Ae(`cal__nav cal__nav--next`, ``);
  ((l.innerHTML = O.back),
    l.setAttribute(`aria-label`, `下个月`),
    o.append(s, c, l));
  let u = P(`div`, `cal__grid`);
  a.append(o, u);
  let d = () => {
      ((c.textContent = `${r}年${i + 1}月`),
        u.replaceChildren(...Ee.map((e) => P(`span`, `cal__week`, e))));
      let n = (new Date(r, i, 1).getDay() + 6) % 7;
      for (let e = 0; e < n; e++) u.append(P(`span`, `cal__blank`));
      let a = new Date(r, i + 1, 0).getDate();
      for (let n = 1; n <= a; n++) {
        let a = ke(r, i, n),
          o = Ae(`cal__day`, String(n));
        ((o.dataset.date = a),
          o.classList.toggle(`is-today`, a === e.today),
          o.classList.toggle(`is-current`, a === t),
          (o.disabled = a < e.min),
          o.addEventListener(`click`, () => {
            t = a;
            for (let e of u.querySelectorAll(`.cal__day`))
              e.classList.toggle(`is-current`, e.dataset.date === a);
            e.onPick(a);
          }),
          o.addEventListener(`dblclick`, () => e.onDouble?.(a)),
          u.append(o));
      }
      s.disabled = ke(r, i, 1) <= e.min.slice(0, 8) + `01`;
    },
    f = (e) => {
      let t = new Date(r, i + e, 1);
      ((r = t.getFullYear()), (i = t.getMonth()), d());
    };
  return (
    s.addEventListener(`click`, () => f(-1)),
    l.addEventListener(`click`, () => f(1)),
    d(),
    {
      el: a,
      set(e) {
        ((t = e),
          e && ((r = Number(e.slice(0, 4))), (i = Number(e.slice(5, 7)) - 1)),
          d());
      },
    }
  );
}
function Me(e) {
  let t = P(`div`, `timepick`),
    n = P(`div`, `time-panel__input timepick__row`),
    r = P(`span`, `time-panel__icon`);
  r.innerHTML = O.clock;
  let i = P(`input`, `row-input timepick__input`);
  ((i.placeholder = e.placeholder ?? `输入钟点，如 14:30`),
    (i.spellcheck = !1),
    e.placeholder || (i.inputMode = `numeric`),
    n.append(r, i));
  let a = P(`div`, `time-panel__quick timepick__chips`),
    o = [];
  for (let t of De) {
    let n = Ae(`time-panel__chip`, t);
    ((n.dataset.time = t),
      n.addEventListener(`click`, () => {
        (l(t), e.onPick(t));
      }),
      a.append(n),
      o.push(n));
  }
  let s = null;
  (e.allowNone &&
    ((s = Ae(`timepick__clear`, ``)),
    (s.innerHTML = O.cross),
    (s.title = `不设时间`),
    s.setAttribute(`aria-label`, `不设时间`),
    s.addEventListener(`click`, () => {
      (l(null), e.onPick(null));
    }),
    n.append(s)),
    t.append(n, a));
  let c = (e) => {
      for (let t of o) t.classList.toggle(`is-current`, t.dataset.time === e);
      s && (s.hidden = !i.value.trim());
    },
    l = (e) => {
      ((i.value = e ?? ``), c(e));
    };
  return (
    i.addEventListener(`input`, () => c(i.value.trim() || null)),
    i.addEventListener(`keydown`, (t) => {
      t.isComposing ||
        (t.stopPropagation(),
        t.key === `Enter` &&
          (t.preventDefault(),
          e.onEnter ? e.onEnter() : e.onPick(i.value.trim() || null)));
    }),
    l(e.value),
    {
      el: t,
      input: i,
      text: () => i.value.trim(),
      set: l,
      shake() {
        (n.classList.remove(`is-shake`),
          n.offsetWidth,
          n.classList.add(`is-shake`));
      },
    }
  );
}
function Ne(e, t) {
  let n = P(`div`, `cal__grid cal__grid--days`);
  for (let r = 1; r <= 31; r++) {
    let i = Ae(`cal__day`, String(r));
    ((i.dataset.day = String(r)),
      i.classList.toggle(`is-current`, r === e),
      i.addEventListener(`click`, () => t(r)),
      n.append(i));
  }
  return n;
}
var Pe = 6,
  Fe = 4;
function Ie(e) {
  let t = document.querySelector(`.view-wrap`)?.getBoundingClientRect();
  return !t || t.width <= 0 ? null : ((e.style.width = `${t.width}px`), t.left);
}
function Le(e, t) {
  let n = document.querySelector(`#info`)?.getBoundingClientRect();
  if (!n || n.height === 0 || e <= n.top || e >= n.bottom) return e;
  let r = n.bottom + Fe;
  return r + t <= innerHeight - Pe ? r : Math.min(Pe, n.top);
}
function Re(e, ...t) {
  let n = document.createElement(`div`);
  return (
    (n.className = `panel-group`),
    (n.dataset.group = e),
    n.append(...t),
    n
  );
}
var ze = null,
  Be = null;
function Ve() {
  return ze !== null;
}
function He() {
  let e = Be;
  ((Be = null), ze?.remove(), (ze = null), e?.());
}
var Ue = (e) => String(e).padStart(2, `0`),
  We = (e) => `${e.getFullYear()}-${Ue(e.getMonth() + 1)}-${Ue(e.getDate())}`,
  Ge = (e) => `${Ue(e.getHours())}:${Ue(e.getMinutes())}`;
function Ke(e) {
  return /^[\d:：\s]+$/.test(e);
}
function qe(e) {
  He();
  let t = document.createElement(`div`);
  ((t.className = `time-panel time-panel--one panel5`),
    t.setAttribute(`role`, `dialog`),
    t.setAttribute(`aria-label`, `设置时间`));
  let n = (t) => {
      (He(), e.onPick(t));
    },
    r = document.createElement(`div`);
  r.className = `time-panel__result`;
  let i = (e, t = !1) => {
      ((r.textContent = e), r.classList.toggle(`is-miss`, t));
    },
    a = e.current ? new Date(e.current.due_at) : null,
    o = a && We(a) >= e.today ? We(a) : null,
    s = a ? Ge(a) : `09:00`,
    c = 0,
    l = async () => {
      let t = ++c;
      if (!o) return i(`选一个日期`);
      if (!s) return i(`输入钟点，如 14:30`);
      let n = await e.makeDue(o, s).catch(() => null);
      if (t !== c) return;
      let r = !!n && Date.parse(n.due_at) <= e.now().getTime();
      i(
        n
          ? r
            ? `这个时间已经过了`
            : `→ ${n.label.replace(/\b(\d):(\d\d)\b/, `0$1:$2`)}`
          : `钟点不对，如 14:30`,
        !n || r,
      );
    },
    u = () => {
      let t = Ge(e.now());
      if (s && s > t) return;
      let n = De.find((e) => e > t);
      if (n) s = n;
      else {
        let t = e.now();
        ((o = We(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1))),
          d.set(o),
          (s = `09:00`));
      }
      p.set(s);
    },
    d = je({
      today: e.today,
      value: o,
      min: e.today,
      onPick: (t) => {
        ((o = t), s && p.text() !== s && p.set(s), t === e.today && u(), l());
      },
      onDouble: () => void m(),
    }),
    f,
    p = Me({
      value: s,
      allowNone: !1,
      placeholder: `14:30 或 周三下午3点`,
      onPick: (e) => {
        ((s = e), l());
      },
      onEnter: () => void m(),
    });
  (p.input.addEventListener(`input`, () => {
    (clearTimeout(f),
      (f = window.setTimeout(async () => {
        let t = p.text();
        if (!t || Ke(t)) {
          ((s = t || null), l());
          return;
        }
        let n = ++c,
          r = await e.parse(t).catch(() => null);
        if (n !== c) return;
        if (!r) return i(`没认出时间，换个说法试试`, !0);
        let a = new Date(r.due_at);
        ((o = We(a) < e.today ? e.today : We(a)), (s = Ge(a)), d.set(o), l());
      }, 120)));
  }),
    p.input.addEventListener(`keydown`, (e) => {
      e.key === `Escape` && !e.isComposing && (e.preventDefault(), He());
    }));
  let m = async () => {
      clearTimeout(f);
      let t = p.text();
      if (t && !Ke(t)) {
        let n = await e.parse(t).catch(() => null);
        if (n) {
          let t = new Date(n.due_at);
          ((o = We(t) < e.today ? e.today : We(t)), (s = Ge(t)));
        } else return (i(`没认出时间，换个说法试试`, !0), p.shake());
      } else s = t || null;
      if (!o || !s) return (l(), p.shake());
      let r = await e.makeDue(o, s).catch(() => null);
      if (!r || Date.parse(r.due_at) <= e.now().getTime())
        return (l(), p.shake());
      n(r);
    },
    h = document.createElement(`div`);
  h.className = `time-panel__foot`;
  let g = document.createElement(`button`);
  ((g.type = `button`),
    (g.className = `time-panel__ok`),
    (g.textContent = `确定`),
    g.addEventListener(`click`, () => void m()),
    h.append(r, g),
    t.append(Re(`date`, d.el), Re(`time`, p.el), Re(`foot`, h)),
    document.body.append(t),
    (ze = t),
    l());
  let _ = () => {
    t.style.maxHeight = `${innerHeight - 12}px`;
    let n = e.anchor.getBoundingClientRect(),
      r = Ie(t),
      i = t.offsetWidth,
      a = t.offsetHeight,
      o = r ?? Math.max(Pe, Math.min(n.left, innerWidth - i - Pe)),
      s = n.bottom + Fe,
      c = n.top - Fe - a,
      l = Le(
        s + a <= innerHeight - Pe
          ? s
          : c >= Pe
            ? c
            : Math.max(Pe, innerHeight - Pe - a),
        a,
      );
    ((t.style.left = `${o}px`), (t.style.top = `${l}px`));
  };
  _();
  let v = new ResizeObserver(_);
  v.observe(t);
  let y = (e) => {
      t.contains(e.target) || He();
    },
    b = (e) => {
      e.key === `Escape`
        ? (e.preventDefault(), e.stopImmediatePropagation(), He())
        : e.target !== p.input && e.stopImmediatePropagation();
    },
    x = () => He();
  (document.addEventListener(`pointerdown`, y, !0),
    document.addEventListener(`keydown`, b, !0),
    window.addEventListener(`resize`, x),
    (Be = () => {
      (clearTimeout(f),
        v.disconnect(),
        document.removeEventListener(`pointerdown`, y, !0),
        document.removeEventListener(`keydown`, b, !0),
        window.removeEventListener(`resize`, x),
        e.onClose());
    }));
}
var Je = [`一`, `二`, `三`, `四`, `五`, `六`, `日`],
  Ye = [
    [`daily`, `每天`],
    [`weekdays`, `工作日`],
    [`weekly`, `每周`],
    [`monthly`, `每月`],
  ];
function Xe(e, t = !1) {
  switch (e.rule) {
    case `daily`:
      return `每天`;
    case `weekdays`:
      return `工作日（周一至周五）`;
    case `weekly`:
      return (
        (t ? `每周` : `每周 `) + e.weekdays.map((e) => Je[e - 1]).join(`、`)
      );
    case `monthly`:
      return `每月 ${e.month_day ?? 1} 日`;
  }
}
function Ze(e, t) {
  return t < 2
    ? ``
    : `已连续 ${t} ${e.rule === `daily` || e.rule === `weekdays` ? `天` : `次`}`;
}
function Qe(e, t) {
  let n = t === null ? `` : Ze(e, t);
  return n ? `${Xe(e, !0)} · ${n}` : Xe(e, !0);
}
function $e(e) {
  let [t, n, r] = e.split(`-`).map(Number);
  return new Date(t, n - 1, r);
}
function et(e, t = l()) {
  let n = $e(e),
    r = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((n.getTime() - r.getTime()) / 864e5) === 1
    ? `明天`
    : `${String(n.getMonth() + 1).padStart(2, `0`)}-${String(n.getDate()).padStart(2, `0`)} 周${Je[(n.getDay() + 6) % 7]}`;
}
function tt(e) {
  let t = $e(e);
  return `${t.getFullYear()}年${t.getMonth() + 1}月${t.getDate()}日`;
}
var nt = 6,
  rt = 4,
  it = null,
  at = null;
function ot() {
  return it !== null;
}
function st() {
  let e = at;
  ((at = null), it?.remove(), (it = null), e?.());
}
function ct(e, t = ``) {
  let n = document.createElement(`button`);
  return (
    (n.type = `button`),
    (n.className = `time-panel__chip ${t}`.trim()),
    (n.textContent = e),
    n
  );
}
function lt(e) {
  st();
  let t = e.current,
    n = t
      ? {
          rule: t.rule,
          weekdays: [...t.weekdays],
          month_day: t.month_day,
          until: t.until,
        }
      : null,
    r = e.time?.value() ?? null,
    i = document.createElement(`div`);
  ((i.className = `time-panel repeat-panel panel5`),
    i.setAttribute(`role`, `dialog`),
    i.setAttribute(`aria-label`, `循环`));
  let a = document.createElement(`div`);
  a.className = `time-panel__quick repeat-panel__rules`;
  let o = document.createElement(`div`);
  o.className = `time-panel__quick repeat-panel__week`;
  let s = document.createElement(`div`);
  s.className = `repeat-panel__note`;
  let c = document.createElement(`div`);
  c.className = `repeat-panel__month`;
  let l = document.createElement(`div`);
  l.className = `time-panel__input repeat-panel__time-line`;
  let u = document.createElement(`span`);
  ((u.className = `repeat-panel__label`),
    (u.textContent = `日期：`),
    u.classList.add(`repeat-panel__label--same`));
  let d = document.createElement(`button`);
  ((d.type = `button`),
    (d.className = `repeat-panel__month-btn`),
    d.setAttribute(`aria-expanded`, `false`),
    l.append(u, d));
  let f = document.createElement(`div`);
  ((f.className = `repeat-panel__days`),
    (f.hidden = !0),
    c.append(l, f),
    d.addEventListener(`click`, () => {
      let e = f.hidden === !0;
      ((f.hidden = !e), d.setAttribute(`aria-expanded`, String(e)));
    }));
  let p = document.createElement(`div`);
  p.className = `repeat-panel__time`;
  let m = Me({
    value: r,
    allowNone: !0,
    onPick: () => {},
    onEnter: () => void ae(),
  });
  p.append(m.el);
  let h = document.createElement(`div`);
  h.className = `time-panel__input repeat-panel__until`;
  let g = document.createElement(`span`);
  ((g.className = `repeat-panel__label`),
    (g.textContent = `结束：`),
    g.classList.add(`repeat-panel__label--same`));
  let _ = document.createElement(`button`);
  ((_.type = `button`),
    (_.className = `repeat-panel__until-btn`),
    _.setAttribute(`aria-expanded`, `false`));
  let v = document.createElement(`button`);
  ((v.type = `button`),
    (v.className = `repeat-panel__clear`),
    (v.title = `不设结束日期`),
    (v.innerHTML = O.cross),
    h.append(g, _, v));
  let y = document.createElement(`div`);
  ((y.className = `repeat-panel__cal`), (y.hidden = !0));
  let b = document.createElement(`div`);
  b.className = `time-panel__result`;
  let x = Re(`details`, o, c, s, p),
    S,
    C = document.createElement(`div`);
  C.className = `repeat-panel__actions`;
  let w = document.createElement(`button`);
  ((w.type = `button`),
    (w.className = `repeat-panel__action`),
    (w.textContent = `跳过这一次`));
  let T = document.createElement(`button`);
  ((T.type = `button`),
    (T.className = `repeat-panel__action is-danger`),
    (T.textContent = `停止循环`));
  let E = document.createElement(`button`);
  ((E.type = `button`),
    (E.className = `time-panel__ok`),
    (E.textContent = `确定`),
    w.addEventListener(`click`, () => {
      (st(), e.skip());
    }),
    T.addEventListener(`click`, () => {
      (st(), e.stop());
    }),
    E.addEventListener(`click`, () => void ae()));
  let D = (e, t = !1) => {
      ((b.textContent = e), b.classList.toggle(`is-miss`, t));
    },
    ee = $e(e.defaultDate),
    te = (e) => ({
      rule: e,
      weekdays:
        e === `weekly`
          ? n?.rule === `weekly`
            ? n.weekdays
            : [((ee.getDay() + 6) % 7) + 1]
          : [],
      month_day:
        e === `monthly`
          ? n?.rule === `monthly`
            ? n.month_day
            : ee.getDate()
          : null,
      until: n?.until ?? null,
    }),
    ne = () => {
      a.replaceChildren();
      for (let [e, t] of Ye) {
        let r = ct(t);
        (r.classList.toggle(`is-current`, n?.rule === e),
          r.addEventListener(`click`, () => {
            n?.rule !== e && ((n = te(e)), D(``), ne());
          }),
          a.append(r));
      }
      if (
        ((o.hidden = n?.rule !== `weekly`),
        o.replaceChildren(),
        n?.rule === `weekly`)
      ) {
        let e = n.weekdays;
        Je.forEach((t, r) => {
          let i = r + 1,
            a = e.includes(i),
            s = ct(t, `repeat-panel__day`);
          (s.classList.toggle(`is-current`, a),
            s.setAttribute(`aria-pressed`, String(a)),
            a && e.length === 1 && (s.title = `至少要留一天`),
            s.addEventListener(`click`, () => {
              !n ||
                (a && e.length === 1) ||
                ((n = {
                  ...n,
                  weekdays: a
                    ? e.filter((e) => e !== i)
                    : [...e, i].sort((e, t) => e - t),
                }),
                ne());
            }),
            o.append(s));
        });
      }
      ((c.hidden = n?.rule !== `monthly`),
        f.replaceChildren(),
        n?.rule === `monthly`
          ? ((d.textContent = `每月 ${n.month_day ?? 1} 日`),
            f.append(
              Ne(n.month_day, (e) => {
                ((f.hidden = !0),
                  d.setAttribute(`aria-expanded`, `false`),
                  (n &&= { ...n, month_day: e }),
                  ne());
              }),
            ))
          : (f.hidden = !0));
      let r = n?.rule === `monthly` ? (n.month_day ?? 1) : 0;
      ((s.hidden = r < 29),
        (s.textContent = r >= 29 ? `没有这天的月份取最后一天` : ``),
        (p.hidden = !n || !e.time),
        (h.hidden = !n),
        (v.hidden = !n?.until),
        (_.textContent = n?.until ? tt(n.until) : `不设`),
        _.classList.toggle(`is-empty`, !n?.until),
        n || (y.hidden = !0),
        (C.hidden = !n),
        (w.hidden = !e.canSkip || !t),
        (T.hidden = !t),
        (x.hidden = !n),
        (S.hidden = !n),
        t
          ? h.parentElement !== S && C.before(h, y)
          : h.parentElement !== C && (C.prepend(h), C.after(y)));
    },
    k = (r) => {
      if (
        ((y.hidden = !r),
        _.setAttribute(`aria-expanded`, String(r)),
        _.classList.toggle(`is-open`, r),
        !r || !n)
      )
        return;
      let i = t?.on ?? e.today,
        a = je({
          today: e.today,
          value: n.until,
          min: i > e.today ? i : e.today,
          onPick: (e) => {
            (k(!1), (n &&= { ...n, until: e }), ne());
          },
        });
      y.replaceChildren(a.el);
    };
  (_.addEventListener(`click`, () => k(y.hidden === !0)),
    v.addEventListener(`click`, () => {
      (k(!1), (n &&= { ...n, until: null }), ne());
    }));
  let re = (e, t) =>
      e.rule === t.rule &&
      e.weekdays.join() === t.weekdays.join() &&
      e.month_day === t.month_day &&
      e.until === t.until,
    ie = !1,
    ae = async () => {
      if (ie || !n) return;
      let i = m.text() || null;
      if (i && !/^[\d:：\s]+$/.test(i))
        return (D(`钟点不对，如 14:30`, !0), m.shake());
      ie = !0;
      try {
        ((t && re(n, t)) || (await e.apply(n)),
          e.time && i !== r && (await e.time.set(i)),
          st());
      } catch (e) {
        D(String(e), !0);
      } finally {
        ie = !1;
      }
    };
  (C.append(w, T, E),
    (S = Re(`foot`, b, C)),
    i.append(Re(`rule`, a), x, S),
    ne(),
    document.body.append(i),
    (it = i));
  let A = () => {
    i.style.maxHeight = `${innerHeight - 12}px`;
    let t = e.anchor().getBoundingClientRect(),
      n = Ie(i),
      r = i.offsetWidth,
      a = i.offsetHeight,
      o = n ?? Math.max(nt, Math.min(t.left, innerWidth - r - nt)),
      s = t.bottom + rt,
      c = Le(s + a <= innerHeight - nt ? s : Math.max(nt, t.top - rt - a), a);
    ((i.style.left = `${o}px`), (i.style.top = `${c}px`));
  };
  (A(), requestAnimationFrame(A));
  let j = new ResizeObserver(A);
  j.observe(i);
  let oe = (e) => {
      i.contains(e.target) || st();
    },
    se = (e) => {
      e.key === `Escape`
        ? (e.preventDefault(), e.stopImmediatePropagation(), st())
        : e.target !== m.input && e.stopImmediatePropagation();
    },
    ce = () => st();
  (document.addEventListener(`pointerdown`, oe, !0),
    document.addEventListener(`keydown`, se, !0),
    window.addEventListener(`resize`, ce),
    (at = () => {
      (j.disconnect(),
        document.removeEventListener(`pointerdown`, oe, !0),
        document.removeEventListener(`keydown`, se, !0),
        window.removeEventListener(`resize`, ce),
        e.onClose());
    }));
}
var ut = `Alt+Shift+T`,
  dt = document.querySelector(`.window`),
  ft = document.querySelector(`#settings-page`),
  pt = document.querySelector(`#settings-body`),
  mt = document.querySelector(`#settings-back`);
mt.innerHTML = `${O.back}<span>设置</span>`;
var ht = Te(pt, document.querySelector(`#settings-vscroll`)),
  gt = null,
  _t = !1,
  vt = null,
  yt = 0,
  bt = null,
  xt = {
    transparency_off: `系统关闭了透明效果，当前使用纯色背景`,
    energy_saver: `节能模式下没有毛玻璃，当前使用纯色背景`,
    remote: `远程桌面下没有毛玻璃，当前使用纯色背景`,
    high_contrast: `高对比度主题下没有毛玻璃，当前使用纯色背景`,
  },
  St = {
    in_temp: `现在是从临时文件夹运行的，开机自启会失效。请先把 exe 解压到固定位置`,
    disabled: `开机自启在任务管理器里被禁用了。打开上面的开关可以重新启用`,
    removed: `开机自启被其他软件移除了，可能是安全软件。请重新打开开关，并在安全软件里允许 Mist Todo 开机启动`,
    missed_boot: `上次开机没有自动启动，可能被安全软件拦截了。请在安全软件里允许 Mist Todo 开机启动`,
  };
function Ct(e) {
  bt && ((bt.textContent = e ? xt[e] : ``), (bt.hidden = !e));
}
var wt = null;
function Tt() {
  return gt !== null;
}
function Et(e) {
  vt &&
    ((vt.check.disabled = e),
    (vt.check.textContent = e ? `检查中…` : `检查更新`),
    e && Dt(``, !1));
}
function Dt(e, t) {
  vt &&
    (clearTimeout(yt),
    (vt.note.textContent = e),
    (vt.note.hidden = !e),
    vt.note.classList.toggle(`is-error`, t),
    e && pt.scrollTo({ top: pt.scrollHeight, behavior: `smooth` }),
    e && (yt = window.setTimeout(() => Dt(``, !1), 3e3)));
}
function Ot() {
  gt && ((_t = !0), (ft.hidden = !0), dt.classList.remove(`is-settings`));
}
function kt() {
  gt &&
    _t &&
    ((_t = !1),
    dt.classList.add(`is-settings`),
    (ft.hidden = !1),
    jt(ft, `is-entering`),
    ft.focus({ preventScroll: !0 }));
}
function At(e) {
  document.documentElement.style.setProperty(`--bg-opacity`, String(e / 100));
}
function jt(e, t) {
  (e.classList.remove(t),
    e.offsetWidth,
    e.classList.add(t),
    e.addEventListener(`animationend`, () => e.classList.remove(t), {
      once: !0,
    }));
}
function F(e, t, n) {
  let r = document.createElement(e);
  return ((r.className = t), n !== void 0 && (r.textContent = n), r);
}
function Mt(e, t) {
  let n = F(`div`, `group`);
  return (n.append(...t), [F(`div`, `group-title`, e), n]);
}
function Nt(e, t, n, r = `div`) {
  let i = F(r, `settings-row`);
  i instanceof HTMLButtonElement && (i.type = `button`);
  let a = F(`div`, `settings-row__text`);
  return (
    a.append(F(`div`, `settings-row__title`, e)),
    n !== void 0 && a.append(F(`div`, `settings-row__hint`, n)),
    i.append(a),
    t && i.append(t),
    i
  );
}
function Pt(e, t, n) {
  let r = F(`button`, `switch`);
  ((r.type = `button`),
    r.setAttribute(`role`, `switch`),
    r.setAttribute(`aria-label`, t),
    r.append(F(`span`, `switch__knob`)));
  let i = (e) => r.setAttribute(`aria-checked`, String(e));
  return (
    i(e),
    r.addEventListener(`click`, () =>
      n(r.getAttribute(`aria-checked`) !== `true`),
    ),
    { el: r, set: i }
  );
}
function Ft(e) {
  let t = {
    ArrowUp: `Up`,
    ArrowDown: `Down`,
    ArrowLeft: `Left`,
    ArrowRight: `Right`,
    Backquote: "`",
    Minus: `-`,
    Equal: `=`,
    BracketLeft: `[`,
    BracketRight: `]`,
    Semicolon: `;`,
    Quote: `'`,
    Comma: `,`,
    Period: `.`,
    Slash: `/`,
    Backslash: `\\`,
  };
  return t[e]
    ? t[e]
    : /^Key[A-Z]$/.test(e)
      ? e.slice(3)
      : /^Digit[0-9]$/.test(e)
        ? e.slice(5)
        : e;
}
var It = new Set([`Control`, `Alt`, `Shift`, `Meta`, `OS`, `AltGraph`]),
  Lt = 1500,
  Rt = (e) => e.map((e) => F(`kbd`, `keycap`, e));
function zt(e) {
  let t = e.hotkey,
    n = !1,
    r = 0,
    i = !1,
    a = F(`button`, `hotkey-field`);
  ((a.type = `button`),
    a.setAttribute(`aria-label`, `呼出快捷键，点击后按下新的组合键`));
  let o = Nt(`呼出快捷键`, a),
    s = F(`div`, `settings-row__hint is-below`);
  (o.classList.add(`is-stacked`), o.append(s));
  let c = F(`button`, `settings-row settings-row--action`, `恢复默认`);
  c.type = `button`;
  let l = (e = ``) => {
    (a.replaceChildren(...Rt(t.split(`+`))),
      a.classList.remove(`is-recording`),
      (s.textContent = e),
      s.classList.remove(`is-tip`),
      s.classList.toggle(`is-error`, e !== ``),
      (c.hidden = t === ut));
  };
  l(e.hotkeyOk ? `` : `被其他软件占用了，换一个吧`);
  let u = (r) => {
      ((n = !0),
        a.replaceChildren(...Rt(r.split(`+`))),
        e
          .setHotkey(r)
          .then((e) => {
            ((t = e), l());
          })
          .catch((e) => l(`未保存：${e}`))
          .finally(() => {
            n = !1;
          }));
    },
    d = () => {
      (clearTimeout(r), (r = 0));
    },
    f = () => {
      ((s.textContent = `没录到组合键。按住 Ctrl 或 Alt 再按一个键；如果按了没反应，可能被其他软件占用了`),
        s.classList.add(`is-tip`));
    },
    p = (e) => {
      e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        e.metaKey ||
        (d(), (a.textContent = `请按下新的快捷键…`), i && f(), (i = !1));
    },
    m = () => {
      wt &&
        ((wt = null),
        d(),
        document.removeEventListener(`keyup`, p, !0),
        document.removeEventListener(`pointerdown`, g, !0),
        window.removeEventListener(`blur`, h),
        a.blur(),
        e.resumeHotkey());
    },
    h = () => {
      wt && (m(), l());
    },
    g = (e) => {
      e.target !== a && h();
    };
  return (
    a.addEventListener(`click`, () => {
      wt ||
        n ||
        (e.pauseHotkey(),
        a.classList.add(`is-recording`),
        (i = !1),
        (a.textContent = `请按下新的快捷键…`),
        (s.textContent = ``),
        s.classList.remove(`is-error`, `is-tip`),
        (wt = (e) => {
          if (
            e.key === `Escape` &&
            !e.ctrlKey &&
            !e.altKey &&
            !e.shiftKey &&
            !e.metaKey
          )
            return h();
          let t = [
            e.ctrlKey && `Ctrl`,
            e.altKey && `Alt`,
            e.shiftKey && `Shift`,
            e.metaKey && `Win`,
          ].filter(Boolean);
          if (It.has(e.key)) {
            (t.length
              ? a.replaceChildren(...Rt(t), `…`)
              : (a.textContent = `请按下新的快捷键…`),
              (i = t.length > 0),
              t.length && !r && (r = window.setTimeout(f, Lt)));
            return;
          }
          let n = [...t, Ft(e.code)].join(`+`);
          (m(), u(n));
        }),
        document.addEventListener(`keyup`, p, !0),
        document.addEventListener(`pointerdown`, g, !0),
        window.addEventListener(`blur`, h));
    }),
    c.addEventListener(`click`, () => {
      !n && t !== `Alt+Shift+T` && u(ut);
    }),
    {
      rows: [o, c],
      stop: () => {
        (h(), (s.textContent = ``));
      },
    }
  );
}
function Bt(e) {
  let t = F(`div`, `toast toast--plain is-in`, e);
  (ft.append(t), window.setTimeout(() => t.remove(), 3e3));
}
function Vt(e) {
  let t = F(`div`, `settings__error`),
    n = (e) => {
      t.textContent = String(e);
    },
    r = Pt(e.simpleMode, `简洁模式`, (i) => {
      (r.set(i),
        (t.textContent = ``),
        e.setSimpleMode(i).catch((e) => {
          (r.set(!i), n(e));
        }));
    }),
    i = Nt(`简洁模式`, r.el);
  i.dataset.row = `simple`;
  let a = e.grain,
    o = F(`div`, `settings-seg`);
  (o.setAttribute(`role`, `radiogroup`),
    o.setAttribute(`aria-label`, `颗粒感`));
  let s = [
      [`off`, `关闭`],
      [`fine`, `细腻`],
      [`standard`, `标准`],
      [`coarse`, `粗糙`],
    ].map(([r, i]) => {
      let s = F(`button`, `settings-seg__item`, i);
      return (
        (s.type = `button`),
        (s.dataset.grain = r),
        s.setAttribute(`role`, `radio`),
        s.addEventListener(`click`, () => {
          if (a === r) return;
          o.classList.add(`is-ready`);
          let i = a;
          ((a = r),
            l(),
            (t.textContent = ``),
            e.setGrain(r).catch((t) => {
              ((a = i), l(), e.setGrain(i).catch(() => {}), n(t));
            }));
        }),
        o.append(s),
        s
      );
    }),
    c = F(`span`, `segmented__thumb settings-seg__thumb`);
  (c.setAttribute(`aria-hidden`, `true`), o.prepend(c));
  let l = () => {
    s.forEach((e, t) => {
      let n = e.dataset.grain === a;
      (e.setAttribute(`aria-checked`, String(n)),
        e.classList.toggle(`is-active`, n),
        n && o.style.setProperty(`--i`, String(t)));
    });
  };
  l();
  let u = Nt(`颗粒感`, o);
  u.dataset.row = `grain`;
  let d = F(`span`, `settings-row__value`),
    f = F(`input`, `slider`);
  ((f.type = `range`),
    (f.min = `40`),
    (f.max = `100`),
    (f.step = `5`),
    (f.value = String(e.opacity)),
    f.setAttribute(`aria-label`, `背景不透明度`));
  let p = () => {
    let e = Number(f.value);
    ((d.textContent = `${e}%`),
      f.style.setProperty(`--p`, `${((e - 40) / 60) * 100}%`));
  };
  p();
  let m = 0;
  (f.addEventListener(`input`, () => {
    (p(),
      At(Number(f.value)),
      !m &&
        (m = requestAnimationFrame(() => {
          ((m = 0), e.setOpacity(Number(f.value), !1));
        })));
  }),
    f.addEventListener(`change`, () => {
      (cancelAnimationFrame(m), (m = 0), e.setOpacity(Number(f.value), !0));
    }));
  let h = Nt(`背景不透明度`, d);
  (h.classList.add(`is-stacked`),
    (bt = F(`div`, `settings-row__hint is-below`)),
    h.append(f, bt),
    Ct(e.glassOff));
  let g = zt(e),
    _ = e.collapseMode,
    v = [],
    y = () => {
      for (let e of v) {
        let t = e.value === _;
        (e.el.setAttribute(`aria-checked`, String(t)), (e.check.hidden = !t));
        let n = e.el.querySelector(`.settings-row__hint`);
        n && (n.hidden = !t);
      }
    },
    b = (r, i, a) => {
      let o = F(`span`, `settings-row__check`);
      o.innerHTML = O.check;
      let s = Nt(i, o, a, `button`);
      return (
        s.classList.add(`settings-row--choice`),
        s.setAttribute(`role`, `radio`),
        s.addEventListener(`click`, () => {
          if (_ === r) return;
          let i = _;
          ((_ = r),
            y(),
            (t.textContent = ``),
            e
              .setCollapseMode(r)
              .then(() => {
                (r === `click_away` && Bt(`现在点窗口外面试试`),
                  r === `edge` && Bt(`把窗口拖到屏幕左、右或上边缘试试`));
              })
              .catch((e) => {
                ((_ = i), y(), n(e));
              }));
        }),
        v.push({ value: r, el: s, check: o }),
        s
      );
    },
    x = F(`div`, `settings-row__hint is-below`),
    S = (e) => {
      ((x.textContent = e ? St[e] : ``), (x.hidden = !e));
    };
  S(e.autostartProblem);
  let C = Pt(e.autostart, `开机自启`, (r) => {
      (C.set(r),
        (t.textContent = ``),
        e
          .setAutostart(r)
          .then((e) => C.set(e))
          .catch((e) => {
            (C.set(!r), n(e));
          })
          .finally(() => void e.checkAutostart().then(S, () => {})));
    }),
    w = Pt(e.autoUpdate === !0, `自动检查更新`, (r) => {
      (w.set(r),
        (t.textContent = ``),
        e.setAutoUpdate(r).catch((e) => {
          (w.set(!r), n(e));
        }));
    }),
    T = F(`button`, `settings-about__check`, `检查更新`);
  T.type = `button`;
  let E = F(`div`, `settings-row__hint is-below settings-about__note`);
  ((E.hidden = !0),
    (vt = { check: T, note: E }),
    T.addEventListener(`click`, () => {
      T.disabled || (Et(!0), e.checkUpdate());
    }));
  let D = Nt(`Mist Todo`, T, `v${e.version}`);
  (D.classList.add(`is-stacked`), D.append(E));
  let ee = Nt(`开机自启`, C.el);
  return (
    ee.classList.add(`is-stacked`),
    ee.append(x),
    pt.replaceChildren(
      t,
      ...Mt(`外观`, [i, h, u]),
      ...Mt(`呼出`, g.rows),
      ...Mt(`收起方式`, [
        b(`desktop`, `桌面常驻`, `平时在其他窗口下面，用快捷键呼出`),
        b(`edge`, `贴边隐藏`, `拖到屏幕边缘，不用时缩进去`),
        b(`click_away`, `点击外部隐藏`, `用快捷键呼出，点外面就隐藏`),
      ]),
      ...Mt(`通用`, [
        ee,
        Nt(`自动检查更新`, w.el, `只查看版本号，不上传任务数据`),
      ]),
      ...Mt(`关于`, [D]),
    ),
    y(),
    ht(),
    () => {
      (cancelAnimationFrame(m), g.stop(), clearTimeout(yt), (vt = null));
    }
  );
}
function Ht(e) {
  if (gt) return;
  let t = Vt(e);
  (dt.classList.add(`is-settings`),
    (ft.hidden = !1),
    (pt.scrollTop = 0),
    jt(ft, `is-entering`),
    ft.focus({ preventScroll: !0 }));
  let n = (e) => {
      _t ||
        (wt
          ? (e.preventDefault(), e.stopImmediatePropagation(), wt(e))
          : e.isComposing ||
            (e.key === `Escape` && (e.preventDefault(), Ut()),
            e.stopImmediatePropagation()));
    },
    r = () => Ut();
  (document.addEventListener(`keydown`, n, !0),
    mt.addEventListener(`click`, r),
    (gt = () => {
      (t(),
        document.removeEventListener(`keydown`, n, !0),
        mt.removeEventListener(`click`, r),
        e.onClose());
    }));
}
function Ut() {
  let e = gt;
  e &&
    ((gt = null),
    (_t = !1),
    (ft.hidden = !0),
    dt.classList.remove(`is-settings`),
    jt(dt, `is-returning`),
    e());
}
var I = document.querySelector(`#list`),
  L = document.querySelector(`#new-task`),
  Wt = document.querySelector(`#new-task-wrap`),
  Gt = document.querySelector(`#info`),
  Kt = document.querySelector(`#segmented`),
  qt = document.querySelector(`#notice`);
(Te(I, document.querySelector(`#vscroll`)),
  (document.documentElement.dataset.input = `pointer`),
  document.addEventListener(
    `pointerdown`,
    () => (document.documentElement.dataset.input = `pointer`),
    !0,
  ),
  document.addEventListener(
    `keydown`,
    () => (document.documentElement.dataset.input = `keyboard`),
    !0,
  ));
var Jt = !1;
document.addEventListener(
  `pointerdown`,
  () =>
    (Jt = !!document.querySelector(`.ctx-menu, .time-panel, .repeat-panel`)),
  !0,
);
var R = [],
  z = `todo`,
  B = null,
  Yt = 0,
  V = !1,
  H = null,
  U = !1,
  Xt = [];
function Zt() {
  return R.filter((e) => e.status === `todo`).sort(
    (e, t) =>
      y(e.quadrant) - y(t.quadrant) ||
      (e.order ?? 0) - (t.order ?? 0) ||
      e.created_at.localeCompare(t.created_at),
  );
}
function Qt() {
  return R.filter((e) => e.status === `done` && e.completed_at).sort((e, t) =>
    t.completed_at.localeCompare(e.completed_at),
  );
}
function $t(e, t, n = !1) {
  let r = document.createElement(`div`);
  ((r.className = `task`),
    (r.dataset.id = e.id),
    (r.dataset.q = String(e.quadrant)));
  let i = document.createElement(`button`);
  ((i.className = `task__check`),
    i.setAttribute(`aria-label`, t),
    (i.tabIndex = -1));
  let a = document.createElement(`div`);
  a.className = `task__body`;
  let o = document.createElement(`span`);
  if (
    ((o.className = `task__title`), (o.textContent = e.title), e.repeat || n)
  ) {
    let t = document.createElement(`div`);
    ((t.className = `task__line`),
      t.append(o),
      n && t.append(en()),
      e.repeat && t.append(ln(e)),
      a.append(t));
  } else a.append(o);
  if (e.note) {
    let t = document.createElement(`span`);
    ((t.className = `task__note`),
      (t.textContent = e.note.replace(/\s*\n\s*/g, ` `)),
      a.append(t));
  }
  return (r.append(i, a), { row: r, body: a });
}
function en() {
  let e = document.createElement(`span`);
  return ((e.className = `task__star`), (e.innerHTML = O.starFilled), e);
}
var tn = `.is-editing, .is-editing-note`;
function nn() {
  let e = document.createElement(`span`);
  return ((e.className = `note-ico`), (e.innerHTML = O.note), e);
}
async function rn(e) {
  (z === `quadrant` && (await Xn(`todo`)), q(e), an(e));
}
function an(e) {
  let t = R.find((t) => t.id === e),
    n = I.querySelector(`.task[data-id="${e}"]`),
    r = n?.querySelector(`.task__body`);
  if (!t || !n || !r || V) return;
  ((V = !0), pn(), n.classList.add(`is-editing-note`));
  let i = document.createElement(`textarea`);
  ((i.className = `note-edit`),
    (i.value = t.note ?? ``),
    (i.rows = 1),
    (i.spellcheck = !1),
    (i.placeholder = `备注`));
  let a = document.createElement(`div`);
  a.className = `note-edit-wrap`;
  let o = document.createElement(`div`);
  ((o.className = `vscroll`),
    (o.hidden = !0),
    (o.innerHTML = `<i class="vscroll__thumb"></i>`),
    a.append(i, o));
  let s = r.querySelector(`.task__note`);
  (s ? s.replaceWith(a) : r.querySelector(`.task__title, .task__line`).after(a),
    Te(i, o));
  let c = () => {
    ((i.style.height = `auto`), (i.style.height = `${i.scrollHeight}px`));
  };
  (c(),
    i.addEventListener(`input`, c),
    i.focus(),
    i.setSelectionRange(i.value.length, i.value.length),
    n.addEventListener(`mousedown`, (e) => {
      e.target !== i && e.preventDefault();
    }));
  let l = !1,
    u = async () => {
      if (l) return;
      ((l = !0), document.hasFocus() || oi());
      let n = t.note ?? ``,
        r = !1;
      if (n !== i.value)
        try {
          ((R = await E.setNote(e, i.value)),
            (r = !!n.trim() && !R.find((t) => t.id === e)?.note));
        } catch (e) {
          Q(String(e));
        }
      ((V = !1), K(), r && Z(`备注已删除`, () => E.setNote(e, n)));
    };
  (i.addEventListener(`keydown`, (e) => {
    (e.stopPropagation(),
      !(e.isComposing || ei || e.keyCode === 229) &&
        (e.key === `Escape` || (e.key === `Enter` && e.ctrlKey)) &&
        (e.preventDefault(), u()));
  }),
    i.addEventListener(`blur`, () => void u()));
}
var on = !0;
function sn(e) {
  return w().find((t) => t.repeat?.series === e);
}
function cn(e) {
  let t = e.repeat?.series;
  if (e.status !== `done` || !t) return;
  let n = sn(t);
  if (n)
    return R.filter(
      (e) => e.status === `done` && e.repeat?.series === t,
    ).reduce((e, t) => (t.created_at > e.created_at ? t : e)).id === e.id
      ? n
      : void 0;
}
function ln(e) {
  let t = document.createElement(`span`);
  return (
    (t.className = `repeat-ico`),
    (t.innerHTML = O.repeat),
    e.status !== `done` && (t.dataset.tip = Qe(e.repeat, e.repeat.streak)),
    t
  );
}
function un(e) {
  if (!e.repeat?.on) return e.created_at;
  let t = new Date(`${e.repeat.on}T00:00:00`);
  return Number.isNaN(t.getTime()) ||
    t.getTime() <= new Date(e.created_at).getTime()
    ? e.created_at
    : t.toISOString();
}
function dn(e) {
  let t = e.repeat,
    n = Ze(t, t.streak);
  return `下一次 ${et(t.on)}${n ? ` · ${n}` : ``}`;
}
var W = document.createElement(`div`);
((W.className = `float-tip`), (W.hidden = !0), document.body.append(W));
var fn;
function pn() {
  (clearTimeout(fn), (W.hidden = !0));
}
(document.addEventListener(`pointerover`, (e) => {
  let t = e.target.closest(`[data-tip]`);
  t &&
    (clearTimeout(fn),
    (fn = window.setTimeout(() => {
      ((W.textContent = t.dataset.tip),
        W.classList.remove(`float-tip--wrap`, `float-tip--note`),
        (W.hidden = !1));
      let e = t.getBoundingClientRect(),
        n = W.offsetWidth,
        r = W.offsetHeight,
        i = Math.max(
          6,
          Math.min(e.left + e.width / 2 - n / 2, innerWidth - n - 6),
        ),
        a = e.bottom + 6 + r <= innerHeight - 6 ? e.bottom + 6 : e.top - 6 - r;
      ((W.style.left = `${i}px`), (W.style.top = `${a}px`));
    }, 300)));
}),
  document.addEventListener(`pointerout`, (e) => {
    e.target.closest(`[data-tip]`) && pn();
  }),
  document.addEventListener(`wheel`, pn, { passive: !0, capture: !0 }),
  document.addEventListener(`pointerdown`, pn, !0));
var mn = 500,
  hn = `.task__title, .quad__text`;
function gn(e) {
  return z === `done` ||
    ve() ||
    V ||
    e.closest(tn) ||
    I.querySelector(tn) ||
    ae() ||
    Ve() ||
    ot()
    ? !1
    : e.scrollWidth > e.clientWidth + 0.5;
}
(document.addEventListener(`pointerover`, (e) => {
  let t = e.target.closest(hn);
  t &&
    I.contains(t) &&
    e.buttons === 0 &&
    ((e.relatedTarget && t.contains(e.relatedTarget)) ||
      (clearTimeout(fn),
      gn(t) &&
        (fn = window.setTimeout(() => {
          if (!t.isConnected || !gn(t)) return;
          ((W.textContent = t.textContent ?? ``),
            W.classList.remove(`float-tip--note`),
            W.classList.add(`float-tip--wrap`),
            (W.hidden = !1));
          let e = t.getBoundingClientRect(),
            n = W.offsetWidth,
            r = W.offsetHeight,
            i = Math.max(6, Math.min(e.left - 8, innerWidth - n - 6)),
            a = e.bottom + 6,
            o = a + r <= innerHeight - 6 ? a : Math.max(6, e.top - 6 - r);
          ((W.style.left = `${i}px`), (W.style.top = `${o}px`));
        }, mn))));
}),
  document.addEventListener(`pointerout`, (e) => {
    let t = e.target.closest(hn);
    !t || (e.relatedTarget && t.contains(e.relatedTarget)) || pn();
  }));
function _n(e) {
  let t = e.closest(`[data-id]`)?.dataset.id,
    n = R.find((e) => e.id === t)?.note;
  if (!n || !e.isConnected || ve() || V || ae()) return;
  let r = document.createElement(`span`);
  ((r.className = `float-tip__clamp`),
    (r.textContent = n),
    W.replaceChildren(r),
    W.classList.add(`float-tip--wrap`, `float-tip--note`),
    (W.hidden = !1));
  let i = e.getBoundingClientRect(),
    a = W.offsetWidth,
    o = W.offsetHeight,
    s = Math.max(6, Math.min(i.left + i.width / 2 - a / 2, innerWidth - a - 6)),
    c =
      i.bottom + 6 + o <= innerHeight - 6
        ? i.bottom + 6
        : Math.max(6, i.top - 6 - o);
  ((W.style.left = `${s}px`), (W.style.top = `${c}px`));
}
(document.addEventListener(`pointerover`, (e) => {
  let t = e.target.closest(`.note-ico`);
  t &&
    e.buttons === 0 &&
    ((e.relatedTarget && t.contains(e.relatedTarget)) ||
      (clearTimeout(fn), (fn = window.setTimeout(() => _n(t), mn))));
}),
  document.addEventListener(`pointerout`, (e) => {
    let t = e.target.closest(`.note-ico`);
    !t || (e.relatedTarget && t.contains(e.relatedTarget)) || pn();
  }),
  document.addEventListener(`click`, (e) => {
    let t = e.target.closest(`.note-ico`);
    t && !be() && (clearTimeout(fn), _n(t));
  }));
function vn(e) {
  let t = document.createElement(`div`);
  return ((t.className = `group-title`), (t.textContent = e), t);
}
function yn() {
  let e = document.createElement(`div`);
  return ((e.className = `group`), e);
}
function bn(e) {
  let t = document.createElement(`div`);
  ((t.className = `empty`), (t.textContent = e), I.append(t));
}
function xn(e = `全部完成，休息一下`) {
  let t = document.createElement(`div`);
  t.className = `empty empty--todo`;
  let n = document.createElementNS(`http://www.w3.org/2000/svg`, `svg`);
  (n.setAttribute(`viewBox`, `0 0 48 48`),
    n.setAttribute(`class`, `empty__icon`),
    n.setAttribute(`aria-hidden`, `true`));
  let r = document.createElementNS(`http://www.w3.org/2000/svg`, `circle`);
  (r.setAttribute(`cx`, `24`),
    r.setAttribute(`cy`, `24`),
    r.setAttribute(`r`, `20`));
  let i = document.createElementNS(`http://www.w3.org/2000/svg`, `path`);
  (i.setAttribute(`d`, `M15 25.5l6.5 6.5L33.5 17`), n.append(r, i));
  let a = document.createElement(`span`);
  ((a.textContent = e), t.append(n, a), I.append(t));
}
function Sn(e) {
  let t = new Map(Xt.map((e, t) => [e, t])),
    n = new Map();
  for (let e of R) {
    let r = t.get(e.id),
      i = e.repeat?.series;
    r !== void 0 && i && n.set(i, Math.max(n.get(i) ?? -1, r));
  }
  let r = (e) =>
    t.get(e.id) ?? (e.repeat ? n.get(e.repeat.series) : void 0) ?? 1 / 0;
  return [...e].sort(
    (e, t) => r(e) - r(t) || e.created_at.localeCompare(t.created_at),
  );
}
function Cn(e) {
  let t = new Set(e),
    n = [...e],
    r = null;
  for (let e of Xt) {
    if (t.has(e)) {
      r = e;
      continue;
    }
    let i = r === null ? 0 : n.indexOf(r) + 1;
    (n.splice(i, 0, e), (r = e));
  }
  return n;
}
function wn() {
  if (U) return Sn(R.filter((e) => e.status === `todo`));
  let e = H === null ? Zt() : Zt().filter((e) => e.quadrant === H);
  return [...e.filter(G), ...e.filter((e) => !G(e))];
}
function G(e) {
  return e.starred_on === p();
}
function Tn(e, t = !0) {
  let n = document.createElement(`span`);
  if (
    ((n.className = `task__due`),
    n.classList.toggle(`is-overdue`, h(e.due_at)),
    n.append(te(O.clock, m(e.due_at))),
    (n.title = h(e.due_at) ? `已过期` : `提醒时间`),
    t)
  ) {
    let e = document.createElement(`button`);
    ((e.type = `button`),
      (e.className = `task__due-clear`),
      (e.title = `清除时间`),
      (e.innerHTML = O.cross),
      n.append(e));
  }
  return n;
}
function En(e) {
  if (e.length === 0) return xn(`没有待办`);
  let t = yn();
  I.append(t);
  for (let n of e) {
    let { row: e } = $t(n, `完成`, G(n)),
      r = n.due_at ? void 0 : hi.get(n.id);
    (r && e.append(Si(r)), n.due_at && e.append(Tn(n)), t.append(e));
  }
}
function Dn() {
  let e = wn();
  if ((I.replaceChildren(), U)) return En(e);
  if (e.length === 0)
    return H === null ? xn() : bn(`这个象限里没有待完成的任务`);
  let t = e.filter(G),
    n = (e) => {
      let t = yn();
      return (e && I.append(vn(e)), I.append(t), t);
    },
    r = t.length ? n(`今日焦点`) : null,
    i = t.length < e.length ? n(t.length ? `其他` : null) : null;
  for (let t of e) {
    let e = G(t) ? r : i,
      { row: n } = $t(t, `完成`),
      a = t.due_at ? void 0 : hi.get(t.id);
    (a && n.append(Si(a)), t.due_at && n.append(Tn(t)), e.append(n));
  }
}
function On() {
  let e = Qt();
  if ((I.replaceChildren(), e.length === 0)) return xn(`还没有完成的任务`);
  let t = [[], [], []];
  for (let n of e) t[Math.min(2, Math.max(0, f(n.completed_at)))].push(n);
  t.forEach((e, t) => {
    if (e.length === 0) return;
    let n = yn();
    I.append(vn([`今天`, `昨天`, `更早`][t]), n);
    for (let t of e) {
      let { row: e, body: r } = $t(t, `撤销完成`);
      e.classList.add(`is-done`);
      let i = document.createElement(`span`);
      i.className = `task__sub`;
      let a = document.createElement(`span`),
        o = cn(t);
      if (t.repeat) {
        if (
          ((a.textContent = o ? `${S(t.completed_at)} ·` : S(t.completed_at)),
          i.append(a),
          o)
        ) {
          let e = document.createElement(`span`);
          ((e.className = `task__next`),
            (e.textContent = dn(o)),
            i.append(` `, e));
        }
      } else {
        a.textContent = `${S(t.completed_at)} ·`;
        let e = document.createElement(`span`);
        ((e.textContent = `用时 ${x(un(t), t.completed_at)}`),
          i.append(a, ` `, e));
      }
      (r.append(i), n.append(e));
    }
  });
}
var kn = {
    1: `立即做`,
    2: `计划做`,
    3: `快速处理`,
    4: `以后再说`,
    0: `未分类`,
  },
  An = { 1: `立即做`, 2: `计划做`, 3: `快速处理`, 4: `以后再说` },
  jn = { ...kn },
  Mn = (e) => (e === 0 ? 4 : e - 1),
  Nn = [``, ``, ``, ``, ``];
function Pn(e) {
  Nn = [0, 1, 2, 3, 4].map((t) => e[t]?.trim() ?? ``);
  for (let e of [1, 2, 3, 4, 0]) {
    let t = Nn[Mn(e)] || kn[e];
    ((jn[e] = t),
      e !== 0 &&
        ((An[e] = t),
        document
          .querySelector(`.quad-dot[data-q="${e}"]`)
          ?.setAttribute(`data-tip`, t)));
  }
}
function Fn() {
  let e = Zt(),
    t = document.createElement(`div`);
  t.className = `quadrants`;
  let n = (t, n) => {
    let r = document.createElement(`section`);
    ((r.className = t === 0 ? `quad quad--none` : `quad`),
      (r.dataset.q = String(t)));
    let i = document.createElement(`div`);
    i.className = `quad__head`;
    let a = document.createElement(`span`);
    a.className = `quad__title`;
    let o = document.createElement(`i`);
    o.className = `quad__dot`;
    let s = document.createElement(`span`);
    ((s.textContent = n), (s.className = `quad__name`), a.append(o, s));
    let c = document.createElement(`span`);
    c.className = `quad__count`;
    let l = e.filter((e) => e.quadrant === t),
      u = document.createElement(`span`);
    ((u.className = `quad__num`), (u.textContent = String(l.length)));
    let d = document.createElement(`button`);
    ((d.type = `button`),
      (d.className = `quad__add`),
      (d.tabIndex = -1),
      d.setAttribute(`aria-label`, `在${n}里新建任务`),
      (d.textContent = `＋`),
      c.append(u, d),
      i.append(a, c));
    let f = document.createElement(`div`);
    f.className = `quad__list`;
    for (let e of l) {
      let t = document.createElement(`div`);
      ((t.className = `quad__item`), (t.dataset.id = e.id));
      let n = document.createElement(`button`);
      ((n.className = `task__check`),
        n.setAttribute(`aria-label`, `完成`),
        (n.tabIndex = -1));
      let r = document.createElement(`span`);
      ((r.className = `quad__text`),
        (r.textContent = e.title),
        t.append(n, r),
        e.note && t.append(nn()),
        e.repeat && t.append(ln(e)),
        f.append(t));
    }
    if (l.length === 0) {
      let e = document.createElement(`div`);
      ((e.className = `quad__empty`), (e.textContent = `暂无`), f.append(e));
    }
    return (r.append(i, f), r);
  };
  for (let e of [1, 2, 3, 4]) t.append(n(e, An[e]));
  let r = n(0, jn[0]);
  (e.some((e) => e.quadrant === 0) || r.classList.add(`quad--hidden`),
    t.append(r),
    I.replaceChildren(t),
    In());
}
function In() {
  I.querySelectorAll(`.quad`).forEach((e) => {
    let t = e.querySelector(`.quad__list`);
    if (t.clientHeight === 0 || t.scrollHeight <= t.clientHeight) return;
    let n = Array.from(t.querySelectorAll(`.quad__item`));
    if (n.length === 0) return t.replaceChildren();
    let r = document.createElement(`button`);
    ((r.type = `button`),
      (r.className = `quad__more`),
      (r.tabIndex = -1),
      (r.dataset.q = e.dataset.q),
      t.append(r));
    let i = 0;
    for (
      r.textContent = `还有 0 项`;
      n.length > 0 && t.scrollHeight > t.clientHeight;
    )
      (n.pop().remove(), i++, (r.textContent = `还有 ${i} 项`));
    t.scrollHeight > t.clientHeight && r.remove();
  });
}
function Ln() {
  let e = R.filter((e) => e.status === `todo`).length;
  Gt.textContent = `${b()} · ${e} 项待办`;
}
var Rn = document.querySelector(`#filter-chip`);
function zn() {
  ((Rn.hidden = H === null || z !== `todo`),
    H !== null &&
      ((Rn.dataset.q = String(H)),
      (document.querySelector(`#filter-chip-name`).textContent = jn[H])));
}
function Bn() {
  H !== null && ((H = null), K());
}
function Vn() {
  Hn(I);
}
function Hn(e) {
  for (let t of e.querySelectorAll(`.repeat-ico, .note-ico, .task__star`)) {
    let e = t.previousElementSibling;
    if (!e || !e.matches(`.task__title, .quad__text`)) continue;
    e.style.maxWidth = ``;
    let n = e.firstChild;
    if (!(n instanceof Text) || e.scrollWidth <= e.clientWidth) continue;
    let r = e.getBoundingClientRect(),
      i = Wn(e),
      a = document.createRange(),
      o = (e) => (
        a.setStart(n, 0),
        a.setEnd(n, e),
        a.getBoundingClientRect().right
      ),
      s = 0,
      c = n.length;
    for (; s < c;) {
      let e = (s + c + 1) >> 1;
      o(e) <= r.right - i + 0.5 ? (s = e) : (c = e - 1);
    }
    s > 0 && (e.style.maxWidth = `${Math.ceil(o(s) - r.left + i)}px`);
  }
}
var Un = null;
function Wn(e) {
  if (((Un ??= document.createElement(`canvas`).getContext(`2d`)), !Un))
    return 0;
  let t = getComputedStyle(e);
  return (
    (Un.font = t.font || `${t.fontWeight} ${t.fontSize} ${t.fontFamily}`),
    Un.measureText(`…`).width
  );
}
new ResizeObserver(() => Vn()).observe(I);
function K() {
  (U && z === `quadrant` && (z = `todo`),
    document.documentElement.classList.toggle(`is-simple`, U),
    Ln(),
    Kt.style.setProperty(`--i`, String(Gr.indexOf(z))),
    (Wt.hidden = z !== `todo`),
    zn(),
    I.classList.toggle(`view--quadrant`, z === `quadrant`),
    Kt.querySelectorAll(`.segmented__item`).forEach((e) => {
      e.classList.toggle(`is-active`, e.dataset.view === z);
    }),
    z === `todo` ? Dn() : z === `done` ? On() : Fn(),
    X.classList.contains(`is-in`) && jr(),
    Vn(),
    qn(),
    xi(),
    bi());
}
function Gn() {
  return z === `done`
    ? Qt().map((e) => e.id)
    : z === `todo`
      ? wn().map((e) => e.id)
      : Zt()
          .map((e) => e.id)
          .filter((e) => I.querySelector(`[data-id="${e}"]`));
}
function Kn() {
  return B ? I.querySelector(`[data-id="${B}"]`) : null;
}
function qn() {
  let e = Gn();
  if (
    (B &&
      !e.includes(B) &&
      (B = e.length ? e[Math.min(Yt, e.length - 1)] : null),
    I.querySelectorAll(`.is-selected`).forEach((e) =>
      e.classList.remove(`is-selected`),
    ),
    !B)
  )
    return;
  Yt = e.indexOf(B);
  let t = Kn();
  (t?.classList.add(`is-selected`), t?.scrollIntoView({ block: `nearest` }));
}
function q(e) {
  ((B = e), qn());
}
function Jn(e) {
  let t = Gn();
  if (t.length === 0) return;
  let n = B ? t.indexOf(B) : -1,
    r;
  ((r =
    n < 0
      ? e === 1
        ? 0
        : t.length - 1
      : Math.min(t.length - 1, Math.max(0, n + e))),
    q(t[r]));
}
function Yn() {
  (I.classList.remove(`fade-in`), I.offsetWidth, I.classList.add(`fade-in`));
}
async function Xn(e, t = null) {
  if (!(U && e === `quadrant`) && (e !== z || t !== H)) {
    ((z = e), (H = t), (B = null));
    try {
      R = await E.list();
    } catch (e) {
      Q(String(e));
    }
    (K(),
      Yn(),
      E.setView(z).catch((e) => Q(String(e))),
      z === `todo` && L.focus());
  }
}
var Zn = document.querySelector(`#quad-dots`),
  Qn = 0,
  $n = !1;
function er() {
  let e = v(L.value);
  return e.matched ? e.quadrant : Qn;
}
var tr = !1,
  nr;
function rr() {
  tr && (clearTimeout(nr), (nr = window.setTimeout(ir, 300)));
}
function ir() {
  if ((clearTimeout(nr), !tr)) return;
  let e = L.value;
  (e.trim()
    ? E.saveDraft({
        text: e,
        quadrant: Qn,
        due_override: pr,
        due_dismissed: mr,
      })
    : E.clearDraft()
  ).catch(() => {});
}
async function ar() {
  let e = await E.loadDraft().catch(() => null);
  (e &&
    !L.value &&
    ((L.value = e.text),
    (Qn = e.quadrant),
    (pr = e.due_override),
    (mr = e.due_dismissed),
    await _r(),
    or()),
    (tr = !0));
}
function or() {
  rr();
  let e = er();
  (Zn.querySelectorAll(`[data-q]`).forEach((t) =>
    t.classList.toggle(`is-picked`, Number(t.dataset.q) === e),
  ),
    Zn.classList.toggle(`has-pick`, e !== 0));
}
function sr(e) {
  let t = v(L.value);
  (t.matched && (L.value = t.title), (Qn = e), or());
}
function cr(e) {
  sr((((er() + e) % 5) + 5) % 5);
}
async function lr() {
  let e = v(L.value);
  if (!e.title) return;
  let t = e.matched ? e.quadrant : U ? 0 : Qn;
  await _r();
  let n = J ? J.title || J.phrase : e.title,
    r = pr?.due_at ?? J?.due_at ?? null;
  try {
    ((R = await E.create(n, t, r)),
      H !== null && t !== H && (H = null),
      (L.value = ``),
      or(),
      vr(),
      ir(),
      K());
  } catch (e) {
    Q(String(e));
  }
}
var ur = document.querySelector(`#due-chip`),
  dr = document.querySelector(`#due-chip-main`),
  fr = document.querySelector(`#due-chip-label`),
  J = null,
  pr = null,
  mr = null,
  hr = 0,
  gr;
async function _r() {
  clearTimeout(gr);
  let e = ++hr,
    t = v(L.value).title;
  if (!t) {
    vr();
    return;
  }
  mr && !t.includes(mr) && (mr = null);
  let n = await E.parseDue(t).catch(() => null);
  e === hr && ((J = n && n.phrase !== mr ? n : null), xr());
}
function vr() {
  ((J = null), (pr = null), (mr = null), xr());
}
var yr = document.querySelector(`#new-task-mirror`);
function br() {
  let e = L.value,
    t = J?.phrase,
    n = t ? e.indexOf(t) : -1;
  if (n < 0) yr.replaceChildren(document.createTextNode(e));
  else {
    let r = document.createElement(`span`);
    ((r.className = `new-task-mirror__due`),
      (r.textContent = t),
      yr.replaceChildren(
        document.createTextNode(e.slice(0, n)),
        r,
        document.createTextNode(e.slice(n + t.length)),
      ));
  }
  yr.scrollLeft = L.scrollLeft;
}
L.addEventListener(`scroll`, () => (yr.scrollLeft = L.scrollLeft));
function xr() {
  if ((rr(), br(), ur.querySelector(`.due-chip__edit`))) return;
  let e = pr?.label ?? J?.label;
  ((ur.hidden = !e),
    (fr.textContent = e ?? ``),
    ur.classList.toggle(`is-edited`, !!pr));
}
(L.addEventListener(`input`, () => {
  (br(), clearTimeout(gr), (gr = window.setTimeout(() => void _r(), 120)));
}),
  ur.addEventListener(`mousedown`, (e) => e.preventDefault()),
  dr.addEventListener(`click`, () => {
    let e = pr ?? J;
    qe({
      anchor: ur,
      current: e ? { due_at: e.due_at, label: e.label } : null,
      parse: (e) => E.parseDue(e),
      makeDue: (e, t) => E.makeDue(e, t),
      today: p(),
      now: l,
      onPick: (e) => {
        pr = { due_at: e.due_at, label: e.label };
      },
      onClose: () => {
        (xr(), L.focus());
      },
    });
  }),
  document.querySelector(`#due-chip-clear`).addEventListener(`click`, () => {
    (Sr(), L.focus());
  }));
function Sr() {
  ((mr = J?.phrase ?? null), (J = null), (pr = null), xr());
}
function Cr(e) {
  let t = I.querySelector(`[data-id="${e}"]`),
    n = R.find((t) => t.id === e);
  t &&
    n &&
    !V &&
    ((V = !0),
    t.classList.add(`is-editing-due`),
    qe({
      anchor: t,
      taskTitle: n.title,
      current: n.due_at ? { due_at: n.due_at, label: m(n.due_at) } : null,
      parse: (e) => E.parseDue(e),
      makeDue: (e, t) => E.makeDue(e, t),
      today: p(),
      now: l,
      onPick: (t) => void Vr(E.setDue(e, t.due_at)),
      onClose: () => {
        ((V = !1), t.classList.remove(`is-editing-due`));
      },
    }));
}
function wr(e, t) {
  Vr(E.star(e, t));
}
var Tr = (e) => new Promise((t) => setTimeout(t, e));
function Y(e, t, n = M(`--dur`)) {
  let r = new Map();
  (I.querySelectorAll(`[data-id]`).forEach((e) =>
    r.set(e.dataset.id, e.getBoundingClientRect().top),
  ),
    (R = e),
    K(),
    !pe() &&
      I.querySelectorAll(`[data-id]`).forEach((e) => {
        if (e.dataset.id === t) return;
        let i = r.get(e.dataset.id);
        if (i === void 0) return;
        let a = i - e.getBoundingClientRect().top;
        Math.abs(a) < 0.5 ||
          e.animate(
            [
              { transform: `translateY(${a}px)` },
              { transform: `translateY(0)` },
            ],
            { duration: n, easing: ue },
          );
      }));
}
var X = document.querySelector(`#toast`),
  Er = document.querySelector(`#toast-text`),
  Dr,
  Or = null;
function kr() {
  (clearTimeout(Dr),
    (Or = null),
    X.classList.remove(`is-in`),
    I.classList.remove(`has-toast`));
}
var Ar = 100;
function jr() {
  ((X.style.bottom = ``), (X.style.top = ``));
  let e = X.offsetParent;
  if (z !== `quadrant` || !e) return;
  let t = e.getBoundingClientRect(),
    n = X.offsetHeight,
    r = X.offsetWidth,
    i = t.left + (t.width - r) / 2,
    a = Array.from(I.querySelectorAll(`.quad__item, .quad__more`)).map(de),
    o = (e) =>
      a.every(
        (t) =>
          t.bottom <= e || t.top >= e + n || t.right <= i || t.left >= i + r,
      );
  if (
    o(
      X.getBoundingClientRect().top -
        parseFloat(getComputedStyle(X).translate.split(` `)[1] || `0`),
    )
  )
    return;
  let s = I.querySelector(`.quad[data-q="0"]:not(.quad--hidden)`);
  if (s) {
    let e = s.getBoundingClientRect().top - 6 - n;
    if (o(e)) {
      X.style.bottom = `${Math.round(t.bottom - e - n)}px`;
      return;
    }
  }
  let c = Kt.getBoundingClientRect();
  ((X.style.bottom = `auto`),
    (X.style.top = `${Math.round(c.top + c.height / 2 - n / 2 - t.top)}px`));
}
function Mr(e, t, n) {
  ((Er.textContent = e),
    (Or = t),
    X.classList.toggle(`toast--plain`, !t),
    (X.hidden = !1),
    jr(),
    X.offsetWidth,
    X.classList.add(`is-in`));
  let r = I.querySelectorAll(`[data-id]`),
    i = r[r.length - 1],
    a = !!i && i.getBoundingClientRect().top < I.getBoundingClientRect().bottom;
  I.classList.add(`has-toast`);
  let o = I.scrollHeight - I.clientHeight - I.scrollTop;
  (o > 0 &&
    (a || o <= Ar) &&
    I.scrollTo({ top: I.scrollHeight, behavior: pe() ? `auto` : `smooth` }),
    clearTimeout(Dr),
    (Dr = window.setTimeout(kr, n)));
}
function Z(e, t) {
  Mr(e, t, 3e3);
}
function Nr(e, t = 2500) {
  Mr(e, null, t);
}
document.querySelector(`#toast-undo`).addEventListener(`click`, async () => {
  let e = Or;
  if ((kr(), e))
    try {
      Y(await e());
    } catch (e) {
      Q(String(e));
    }
});
async function Pr(e) {
  try {
    (Y(await E.remove(e)), Z(`已删除`, () => E.restore(e)));
  } catch (e) {
    Q(String(e));
  }
}
var Fr = 0;
async function Ir(e) {
  let t = I.querySelector(`.task[data-id="${e}"], .quad__item[data-id="${e}"]`),
    n = z !== `done`;
  if (!t || Fr || pe())
    try {
      let t = R.find((t) => t.id === e);
      (Y(await (n ? E.complete(e) : E.reopen(e))),
        n && Z(Lr(t), () => E.reopen(e)));
    } catch (e) {
      Q(String(e));
    }
  else {
    Fr++;
    try {
      let r = R.find((t) => t.id === e),
        i = n ? E.complete(e) : E.reopen(e);
      (i.catch(() => {}),
        n &&
          (t.classList.add(`is-checking`),
          await Tr(M(`--dur-fast`) * 0.6),
          t.classList.add(`is-striking`),
          await Tr(M(`--dur-fast`) * 1.3)),
        t.classList.add(`is-leaving`),
        await Tr(160),
        Y(await i),
        n && Z(Lr(r), () => E.reopen(e)));
    } catch (e) {
      (t.classList.remove(`is-checking`, `is-striking`, `is-leaving`),
        Q(String(e)));
    } finally {
      Fr--;
    }
  }
}
function Lr(e) {
  let t = e?.repeat?.series;
  if (!t) return `已完成`;
  let n = sn(t);
  return n?.repeat
    ? `已完成 · 下一次：${et(n.repeat.on)}`
    : `已完成 · 循环已结束`;
}
function Rr(e) {
  let t = I.querySelector(`[data-id="${e}"]`),
    n = R.find((t) => t.id === e);
  if (!t || !n || V) return;
  let r = n.status === `done`,
    i = r ? cn(n) : void 0;
  if (r && !i) return;
  let a = n.repeat?.series;
  ((V = !0), t.classList.add(`is-editing-due`));
  let o = () => I.querySelector(`[data-id="${e}"]`) ?? t,
    s = () =>
      r
        ? a
          ? (sn(a)?.repeat ?? null)
          : null
        : (R.find((t) => t.id === e)?.repeat ?? null);
  lt({
    anchor: o,
    taskTitle: n.title,
    current: s(),
    defaultDate: n.due_at ? p(new Date(n.due_at)) : p(),
    canSkip: !r,
    apply: async (t) => (
      (R = await E.setRepeat(e, t)),
      K(),
      o().classList.add(`is-editing-due`),
      s()
    ),
    today: p(),
    time: r
      ? void 0
      : {
          value: () => {
            let t = R.find((t) => t.id === e)?.due_at;
            if (!t) return null;
            let n = new Date(t);
            return `${String(n.getHours()).padStart(2, `0`)}:${String(n.getMinutes()).padStart(2, `0`)}`;
          },
          set: async (t) => {
            let n = R.find((t) => t.id === e);
            if (!n) return;
            let r = null;
            if (t) {
              let e = n.repeat?.on ?? (n.due_at ? p(new Date(n.due_at)) : p()),
                i = await E.makeDue(e, t);
              if (!i) throw `钟点不对，如 14:30`;
              r = i.due_at;
            }
            ((R = await E.setDue(e, r)),
              K(),
              o().classList.add(`is-editing-due`));
          },
        },
    skip: () => void zr(e),
    stop: () => void Br(e, r ? i.id : null),
    onClose: () => {
      ((V = !1),
        I.querySelector(`[data-id="${e}"]`)?.classList.remove(
          `is-editing-due`,
        ));
    },
  });
}
async function zr(e) {
  let t = R.find((t) => t.id === e)?.repeat?.series;
  try {
    Y(await E.skipRepeat(e));
    let n = t ? sn(t) : void 0;
    Z(
      n?.repeat ? `已跳过 · 下一次：${et(n.repeat.on)}` : `已跳过 · 循环已结束`,
      () => E.restore(e),
    );
  } catch (e) {
    Q(String(e));
  }
}
async function Br(e, t) {
  let n = R.find((t) => t.id === e)?.repeat;
  try {
    ((R = await E.stopRepeat(e)),
      K(),
      t
        ? Z(`已停止循环`, () => E.restore(t))
        : n && Z(`已停止循环`, () => E.restoreRepeat(e, n)));
  } catch (e) {
    Q(String(e));
  }
}
async function Vr(e) {
  try {
    ((R = await e), K());
  } catch (e) {
    Q(String(e));
  }
}
function Hr(e) {
  let t = R.find((t) => t.id === e),
    n = I.querySelector(`[data-id="${e}"]`),
    r = n?.querySelector(`.task__title, .quad__text`);
  if (!t || !n || !r || V) return;
  V = !0;
  let i = document.createElement(`input`);
  ((i.className = `rename row-input`),
    (i.value = t.title),
    (i.spellcheck = !1),
    n.classList.add(`is-editing`),
    n.removeAttribute(`title`),
    r.removeAttribute(`title`),
    r.replaceChildren(i),
    i.focus(),
    i.select(),
    n.addEventListener(`mousedown`, (e) => {
      e.target !== i && e.preventDefault();
    }));
  let a = t.status === `todo`,
    o = null,
    s = null,
    c = document.createElement(`span`);
  ((c.className = `rename-hint`), (c.hidden = !0));
  let l = document.createElement(`span`),
    u = document.createElement(`button`);
  ((u.type = `button`),
    (u.className = `rename-hint__clear`),
    (u.textContent = `✕`),
    (u.title = `不设为提醒时间`),
    c.append(l, u),
    n.querySelector(`.task__body`)?.append(c),
    u.addEventListener(`mousedown`, (e) => e.preventDefault()),
    u.addEventListener(`click`, () => {
      ((s = o?.phrase ?? null), (o = null), (c.hidden = !0));
    }));
  let d = 0,
    f,
    p = async () => {
      if (!a) return;
      let e = ++d,
        t = await E.parseDue(i.value).catch(() => null);
      e === d &&
        ((o = t && t.phrase !== s ? t : null),
        (c.hidden = !o),
        l.replaceChildren(
          ...(o ? [te(O.clock, `${o.label} · 保存后设为提醒时间`)] : []),
        ));
    };
  i.addEventListener(`input`, () => {
    (clearTimeout(f), (f = window.setTimeout(() => void p(), 120)));
  });
  let m = !1,
    h = async (n) => {
      if (m) return;
      ((m = !0), clearTimeout(f));
      let r = i.value.trim();
      if (!n || !r) return ((V = !1), K());
      (document.hasFocus() || oi(), await p());
      let a = o ? o.title || o.phrase : r;
      try {
        (a !== t.title && (R = await E.rename(e, a)),
          o && (R = await E.setDue(e, o.due_at)));
      } catch (e) {
        Q(String(e));
      }
      ((V = !1), K());
    };
  (i.addEventListener(`keydown`, (e) => {
    e.isComposing ||
      ei ||
      e.keyCode === 229 ||
      (e.key === `Enter`
        ? (e.preventDefault(), h(!0))
        : e.key === `Escape` && (e.preventDefault(), h(!1)),
      e.stopPropagation());
  }),
    i.addEventListener(`blur`, () => void h(!0)));
}
function Ur(e, t) {
  let n = t.querySelector(`.quad__list`);
  if (!n || V) return;
  ((V = !0), t.querySelector(`.quad__empty`)?.remove());
  let r = document.createElement(`div`);
  r.className = `quad__item quad__item--new`;
  let i = document.createElement(`span`);
  i.className = `task__check is-static`;
  let a = document.createElement(`input`);
  ((a.className = `row-input`),
    (a.placeholder = `新任务`),
    (a.spellcheck = !1),
    r.append(i, a),
    n.prepend(r),
    a.focus());
  let o = !1,
    s = (t) => {
      if (o) return;
      ((o = !0), (V = !1));
      let n = a.value.trim();
      t && n ? Vr(E.create(n, e)) : K();
    };
  (a.addEventListener(`keydown`, (e) => {
    e.isComposing ||
      (e.key === `Enter`
        ? (e.preventDefault(), s(!0))
        : e.key === `Escape` && (e.preventDefault(), s(!1)),
      e.stopPropagation());
  }),
    a.addEventListener(`blur`, () => s(!1)));
}
async function Wr() {
  (z !== `todo` && (await Xn(`todo`)), L.focus());
  let e = L.value.length;
  (L.setSelectionRange(e, e), or(), br());
}
var Gr = [`todo`, `done`, `quadrant`];
function Q(e) {
  ((qt.textContent = e), (qt.hidden = !1));
}
(L.addEventListener(`keydown`, (e) => {
  e.key === `Enter` && !e.isComposing
    ? (e.preventDefault(), lr())
    : e.key !== `Tab` ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.isComposing ||
      (e.preventDefault(), U || cr(e.shiftKey ? -1 : 1));
}),
  L.addEventListener(`input`, or),
  L.addEventListener(`blur`, ir),
  window.addEventListener(`beforeunload`, ir),
  L.addEventListener(`blur`, (e) => {
    if (
      !e.relatedTarget?.closest(`.new-task-wrap, .time-panel`) &&
      !document.querySelector(`.time-panel`) &&
      document.hasFocus()
    ) {
      if ($n) return ($n = !1);
      ((Qn = 0), or());
    }
  }),
  Zn.addEventListener(`mousedown`, (e) => e.preventDefault()),
  Zn.addEventListener(`click`, (e) => {
    let t = e.target.closest(`button[data-q]`);
    if (!t) return;
    let n = Number(t.dataset.q);
    sr(er() === n ? 0 : n);
  }),
  I.addEventListener(`mousedown`, (e) => {
    e.target.closest(`.task__check`) &&
      !I.querySelector(tn) &&
      e.preventDefault();
  }),
  I.addEventListener(`dblclick`, (e) => {
    if (z === `done` || V || ve() || be()) return;
    let t = e.target;
    if (
      t.closest(
        `.task__check, .task__due, .task__suggest, .rename-hint, .task__note, .note-ico`,
      )
    )
      return;
    let n = t.closest(`[data-id]`);
    n && (q(n.dataset.id), Hr(n.dataset.id));
  }),
  document.querySelector(`#filter-chip-clear`).addEventListener(`click`, Bn));
var Kr;
function qr(e = 120, t = !0) {
  (clearTimeout(Kr),
    (Kr = window.setTimeout(() => {
      if (document.documentElement.classList.contains(`is-dragging`) || ve())
        return qr(120, t);
      z !== `quadrant` || V || ((!t || Jr()) && K());
    }, e)));
}
new ResizeObserver(() => qr()).observe(I);
function Jr() {
  for (let e of I.querySelectorAll(`.quad:not(.quad--hidden) .quad__list`)) {
    if (e.scrollHeight > e.clientHeight + 1) return !0;
    let t = e.querySelector(`.quad__more`),
      n = e.querySelector(`.quad__item`),
      r = Array.from(e.children).reduce((e, t) => e + t.offsetHeight, 0);
    if (t && e.clientHeight - r >= (n?.offsetHeight ?? 30)) return !0;
    let i =
      Number(e.closest(`.quad`)?.querySelector(`.quad__num`)?.textContent) || 0;
    if (!n && !t && i > 0 && e.clientHeight >= 30) return !0;
  }
  return !1;
}
I.addEventListener(`click`, (e) => {
  if (xe()) return;
  let t = e.target;
  if (t.closest(tn)) return;
  let n = t.closest(`.task__note`);
  if (n && !V) {
    let e = n.closest(`[data-id]`)?.dataset.id;
    e && (q(e), an(e));
    return;
  }
  if (t.closest(`.task__due-clear`)) {
    let e = t.closest(`[data-id]`)?.dataset.id;
    e && Vr(E.setDue(e, null));
    return;
  }
  let r = t.closest(`.task__suggest-yes`),
    i = t.closest(`.task__suggest-no`);
  if (r || i) {
    let e = t.closest(`[data-id]`)?.dataset.id;
    e && (r ? Ci(e) : wi(e));
    return;
  }
  let a = t.closest(`.quad__add`);
  if (a) {
    let e = a.closest(`.quad`);
    Ur(Number(e.dataset.q), e);
    return;
  }
  let o = t.closest(`.quad__more`);
  if (o) {
    Xn(`todo`, Number(o.dataset.q));
    return;
  }
  let s = t.closest(`[data-id]`);
  s
    ? (q(s.dataset.id), t.closest(`.task__check`) && Ir(s.dataset.id))
    : Jt || q(null);
});
var Yr = `button, input, textarea, a, [role=button], .ctx-menu, .time-panel, .repeat-panel, #toast, .toast, .vscroll, .quad-dots, .due-chip, .filter-chip, .suggest-row`;
(document.addEventListener(`click`, (e) => {
  let t = e.target;
  Jt ||
    !(t instanceof Element) ||
    I.contains(t) ||
    t.closest(Yr) ||
    (B && q(null));
}),
  document.addEventListener(`keydown`, (e) => {
    if (e.isComposing) return;
    let t = e.key,
      n = e.target instanceof HTMLInputElement;
    if (e.ctrlKey && !e.altKey && !e.metaKey) {
      if (t === `1` || t === `2` || t === `3`)
        (e.preventDefault(), Xn(Gr[Number(t) - 1]));
      else if (t === `Tab`) {
        e.preventDefault();
        let t = U ? Gr.slice(0, 2) : Gr,
          n = e.shiftKey ? t.length - 1 : 1;
        Xn(t[(t.indexOf(z) + n) % t.length]);
      } else (t === `n` || t === `N`) && (e.preventDefault(), Wr());
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (n) {
      if (e.target !== L) return;
      t === `Escape`
        ? (e.preventDefault(),
          L.value ? ((L.value = ``), He(), vr(), ir()) : E.hideWindow())
        : (t === `ArrowDown` || t === `ArrowUp`) &&
          (e.preventDefault(), L.blur(), Jn(t === `ArrowDown` ? 1 : -1));
      return;
    }
    switch (t) {
      case `Escape`:
        (e.preventDefault(), q(null), E.hideWindow());
        return;
      case `n`:
      case `N`:
        (e.preventDefault(), Wr());
        return;
      case `ArrowDown`:
      case `ArrowUp`:
        (e.preventDefault(), Jn(t === `ArrowDown` ? 1 : -1));
        return;
    }
    if (!B) return;
    let r = B;
    switch (t) {
      case `Enter`:
      case ` `:
        (e.preventDefault(), Ir(r));
        return;
      case `0`:
      case `1`:
      case `2`:
      case `3`:
      case `4`:
        if ((e.preventDefault(), U)) return;
        pa(r, Number(t)).catch((e) => Q(String(e)));
        return;
      case `F2`:
        (e.preventDefault(), Hr(r));
        return;
      case `Delete`:
        (e.preventDefault(), Pr(r));
        return;
    }
  }),
  qt.addEventListener(`click`, () => {
    qt.hidden = !0;
  }),
  Kt.querySelectorAll(`.segmented__item`).forEach((e) => {
    e.addEventListener(`click`, () => {
      let t = e.dataset.view;
      (t === `todo` || t === `done` || t === `quadrant`) && Xn(t);
    });
  }));
var Xr = document.querySelector(`#pin-btn`);
((Xr.innerHTML = O.pin),
  (document.querySelector(`#due-chip-icon`).innerHTML = O.clock));
var Zr = !1;
function Qr(e) {
  ((Zr = e),
    Xr.classList.toggle(`is-pinned`, e),
    Xr.setAttribute(`aria-pressed`, String(e)),
    (Xr.title = e ? `取消固定` : `固定在最上层`));
}
(Xr.addEventListener(`click`, () => {
  E.setPinned(!Zr).catch((e) => Q(String(e)));
}),
  o(`pinned-changed`, (e) => Qr(e.payload)),
  document.querySelector(`#drag-bar`).addEventListener(`pointerdown`, (e) => {
    e.button === 0 &&
      (e.preventDefault(),
      E.startDrag(e.clientX, e.clientY).catch((e) => Q(String(e))),
      E.settings().then((e) => {
        e.collapse_mode === `edge` &&
          document.activeElement === L &&
          (($n = !0), L.blur(), ($n = !1));
      }));
  }));
var $r = document.querySelector(`#snap-glow`);
(o(`snap-flash`, (e) => {
  (($r.className = `snap-glow`),
    $r.offsetWidth,
    $r.classList.add(`is-flashing`, ...e.payload.map((e) => `is-${e}`)));
}),
  $r.addEventListener(`animationend`, () => {
    $r.className = `snap-glow`;
  }),
  o(`edge-no-tuck`, () => Nr(`这条边不能自动隐藏，拖到外侧边缘试试`)),
  o(`edge-pinned`, () => Nr(`已固定在最上层，取消图钉后才会自动缩进`, 4e3)));
var ei = !1;
(document.addEventListener(`compositionstart`, () => (ei = !0)),
  document.addEventListener(`compositionend`, () => (ei = !1)));
var ti = !1;
(L.addEventListener(`pointerdown`, () => (ti = !0)),
  L.addEventListener(`blur`, () => (ti = !1)));
function ni() {
  if (ei) return `composing`;
  let e = document.hasFocus() ? document.activeElement : null;
  if (e === L) {
    if (L.value) return `new-task-draft`;
    if (ti) return `new-task-clicked`;
  } else if (e instanceof HTMLInputElement) return `typing`;
  return V
    ? `editing`
    : ae()
      ? `menu`
      : Ve()
        ? `time-panel`
        : ot()
          ? `repeat-panel`
          : Tt()
            ? `settings`
            : ve()
              ? `task-drag`
              : Fi()
                ? `briefing`
                : null;
}
var ri = null,
  ii = !1,
  ai = 0;
setInterval(() => {
  let e = ni();
  e !== ri && ((ri = e), E.setEdgeHold(e !== null, e).catch(() => {}));
  let t = performance.now();
  (ei || ve() || Fi() || I.querySelector(tn)) && (ai = t);
  let n = t - ai < 300;
  n !== ii && ((ii = n), E.setClickAwayHold(n).catch(() => {}));
}, 150);
function oi() {
  ((ai = performance.now()),
    !ii && ((ii = !0), E.setClickAwayHold(!0).catch(() => {})));
}
var si = document.querySelector(`#settings-btn`);
si.innerHTML = O.gear;
async function ci() {
  (A(), He());
  let [e, t, n, i, a, o] = await Promise.all([
    E.settings(),
    E.autostart().catch(() => !1),
    r().catch(() => ``),
    E.hotkeyRegistered().catch(() => !0),
    E.glassOff().catch(() => null),
    E.autostartProblem().catch(() => null),
  ]);
  Tt() ||
    Ht({
      simpleMode: U,
      setSimpleMode: li,
      grain: e.grain,
      setGrain: async (e) => {
        (mi(e), await E.setGrain(e));
      },
      opacity: e.opacity,
      glassOff: a,
      collapseMode: e.collapse_mode,
      setCollapseMode: (e) => E.setCollapseMode(e),
      hotkey: e.hotkey,
      hotkeyOk: i,
      setHotkey: (e) => E.setHotkey(e),
      pauseHotkey: () => void E.pauseHotkey().catch(() => {}),
      resumeHotkey: () => void E.resumeHotkey().catch(() => {}),
      autostart: t,
      autostartProblem: o,
      checkAutostart: () => E.autostartProblem(),
      autoUpdate: e.auto_update,
      version: n,
      setOpacity: (e, t) => void E.setOpacity(e, t).catch((e) => Q(String(e))),
      setAutostart: (e) => E.setAutostart(e),
      setAutoUpdate: (e) => E.setAutoUpdate(e),
      checkUpdate: () => {
        ((Zi = !0),
          E.checkUpdate().catch((e) => {
            ((Zi = !1), Et(!1), Dt(String(e), !0));
          }));
      },
      onClose: () => {
        ((Zi = !1), z === `todo` && L.focus());
      },
    });
}
async function li(e) {
  if (e === U) return;
  let t;
  if (e) {
    Xt = await E.flatOrder().catch(() => []);
    let e = R.filter((e) => e.status === `todo`);
    t = Cn((Xt.length ? Sn(e) : Zt()).map((e) => e.id));
  } else t = wn().map((e) => e.id);
  ((R = await E.setSimpleMode(e, t)),
    (U = e),
    e && ((Xt = t), (H = null)),
    K());
}
function ui(e) {
  let t = e.due_at ? Date.parse(e.due_at) : NaN;
  return Number.isNaN(t)
    ? e.repeat?.on
      ? [e.repeat.on, 1, 0]
      : null
    : [p(new Date(t)), 0, t];
}
function di(e, t) {
  let n = ui(e),
    r = ui(t);
  return !n || !r
    ? n
      ? -1
      : +!!r
    : n[0] < r[0]
      ? -1
      : n[0] > r[0]
        ? 1
        : n[1] - r[1] || n[2] - r[2];
}
async function fi(e) {
  try {
    if (U) {
      let e = wn().map((e) => e.id),
        t = [...wn()].sort(di).map((e) => e.id),
        n = t.filter((t, n) => t !== e[n]).length;
      if (n === 0) return;
      ((Xt = await E.saveFlatByDate(Cn(t), n, !1)),
        Y(R),
        Z(
          `已按日期整理`,
          async () => ((Xt = await E.saveFlatByDate(Cn(e), n, !0)), R),
        ));
      return;
    }
    let t = await E.reorderByDate(e);
    if (t.moved === 0) return;
    (Y(t.tasks), Z(`已按日期整理`, () => E.restoreOrder(t.before)));
  } catch (e) {
    Q(String(e));
  }
}
function pi(e) {
  let t = I.querySelector(`.quad[data-q="${e}"] .quad__name`);
  if (!t || V) return;
  ((V = !0), pn());
  let n = document.createElement(`input`);
  ((n.className = `row-input quad__rename`),
    (n.maxLength = 6),
    (n.spellcheck = !1),
    (n.value = jn[e]),
    (n.placeholder = kn[e]),
    n.setAttribute(`aria-label`, `象限名称`),
    t.replaceWith(n),
    n.focus(),
    n.select());
  let r = !1,
    i = async (t) => {
      if (r) return;
      ((r = !0), (V = !1));
      let i = n.value.trim(),
        a = [...Nn],
        o = Mn(e);
      if (((a[o] = i === kn[e] ? `` : i), t && a[o] !== Nn[o]))
        try {
          Pn(await E.setQuadrantNames(a));
        } catch (e) {
          Q(String(e));
        }
      K();
    };
  (n.addEventListener(`keydown`, (e) => {
    e.isComposing ||
      (e.stopPropagation(),
      e.key === `Enter`
        ? (e.preventDefault(), i(!0))
        : e.key === `Escape` && (e.preventDefault(), i(!1)));
  }),
    n.addEventListener(`blur`, () => void i(!0)),
    n.addEventListener(`dblclick`, (e) => e.stopPropagation()));
}
(I.addEventListener(`dblclick`, (e) => {
  let t = e.target.closest(`.quad__title`),
    n = t?.closest(`.quad`);
  t && n && z === `quadrant` && (e.preventDefault(), pi(Number(n.dataset.q)));
}),
  I.addEventListener(
    `click`,
    (e) => {
      let t = e.target.closest(`.repeat-ico`),
        n = t?.closest(`[data-id]`)?.dataset.id,
        r = n ? R.find((e) => e.id === n) : void 0;
      t &&
        r &&
        !be() &&
        !V &&
        on &&
        (r.status !== `done` || cn(r)) &&
        (e.stopPropagation(), pn(), q(r.id), Rr(r.id));
    },
    !0,
  ));
function mi(e) {
  document.documentElement.dataset.grain =
    e === `off` || e === `fine` || e === `coarse` ? e : `standard`;
}
(si.addEventListener(`click`, () => void ci()),
  o(`open-settings`, () => {
    Tt() || ci();
  }));
var hi = new Map(),
  gi = document.querySelector(`#suggest-row`),
  _i = document.querySelector(`#suggest-pill`),
  vi;
async function yi() {
  let e = await E.scanDue().catch(() => null);
  if (!e) return;
  let t = new Map(e.map((e) => [e.id, e.parsed])),
    n =
      t.size === hi.size &&
      [...t].every(([e, t]) => hi.get(e)?.due_at === t.due_at);
  ((hi = t), xi(), !n && z === `todo` && !V && K());
}
function bi() {
  (clearTimeout(vi), (vi = window.setTimeout(() => void yi(), 400)));
}
function xi() {
  let e = [...hi.keys()].filter((e) =>
    R.some((t) => t.id === e && t.status === `todo` && !t.due_at),
  ).length;
  ((gi.hidden = e === 0 || z !== `todo`),
    (_i.textContent = `${e} 项可能带时间`));
}
_i.addEventListener(`click`, async () => {
  H !== null && (await Xn(`todo`));
  let e = I.querySelector(`.task:has(.task__suggest)`);
  e &&
    (e.scrollIntoView({ block: `center`, behavior: pe() ? `auto` : `smooth` }),
    e.classList.remove(`is-flash`),
    e.offsetWidth,
    e.classList.add(`is-flash`));
});
function Si(e) {
  let t = document.createElement(`span`);
  ((t.className = `task__suggest`), (t.title = `标题里像是写了时间`));
  let n = document.createElement(`span`);
  ((n.className = `task__suggest-label`), n.append(te(O.clock, e.label)));
  let r = document.createElement(`span`);
  ((r.className = `task__suggest-q`), (r.textContent = `?`));
  let i = document.createElement(`button`);
  ((i.type = `button`),
    (i.className = `task__suggest-yes`),
    (i.title = `设为提醒时间（标题不变）`),
    (i.innerHTML = O.check));
  let a = document.createElement(`button`);
  return (
    (a.type = `button`),
    (a.className = `task__suggest-no`),
    (a.title = `忽略，以后不再提示`),
    (a.innerHTML = O.cross),
    t.append(n, r, i, a),
    t
  );
}
async function Ci(e) {
  let t = hi.get(e);
  t && (hi.delete(e), await Vr(E.setDue(e, t.due_at)), xi());
}
async function wi(e) {
  (hi.delete(e),
    await E.skipDueScan([e]).catch((e) => Q(String(e))),
    K(),
    xi());
}
var Ti = document.querySelector(`#briefing`),
  Ei = document.querySelector(`#briefing-top`),
  Di = document.querySelector(`#briefing-body`),
  Oi = document.querySelector(`#briefing-foot`),
  $ = document.querySelector(`.window`),
  ki = Te(Di, document.querySelector(`#briefing-vscroll`)),
  Ai = ``,
  ji = 1,
  Mi = new Map(),
  Ni = null,
  Pi = 5;
o(`show-briefing`, async () => {
  (await E.takeBriefing().catch(() => !1)) && Ii();
});
function Fi() {
  return !Ti.hidden;
}
function Ii() {
  (da(),
    (Ai = ``),
    (Ni = null),
    (ji = 1),
    (Mi = new Map()),
    A(),
    Bi(),
    (Ti.hidden = !1),
    $.classList.add(`is-briefing`),
    (Di.scrollTop = 0),
    ki(),
    Ti.classList.add(`is-entering`),
    Ti.addEventListener(
      `animationend`,
      () => Ti.classList.remove(`is-entering`),
      { once: !0 },
    ),
    Ti.focus({ preventScroll: !0 }),
    E.edgeReveal().catch(() => {}));
}
function Li() {
  ((Ti.hidden = !0),
    $.classList.remove(`is-briefing`),
    $.classList.add(`is-returning`),
    $.addEventListener(
      `animationend`,
      () => $.classList.remove(`is-returning`),
      { once: !0 },
    ),
    z === `todo` && L.focus({ preventScroll: !0 }),
    E.finishBriefing().catch(() => {}));
}
function Ri(e) {
  return e.due_at && h(e.due_at)
    ? { text: `已过期`, overdue: !0 }
    : e.due_at && f(e.due_at) === 0
      ? { text: m(e.due_at), overdue: !1 }
      : { text: jn[e.quadrant], overdue: !1 };
}
function zi() {
  let e = document.createElement(`div`);
  e.className = `briefing__hello`;
  let t = l().getHours();
  e.textContent = t < 12 ? `早上好` : t < 18 ? `下午好` : `晚上好`;
  let n = document.createElement(`div`);
  ((n.className = `briefing__date`), (n.textContent = b()));
  let r = document.createElement(`div`);
  r.className = `briefing__list briefing__list--simple`;
  for (let e of Sn(R.filter((e) => e.status === `todo`))) {
    let { row: t } = $t(e, `完成`, G(e));
    t.querySelector(`.task__note`)?.remove();
    let n = t.querySelector(`.task__check`);
    ((n.tabIndex = -1),
      n.setAttribute(`aria-hidden`, `true`),
      e.due_at && t.append(Tn(e, !1)),
      r.append(t));
  }
  let i = document.createElement(`div`);
  ((i.className = `briefing__hint`),
    (i.textContent = `今天没有紧急的事，轻松开始吧`));
  let a = document.createElement(`button`);
  ((a.type = `button`),
    (a.className = `briefing__start`),
    (a.textContent = `开始今天`),
    a.addEventListener(`click`, Li),
    Ei.replaceChildren(e, n),
    Di.replaceChildren(r.childElementCount ? r : i),
    Oi.replaceChildren(a),
    requestAnimationFrame(() => Hn(Di)));
}
function Bi() {
  if (U) return zi();
  if (ji === 2) return Vi();
  let e = R.filter((e) => e.status === `todo`),
    t = (e) => !!e.due_at && f(e.due_at) === 0,
    n = e.filter((e) => h(e.due_at)),
    r = e.filter((e) => t(e) && !h(e.due_at)),
    i = e.filter((e) => e.quadrant === 1),
    a = R.filter(
      (e) => e.status === `done` && e.completed_at && f(e.completed_at) === 1,
    );
  if (!Ni) {
    let t = new Set();
    Ni = [...e.filter(G), ...n, ...r, ...i]
      .filter((e) => !t.has(e.id) && t.add(e.id))
      .slice(0, Math.max(6, e.filter(G).length))
      .map((e) => e.id);
  }
  let o = Ni.map((t) => e.find((e) => e.id === t)).filter((e) => !!e),
    s = e.filter(G).length,
    c = document.createElement(`div`);
  c.className = `briefing__hello`;
  let u = l().getHours();
  c.textContent = u < 12 ? `早上好` : u < 18 ? `下午好` : `晚上好`;
  let d = document.createElement(`div`);
  ((d.className = `briefing__date`), (d.textContent = b()));
  let p = document.createElement(`div`);
  p.className = `briefing__stats`;
  for (let [e, t, o] of [
    [r.length, `今日到期`, !1],
    [n.length, `已过期`, n.length > 0],
    [i.length, An[1], !1],
    [a.length, `昨天完成`, !1],
  ]) {
    let n = document.createElement(`div`);
    ((n.className = `briefing__stat`), n.classList.toggle(`is-warn`, o));
    let r = document.createElement(`b`);
    r.textContent = String(e);
    let i = document.createElement(`span`);
    ((i.textContent = t), n.append(r, i), p.append(n));
  }
  let m = document.createElement(`div`);
  ((m.className = `briefing__hint`),
    (m.textContent = o.length
      ? `选出今天最重要的事（最多 3 项，已选 ${s}）`
      : `今天没有紧急的事，轻松开始吧`));
  let g = document.createElement(`div`);
  g.className = `briefing__list`;
  for (let e of o) {
    let t = document.createElement(`button`);
    ((t.type = `button`),
      (t.className = `briefing__item`),
      (t.dataset.id = e.id),
      t.classList.toggle(`is-picked`, G(e)));
    let n = document.createElement(`span`);
    ((n.className = `briefing__star`),
      (n.innerHTML = G(e) ? O.starFilled : O.star));
    let r = document.createElement(`span`);
    ((r.className = `briefing__title`), (r.textContent = e.title));
    let i = Ri(e),
      a = document.createElement(`span`);
    ((a.className = `briefing__tag`),
      a.classList.toggle(`is-overdue`, i.overdue),
      (a.textContent = i.text),
      t.append(n, r, a),
      t.addEventListener(`click`, () => void Hi(e.id, !G(e))),
      g.append(t));
  }
  let _ = document.createElement(`div`);
  ((_.className = `briefing__error`), (_.textContent = Ai));
  let v = e.filter((e) => e.quadrant === 2).length,
    y = document.createElement(`button`);
  ((y.type = `button`),
    (y.className = `briefing__start`),
    v > Pi
      ? ((y.textContent = `下一步`),
        y.addEventListener(`click`, () => {
          ((ji = 2), Bi());
        }))
      : ((y.textContent = `开始今天`), y.addEventListener(`click`, Li)),
    Ei.replaceChildren(c, d, p),
    Di.replaceChildren(m, g, _),
    Oi.replaceChildren(y));
}
function Vi() {
  let e = R.filter(
      (e) => e.status === `todo` && (e.quadrant === 2 || Mi.has(e.id)),
    ),
    t = document.createElement(`div`);
  ((t.className = `briefing__hello`),
    (t.textContent = `「${An[2]}」有 ${e.filter((e) => e.quadrant === 2).length} 项`));
  let n = document.createElement(`div`);
  ((n.className = `briefing__date`),
    (n.textContent = `要挑几项挪到${An[1]}吗？`));
  let r = document.createElement(`div`);
  r.className = `briefing__list`;
  for (let t of e) {
    let e = t.quadrant === 1,
      n = document.createElement(`div`);
    ((n.className = `briefing__item`), n.classList.toggle(`is-moved`, e));
    let i = document.createElement(`i`);
    ((i.className = `briefing__qdot`), (i.dataset.q = String(t.quadrant)));
    let a = document.createElement(`span`);
    ((a.className = `briefing__title`), (a.textContent = t.title));
    let o = document.createElement(`button`);
    ((o.type = `button`),
      (o.className = `briefing__move`),
      (o.textContent = e ? `撤回` : `挪到${An[1]}`),
      o.addEventListener(`click`, async () => {
        try {
          let n = t.order;
          ((R = await E.setQuadrant(
            t.id,
            e ? 2 : 1,
            e ? (Mi.get(t.id) ?? null) : null,
          )),
            e ? Mi.delete(t.id) : Mi.set(t.id, n),
            K());
        } catch (e) {
          Q(String(e));
        }
        Bi();
      }),
      n.append(i, a, o),
      r.append(n));
  }
  let i = document.createElement(`button`);
  ((i.type = `button`),
    (i.className = `review__skip`),
    (i.textContent = `上一步`),
    i.addEventListener(`click`, () => {
      ((ji = 1), Bi());
    }));
  let a = document.createElement(`button`);
  ((a.type = `button`),
    (a.className = `briefing__start`),
    (a.textContent = `开始今天`),
    a.addEventListener(`click`, Li),
    Ei.replaceChildren(t, n),
    Di.replaceChildren(r),
    Oi.replaceChildren(i, a));
}
async function Hi(e, t) {
  try {
    ((R = await E.star(e, t)), (Ai = ``), K());
  } catch (e) {
    Ai = String(e);
  }
  Bi();
}
(Ti.addEventListener(`keydown`, (e) => {
  e.key === `Escape` && Fi() && (e.preventDefault(), e.stopPropagation(), Li());
}),
  o(`tasks-changed`, async () => {
    try {
      R = await E.list();
    } catch (e) {
      Q(String(e));
      return;
    }
    !V && !ve() && K();
  }),
  o(`select-task`, async (e) => {
    ((z !== `todo` || H !== null) && (await Xn(`todo`)),
      e.payload && q(e.payload));
  }));
var Ui = document.querySelector(`#update-card`),
  Wi = document.querySelector(`#update-banner`),
  Gi = document.querySelector(`#update-banner-text`),
  Ki = null,
  qi = !1;
function Ji(e, t, n) {
  let r = document.createElement(`div`);
  r.className = `briefing__card`;
  let i = document.createElement(`div`);
  if (
    ((i.className = `briefing__hello`), (i.textContent = e), r.append(i), t)
  ) {
    let e = document.createElement(`div`);
    ((e.className = `briefing__hint update-card__hint`),
      (e.textContent = t),
      r.append(e));
  }
  if (n.length) {
    let e = document.createElement(`div`);
    e.className = `review__actions`;
    for (let t of n) {
      let n = document.createElement(`button`);
      ((n.type = `button`),
        (n.className = t.main ? `briefing__start` : `review__skip`),
        (n.textContent = t.text),
        n.addEventListener(`click`, t.onClick),
        e.append(n));
    }
    r.append(e);
  }
  (Ui.replaceChildren(r),
    Ui.hidden && ((Ui.hidden = !1), Ui.offsetWidth),
    Ui.classList.add(`is-in`));
}
function Yi() {
  if (qi) return Xi();
  (Ui.classList.remove(`is-in`),
    window.setTimeout(() => {
      Ui.classList.contains(`is-in`) || (Ui.hidden = !0);
    }, M(`--dur-fast`)));
}
function Xi() {
  let e = (e) => {
    ((qi = !1), Yi(), E.setAutoUpdate(e).catch((e) => Q(String(e))));
  };
  Ji(
    `要自动检查更新吗？`,
    `只会访问 GitHub 查看最新版本号，任务数据不会上传。`,
    [
      { text: `不用了`, onClick: () => e(!1) },
      { text: `开启`, main: !0, onClick: () => e(!0) },
    ],
  );
}
var Zi = !1;
function Qi(e) {
  if (e.kind === `checking`) return Et(!0);
  switch (((Zi = !1), Et(!1), e.kind)) {
    case `latest`:
      return Dt(`已是最新版本（v${e.current}）`, !1);
    case `failed`:
      return Dt(`无法连接 GitHub，请稍后再试`, !0);
    case `limited`:
      return Dt(`GitHub 访问次数暂时用完，请约 ${e.minutes} 分钟后再试`, !0);
    case `available`:
      return (Ot(), (ua = kt), sa(e));
  }
}
function $i(e) {
  if (Zi && Tt()) return Qi(e);
  switch (e.kind) {
    case `checking`:
      return Nr(`正在检查更新…`);
    case `latest`:
      return Nr(`已是最新版本（v${e.current}）`);
    case `failed`:
      return Nr(`无法连接 GitHub，请稍后再试`);
    case `limited`:
      return Nr(`GitHub 访问次数暂时用完，请约 ${e.minutes} 分钟后再试`);
    case `available`:
      return ea(e.version, () => sa(e));
  }
}
function ea(e, t) {
  ((Gi.textContent = `新版本 v${e} 可用`),
    (Ki = t),
    (Gt.hidden = !0),
    (Wi.hidden = !1));
}
document.querySelector(`#update-banner-view`).addEventListener(`click`, () => {
  ((Wi.hidden = !0), (Gt.hidden = !1), Ki?.());
});
var ta = document.querySelector(`#update-page`),
  na = document.querySelector(`#update-top`),
  ra = document.querySelector(`#update-body`),
  ia = document.querySelector(`#update-foot`),
  aa = Te(ra, document.querySelector(`#update-vscroll`));
function oa() {
  return !ta.hidden;
}
function sa(e) {
  let t = document.createElement(`div`);
  ((t.className = `briefing__hello`),
    (t.textContent = `发现新版本 v${e.version}`));
  let n = document.createElement(`div`);
  ((n.className = `briefing__date`),
    r()
      .then((e) => (n.textContent = `当前版本 v${e}`))
      .catch(() => {}),
    na.replaceChildren(t, n),
    la(e.notes));
  let i = (e, t, n) => {
    let r = document.createElement(`button`);
    return (
      (r.type = `button`),
      (r.className = t ? `briefing__start` : `review__skip`),
      (r.textContent = e),
      r.addEventListener(`click`, () => {
        (da(), n?.());
      }),
      r
    );
  };
  (ia.replaceChildren(
    i(`以后再说`, !1),
    i(`跳过此版本`, !1, () => E.skipUpdate().catch((e) => Q(String(e)))),
    i(`去下载`, !0, () => E.openUpdatePage().catch((e) => Q(String(e)))),
  ),
    A(),
    (ta.hidden = !1),
    $.classList.add(`is-update`),
    (ra.scrollTop = 0),
    aa(),
    ta.classList.add(`is-entering`),
    ta.addEventListener(
      `animationend`,
      () => ta.classList.remove(`is-entering`),
      { once: !0 },
    ),
    ta.focus({ preventScroll: !0 }));
}
function ca(e) {
  return e.split(/\*\*(.+?)\*\*/).map((e, t) => {
    if (t % 2 == 0) return e;
    let n = document.createElement(`strong`);
    return ((n.textContent = e), n);
  });
}
function la(e) {
  let t = e.split(/\n\s*\n/).map((e) =>
      e
        .split(
          `
`,
        )
        .filter((e) => e.trim()),
    ),
    n = [];
  (t.forEach((e, t) => {
    if (!e.length) return;
    if (t === 0 && !e[0].startsWith(`- `)) {
      let t = document.createElement(`div`);
      ((t.className = `update-notes__summary`),
        e.forEach((e, n) => {
          (n && t.append(document.createElement(`br`)), t.append(...ca(e)));
        }),
        n.push(t));
      return;
    }
    let r = null;
    for (let t of e)
      if (t.startsWith(`- `)) {
        r ||
          ((r = document.createElement(`ul`)),
          (r.className = `update-notes__list`),
          n.push(r));
        let e = document.createElement(`li`);
        (e.append(...ca(t.slice(2))), r.append(e));
      } else {
        r = null;
        let e = document.createElement(`p`);
        ((e.className = `update-notes__para`), e.append(...ca(t)), n.push(e));
      }
  }),
    ra.replaceChildren(...n));
}
var ua = null;
function da() {
  if (!oa()) return;
  ((ta.hidden = !0), $.classList.remove(`is-update`));
  let e = ua;
  if (((ua = null), e && Tt())) return e();
  ($.classList.add(`is-returning`),
    $.addEventListener(
      `animationend`,
      () => $.classList.remove(`is-returning`),
      { once: !0 },
    ),
    z === `todo` && L.focus({ preventScroll: !0 }));
}
ta.addEventListener(`keydown`, (e) => {
  e.key === `Escape` && oa() && (e.preventDefault(), e.stopPropagation(), da());
});
async function fa() {
  let e = await E.takeUpdateStatus().catch(() => null);
  e && $i(e);
}
(o(`update-status`, () => void fa()),
  o(`auto-update-changed`, () => {
    qi && ((qi = !1), Yi());
  }),
  o(`window-away`, () => q(null)),
  o(`focus-new-task`, () => {
    (A(), Ut(), Wr());
  }));
async function pa(e, t, n) {
  let r = R.find((t) => t.id === e),
    i = r?.quadrant,
    a = r?.order;
  (Y(await E.setQuadrant(e, t), n, n ? M(`--dur-fast`) : void 0),
    i !== void 0 &&
      i !== t &&
      Z(`已移到 ${jn[t]}`, () => E.setQuadrant(e, i, a)));
}
we({
  listEl: I,
  isActive: () => z === `quadrant`,
  listActive: () => z === `todo` && on && !V,
  listFlat: () => U,
  canReorder: () => on,
  select: (e) => q(e),
  moveTo: (e, t) => pa(e, t, e),
  reorder: async (e, t, n) => {
    if (U) {
      let r = wn()
          .map((e) => e.id)
          .filter((t) => t !== e),
        i = r.indexOf(t) + +!!n;
      (r.splice(i, 0, e),
        (Xt = await E.reorderFlat(Cn(r), e, Cn(r).indexOf(e))),
        Y(R, e, M(`--dur-fast`)));
    } else Y(await E.reorder(e, t, n), e, M(`--dur-fast`));
  },
  onError: Q,
  onLift: () => {
    (kr(), pn());
  },
  onSettled: () => qr(M(`--dur`) + 50, !0),
});
var ma = jn;
document.addEventListener(`contextmenu`, (e) => {
  let t = e.target;
  if (
    (e.preventDefault(),
    t instanceof HTMLInputElement || ve() || t.closest(`.ctx-menu, ${tn}`))
  )
    return;
  let n = t.closest(`[data-id]`),
    r = n && R.find((e) => e.id === n.dataset.id);
  if (r)
    (q(r.id),
      le(
        {
          names: ma,
          toggle: (e) => void Ir(e),
          moveTo: (e, t) => void pa(e, t).catch((e) => Q(String(e))),
          rename: (e) => Hr(e),
          remove: (e) => void Pr(e),
          setTime: (e) => Cr(e),
          clearTime: (e) => void Vr(E.setDue(e, null)),
          star: (e, t) => wr(e, t),
          repeat: (e) => Rr(e),
          note: (e) => void rn(e),
          sortByDate: (e) => {
            let t = R.find((t) => t.id === e);
            fi(z === `quadrant` && t ? t.quadrant : U ? null : H);
          },
        },
        r.id,
        r.quadrant,
        e.clientX,
        e.clientY,
        {
          done: r.status === `done`,
          hasDue: !!r.due_at,
          starred: r.starred_on === p(),
          repeat:
            r.status === `done` && !cn(r) ? `hidden` : on ? `show` : `disabled`,
          note: on ? (r.note ? `edit` : `add`) : `disabled`,
          hideMove: U,
        },
        n.getBoundingClientRect(),
      ));
  else {
    A();
    let n = z === `quadrant` ? t.closest(`.quad__head`) : null,
      r = z === `todo` && !!t.closest(`.view-wrap`) && !t.closest(`.empty`);
    if (!on || V || !(n || r)) return;
    let i = n ? Number(n.closest(`.quad`).dataset.q) : U ? null : H,
      a = [
        {
          icon: O.sort,
          label: `按日期整理`,
          action: `by-date`,
          run: () => void fi(i),
        },
      ];
    (n &&
      i !== null &&
      a.push({
        icon: O.pencil,
        label: `重命名`,
        action: `rename-quad`,
        run: () => pi(i),
      }),
      se(a, e.clientX, e.clientY, n?.getBoundingClientRect()));
  }
});
async function ha() {
  ((document.documentElement.dataset.mode = await E.windowMode()),
    o(`backdrop-changed`, (e) => {
      ((document.documentElement.dataset.mode = e.payload.mode),
        Ct(e.payload.glass_off));
    }),
    c(await E.clockOffsetMs().catch(() => 0)));
  let e = await E.startupNotice();
  (e && Q(e),
    (R = await E.list()),
    (on = await E.dataUpgraded().catch(() => !0)));
  let t = await E.settings();
  ((z = t.view),
    (U = t.simple_mode === !0),
    Pn(t.quadrant_names ?? []),
    mi(t.grain),
    U && (Xt = await E.flatOrder().catch(() => [])),
    Qr(t.pinned),
    At(t.opacity),
    K(),
    await ar(),
    requestAnimationFrame(() =>
      requestAnimationFrame(() => Kt.classList.add(`is-ready`)),
    ),
    z === `todo` && L.focus(),
    (await E.takeBriefing().catch(() => !1)) && Ii(),
    t.auto_update === null && ((qi = !0), Xi()),
    fa(),
    yi(),
    setInterval(() => {
      (Ln(), z === `todo` && !V && K());
    }, 6e4));
}
ha().catch((e) => Q(String(e)));
