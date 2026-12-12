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
    todoAddContextChild(c,t),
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
