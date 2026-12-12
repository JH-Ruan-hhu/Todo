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
