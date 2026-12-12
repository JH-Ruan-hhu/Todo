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
  o(`tasks-changed`, todoTasksChanged),
  o(`select-task`, async (e) => {
    ((z !== `todo` || H !== null) && (await Xn(`todo`)),
      e.payload && q(e.payload));
  }));
