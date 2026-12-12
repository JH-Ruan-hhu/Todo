var R = [],
  z = `todo`,
  B = null,
  Yt = 0,
  V = !1,
  H = null,
  U = !1,
  Xt = [];
function Zt() {
  return [...todoActive.values()].sort(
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
  let t = todoFind(e),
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
            (r = !!n.trim() && !todoFind(e)?.note));
        } catch (e) {
          Q(String(e));
        }
      ((V = !1), todoRefreshRow(e), r && Z(`备注已删除`, () => E.setNote(e, n)));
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
    n = todoFind(t)?.note;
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
  if (U) return Sn([...todoActive.values()]);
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
  n.dataset.due = e.due_at;
  todoWatchDue(e.due_at);
  return n;
}
function todoOpenRow(task) {
  const { row } = $t(task, "完成", U && G(task));
  const suggestion = hi.get(task.id);
  if (task.due_at) row.append(Tn(task));
  else if (suggestion) row.append(Si(suggestion));
  return row;
}

// Content-only edits preserve sibling nodes, selection, and scroll position.
// Changes to membership or grouping still go through the view renderer.
function todoRefreshRow(id) {
  const task = todoFind(id), old = todoTaskRow(id);
  if (todoTrash || z !== "todo" || !old || task?.status !== "todo" ||
      todoSubEditor || todoSubDrag || todoViewKey !== todoKey()) {
    K();
    return;
  }
  const row = todoOpenRow(task);
  row.classList.toggle("is-selected", id === B);
  todoEnhanceTask(row, task);
  old.replaceWith(row);
  Hn(row);
  xi();
}
function En(e) {
  if (e.length === 0) return xn(`没有待办`);
  let t = yn();
  I.append(t);
  for (const task of e) t.append(todoOpenRow(task));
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
  for (const task of e) (G(task) ? r : i).append(todoOpenRow(task));
}
function todoDoneRow(t) {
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
      r.append(i); return e;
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
    for (let t of e) n.append(todoDoneRow(t));
  });
}
