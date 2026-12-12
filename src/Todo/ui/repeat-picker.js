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
