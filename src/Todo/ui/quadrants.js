var kn = {
    1: `立即做`,
    2: `计划做`,
    3: `快速处理`,
    4: `以后再说`,
    0: `未分类`,
  },
  An = { 1: `立即做`, 2: `计划做`, 3: `快速处理`, 4: `以后再说` },
  jn = { ...kn },
  Mn = (e) => (e === 0 ? 4 : e - 1),
  Nn = [``, ``, ``, ``, ``];
function Pn(e) {
  Nn = [0, 1, 2, 3, 4].map((t) => e[t]?.trim() ?? ``);
  for (let e of [1, 2, 3, 4, 0]) {
    let t = Nn[Mn(e)] || kn[e];
    ((jn[e] = t),
      e !== 0 &&
        ((An[e] = t),
        document
          .querySelector(`.quad-dot[data-q="${e}"]`)
          ?.setAttribute(`data-tip`, t)));
  }
}
function Fn() {
  let e = Zt(),
    t = document.createElement(`div`);
  t.className = `quadrants`;
  let n = (t, n) => {
    let r = document.createElement(`section`);
    ((r.className = t === 0 ? `quad quad--none` : `quad`),
      (r.dataset.q = String(t)));
    let i = document.createElement(`div`);
    i.className = `quad__head`;
    let a = document.createElement(`span`);
    a.className = `quad__title`;
    let o = document.createElement(`i`);
    o.className = `quad__dot`;
    let s = document.createElement(`span`);
    ((s.textContent = n), (s.className = `quad__name`), a.append(o, s));
    let c = document.createElement(`span`);
    c.className = `quad__count`;
    let l = e.filter((e) => e.quadrant === t),
      u = document.createElement(`span`);
    ((u.className = `quad__num`), (u.textContent = String(l.length)));
    let d = document.createElement(`button`);
    ((d.type = `button`),
      (d.className = `quad__add`),
      (d.tabIndex = -1),
      d.setAttribute(`aria-label`, `在${n}里新建任务`),
      (d.textContent = `＋`),
      c.append(u, d),
      i.append(a, c));
    let f = document.createElement(`div`);
    f.className = `quad__list`;
    for (let e of l) {
      let t = document.createElement(`div`);
      ((t.className = `quad__item`), (t.dataset.id = e.id));
      let n = document.createElement(`button`);
      ((n.className = `task__check`),
        n.setAttribute(`aria-label`, `完成`),
        (n.tabIndex = -1));
      let r = document.createElement(`span`);
      ((r.className = `quad__text`),
        (r.textContent = e.title),
        t.append(n, r),
        e.note && t.append(nn()),
        e.repeat && t.append(ln(e)),
        f.append(t));
    }
    if (l.length === 0) {
      let e = document.createElement(`div`);
      ((e.className = `quad__empty`), (e.textContent = `暂无`), f.append(e));
    }
    return (r.append(i, f), r);
  };
  for (let e of [1, 2, 3, 4]) t.append(n(e, An[e]));
  let r = n(0, jn[0]);
  (e.some((e) => e.quadrant === 0) || r.classList.add(`quad--hidden`),
    t.append(r),
    I.replaceChildren(t),
    In());
}
function In() {
  I.querySelectorAll(`.quad`).forEach((e) => {
    let t = e.querySelector(`.quad__list`);
    if (t.clientHeight === 0 || t.scrollHeight <= t.clientHeight) return;
    let n = Array.from(t.querySelectorAll(`.quad__item`));
    if (n.length === 0) return t.replaceChildren();
    let r = document.createElement(`button`);
    ((r.type = `button`),
      (r.className = `quad__more`),
      (r.tabIndex = -1),
      (r.dataset.q = e.dataset.q),
      t.append(r));
    let i = 0;
    for (
      r.textContent = `还有 0 项`;
      n.length > 1 && t.scrollHeight > t.clientHeight;
    )
      (n.pop().remove(), i++, (r.textContent = `还有 ${i} 项`));

  });
}
