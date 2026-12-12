function da() {}
function oa(){return false;}
o(`focus-new-task`,()=>{A();Ut();Wr();});
async function pa(e, t, n) {
  let r = R.find((t) => t.id === e),
    i = r?.quadrant,
    a = r?.order;
  (Y(await E.setQuadrant(e, t), n, n ? M(`--dur-fast`) : void 0),
    i !== void 0 &&
      i !== t &&
      Z(`已移到 ${jn[t]}`, () => E.setQuadrant(e, i, a)));
}
we({
  listEl: I,
  isActive: () => z === `quadrant`,
  listActive: () => z === `todo` && on && !V,
  listFlat: () => U,
  canReorder: () => on,
  select: (e) => q(e),
  moveTo: (e, t) => pa(e, t, e),
  reorder: async (e, t, n) => {
    if (U) {
      let r = wn()
          .map((e) => e.id)
          .filter((t) => t !== e),
        i = r.indexOf(t) + +!!n;
      (r.splice(i, 0, e),
        (Xt = await E.reorderFlat(Cn(r), e, Cn(r).indexOf(e))),
        Y(R, e, M(`--dur-fast`)));
    } else Y(await E.reorder(e, t, n), e, M(`--dur-fast`));
  },
  onError: Q,
  onLift: () => {
    (kr(), pn());
  },
  onSettled: () => qr(M(`--dur`) + 50, !0),
});
var ma = jn;
document.addEventListener(`contextmenu`, (e) => {
  let t = e.target;
  if (
    (e.preventDefault(),
    t instanceof HTMLInputElement || ve() || t.closest(`.ctx-menu, ${tn}`))
  )
    return;
  let n = t.closest(`[data-id]`),
    r = n && R.find((e) => e.id === n.dataset.id);
  if (r)
    (q(r.id),
      le(
        {
          names: ma,
          toggle: (e) => void Ir(e),
          moveTo: (e, t) => void pa(e, t).catch((e) => Q(String(e))),
          rename: (e) => Hr(e),
          remove: (e) => void Pr(e),
          setTime: (e) => Cr(e),
          clearTime: (e) => void Vr(E.setDue(e, null)),
          star: (e, t) => wr(e, t),
          repeat: (e) => Rr(e),
          note: (e) => void rn(e),
          sortByDate: (e) => {
            let t = R.find((t) => t.id === e);
            fi(z === `quadrant` && t ? t.quadrant : U ? null : H);
          },
        },
        r.id,
        r.quadrant,
        e.clientX,
        e.clientY,
        {
          done: r.status === `done`,
          hasDue: !!r.due_at,
          starred: r.starred_on === p(),
          repeat:
            r.status === `done` && !cn(r) ? `hidden` : on ? `show` : `disabled`,
          note: on ? (r.note ? `edit` : `add`) : `disabled`,
          hideMove: U,
        },
        n.getBoundingClientRect(),
      ));
  else {
    A();
    let n = z === `quadrant` ? t.closest(`.quad__head`) : null,
      r = z === `todo` && !!t.closest(`.view-wrap`) && !t.closest(`.empty`);
    if (!on || V || !(n || r)) return;
    let i = n ? Number(n.closest(`.quad`).dataset.q) : U ? null : H,
      a = [
        {
          icon: O.sort,
          label: `按日期整理`,
          action: `by-date`,
          run: () => void fi(i),
        },
      ];
    (n &&
      i !== null &&
      a.push({
        icon: O.pencil,
        label: `重命名`,
        action: `rename-quad`,
        run: () => pi(i),
      }),
      se(a, e.clientX, e.clientY, n?.getBoundingClientRect()));
  }
});
async function ha() {
  ((document.documentElement.dataset.mode = await E.windowMode()),
    o(`backdrop-changed`, (e) => {
      ((document.documentElement.dataset.mode = e.payload.mode),
        Ct(e.payload.glass_off));
    }),
    c(await E.clockOffsetMs().catch(() => 0)));
  let e = await E.startupNotice();
  (e && Q(e),
    (R = await E.list()),
    (on = await E.dataUpgraded().catch(() => !0)));
  let t = await E.settings();
  ((z = t.view),
    (U = t.simple_mode === !0),
    Pn(t.quadrant_names ?? []),
    mi(t.grain),
    U && (Xt = await E.flatOrder().catch(() => [])),
    Qr(t.pinned),
    At(t.opacity),
    await todoLoadBrowsing(),
    K(),
    await ar(),
    requestAnimationFrame(() =>
      requestAnimationFrame(() => Kt.classList.add(`is-ready`)),
    ),
    z === `todo` && !V && !todoSubEditor && L.focus(),
    (await E.takeBriefing().catch(() => !1)) && Ii(),
yi(),
    todoStartBackgroundWork());
}
