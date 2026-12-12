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
      version: n,
      setOpacity: (e, t) => void E.setOpacity(e, t).catch((e) => Q(String(e))),
      setAutostart: (e) => E.setAutostart(e),
      onClose: () => {
        z === `todo` && L.focus();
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
