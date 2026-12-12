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
