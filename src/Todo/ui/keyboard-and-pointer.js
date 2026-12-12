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
    e && Vr(E.setDue(e, null), e);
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

function oi() {
  ((ai = performance.now()),
    !ii && ((ii = !0), E.setClickAwayHold(!0).catch(() => {})));
}
