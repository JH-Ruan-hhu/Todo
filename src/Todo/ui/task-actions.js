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
