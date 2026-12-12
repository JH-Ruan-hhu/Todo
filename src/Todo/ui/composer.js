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
