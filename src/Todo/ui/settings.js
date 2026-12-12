var ut = `Alt+Shift+T`,
  dt = document.querySelector(`.window`),
  ft = document.querySelector(`#settings-page`),
  pt = document.querySelector(`#settings-body`),
  mt = document.querySelector(`#settings-back`);
mt.innerHTML = `${O.back}<span>设置</span>`;
var ht = Te(pt, document.querySelector(`#settings-vscroll`)),
  gt = null,
  _t = !1,
  vt = null,
  yt = 0,
  bt = null,
  xt = {
    transparency_off: `系统关闭了透明效果，当前使用纯色背景`,
    energy_saver: `节能模式下没有毛玻璃，当前使用纯色背景`,
    remote: `远程桌面下没有毛玻璃，当前使用纯色背景`,
    high_contrast: `高对比度主题下没有毛玻璃，当前使用纯色背景`,
  },
  St = {
    in_temp: `现在是从临时文件夹运行的，开机自启会失效。请先把 exe 解压到固定位置`,
    disabled: `开机自启在任务管理器里被禁用了。打开上面的开关可以重新启用`,
    removed: `开机自启被其他软件移除了，可能是安全软件。请重新打开开关，并在安全软件里允许 Todo 开机启动`,
    missed_boot: `上次开机没有自动启动，可能被安全软件拦截了。请在安全软件里允许 Todo 开机启动`,
  };
function Ct(e) {
  bt && ((bt.textContent = e ? xt[e] : ``), (bt.hidden = !e));
}
var wt = null;
function Tt() {
  return gt !== null;
}
function Ot() {
  gt && ((_t = !0), (ft.hidden = !0), dt.classList.remove(`is-settings`));
}
function kt() {
  gt &&
    _t &&
    ((_t = !1),
    dt.classList.add(`is-settings`),
    (ft.hidden = !1),
    jt(ft, `is-entering`),
    ft.focus({ preventScroll: !0 }));
}
function At(e) {
  document.documentElement.style.setProperty(`--bg-opacity`, String(e / 100));
}
function jt(e, t) {
  (e.classList.remove(t),
    e.offsetWidth,
    e.classList.add(t),
    e.addEventListener(`animationend`, () => e.classList.remove(t), {
      once: !0,
    }));
}
function F(e, t, n) {
  let r = document.createElement(e);
  return ((r.className = t), n !== void 0 && (r.textContent = n), r);
}
function Mt(e, t) {
  let n = F(`div`, `group`);
  return (n.append(...t), [F(`div`, `group-title`, e), n]);
}
function Nt(e, t, n, r = `div`) {
  let i = F(r, `settings-row`);
  i instanceof HTMLButtonElement && (i.type = `button`);
  let a = F(`div`, `settings-row__text`);
  return (
    a.append(F(`div`, `settings-row__title`, e)),
    n !== void 0 && a.append(F(`div`, `settings-row__hint`, n)),
    i.append(a),
    t && i.append(t),
    i
  );
}
function Pt(e, t, n) {
  let r = F(`button`, `switch`);
  ((r.type = `button`),
    r.setAttribute(`role`, `switch`),
    r.setAttribute(`aria-label`, t),
    r.append(F(`span`, `switch__knob`)));
  let i = (e) => r.setAttribute(`aria-checked`, String(e));
  return (
    i(e),
    r.addEventListener(`click`, () =>
      n(r.getAttribute(`aria-checked`) !== `true`),
    ),
    { el: r, set: i }
  );
}
function Ft(e) {
  let t = {
    ArrowUp: `Up`,
    ArrowDown: `Down`,
    ArrowLeft: `Left`,
    ArrowRight: `Right`,
    Backquote: "`",
    Minus: `-`,
    Equal: `=`,
    BracketLeft: `[`,
    BracketRight: `]`,
    Semicolon: `;`,
    Quote: `'`,
    Comma: `,`,
    Period: `.`,
    Slash: `/`,
    Backslash: `\\`,
  };
  return t[e]
    ? t[e]
    : /^Key[A-Z]$/.test(e)
      ? e.slice(3)
      : /^Digit[0-9]$/.test(e)
        ? e.slice(5)
        : e;
}
var It = new Set([`Control`, `Alt`, `Shift`, `Meta`, `OS`, `AltGraph`]),
  Lt = 1500,
  Rt = (e) => e.map((e) => F(`kbd`, `keycap`, e));
function zt(e) {
  let t = e.hotkey,
    n = !1,
    r = 0,
    i = !1,
    a = F(`button`, `hotkey-field`);
  ((a.type = `button`),
    a.setAttribute(`aria-label`, `呼出快捷键，点击后按下新的组合键`));
  let o = Nt(`呼出快捷键`, a),
    s = F(`div`, `settings-row__hint is-below`);
  (o.classList.add(`is-stacked`), o.append(s));
  let c = F(`button`, `settings-row settings-row--action`, `恢复默认`);
  c.type = `button`;
  let l = (e = ``) => {
    (a.replaceChildren(...Rt(t.split(`+`))),
      a.classList.remove(`is-recording`),
      (s.textContent = e),
      s.classList.remove(`is-tip`),
      s.classList.toggle(`is-error`, e !== ``),
      (c.hidden = t === ut));
  };
  l(e.hotkeyOk ? `` : `被其他软件占用了，换一个吧`);
  let u = (r) => {
      ((n = !0),
        a.replaceChildren(...Rt(r.split(`+`))),
        e
          .setHotkey(r)
          .then((e) => {
            ((t = e), l());
          })
          .catch((e) => l(`未保存：${e}`))
          .finally(() => {
            n = !1;
          }));
    },
    d = () => {
      (clearTimeout(r), (r = 0));
    },
    f = () => {
      ((s.textContent = `没录到组合键。按住 Ctrl 或 Alt 再按一个键；如果按了没反应，可能被其他软件占用了`),
        s.classList.add(`is-tip`));
    },
    p = (e) => {
      e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        e.metaKey ||
        (d(), (a.textContent = `请按下新的快捷键…`), i && f(), (i = !1));
    },
    m = () => {
      wt &&
        ((wt = null),
        d(),
        document.removeEventListener(`keyup`, p, !0),
        document.removeEventListener(`pointerdown`, g, !0),
        window.removeEventListener(`blur`, h),
        a.blur(),
        e.resumeHotkey());
    },
    h = () => {
      wt && (m(), l());
    },
    g = (e) => {
      e.target !== a && h();
    };
  return (
    a.addEventListener(`click`, () => {
      wt ||
        n ||
        (e.pauseHotkey(),
        a.classList.add(`is-recording`),
        (i = !1),
        (a.textContent = `请按下新的快捷键…`),
        (s.textContent = ``),
        s.classList.remove(`is-error`, `is-tip`),
        (wt = (e) => {
          if (
            e.key === `Escape` &&
            !e.ctrlKey &&
            !e.altKey &&
            !e.shiftKey &&
            !e.metaKey
          )
            return h();
          let t = [
            e.ctrlKey && `Ctrl`,
            e.altKey && `Alt`,
            e.shiftKey && `Shift`,
            e.metaKey && `Win`,
          ].filter(Boolean);
          if (It.has(e.key)) {
            (t.length
              ? a.replaceChildren(...Rt(t), `…`)
              : (a.textContent = `请按下新的快捷键…`),
              (i = t.length > 0),
              t.length && !r && (r = window.setTimeout(f, Lt)));
            return;
          }
          let n = [...t, Ft(e.code)].join(`+`);
          (m(), u(n));
        }),
        document.addEventListener(`keyup`, p, !0),
        document.addEventListener(`pointerdown`, g, !0),
        window.addEventListener(`blur`, h));
    }),
    c.addEventListener(`click`, () => {
      !n && t !== `Alt+Shift+T` && u(ut);
    }),
    {
      rows: [o, c],
      stop: () => {
        (h(), (s.textContent = ``));
      },
    }
  );
}
function Bt(e) {
  let t = F(`div`, `toast toast--plain is-in`, e);
  (ft.append(t), window.setTimeout(() => t.remove(), 3e3));
}
function Vt(e) {
  let t = F(`div`, `settings__error`),
    n = (e) => {
      t.textContent = String(e);
    },
    r = Pt(e.simpleMode, `简洁模式`, (i) => {
      (r.set(i),
        (t.textContent = ``),
        e.setSimpleMode(i).catch((e) => {
          (r.set(!i), n(e));
        }));
    }),
    i = Nt(`简洁模式`, r.el);
  i.dataset.row = `simple`;
  let a = e.grain,
    o = F(`div`, `settings-seg`);
  (o.setAttribute(`role`, `radiogroup`),
    o.setAttribute(`aria-label`, `颗粒感`));
  let s = [
      [`off`, `关闭`],
      [`fine`, `细腻`],
      [`standard`, `标准`],
      [`coarse`, `粗糙`],
    ].map(([r, i]) => {
      let s = F(`button`, `settings-seg__item`, i);
      return (
        (s.type = `button`),
        (s.dataset.grain = r),
        s.setAttribute(`role`, `radio`),
        s.addEventListener(`click`, () => {
          if (a === r) return;
          o.classList.add(`is-ready`);
          let i = a;
          ((a = r),
            l(),
            (t.textContent = ``),
            e.setGrain(r).catch((t) => {
              ((a = i), l(), e.setGrain(i).catch(() => {}), n(t));
            }));
        }),
        o.append(s),
        s
      );
    }),
    c = F(`span`, `segmented__thumb settings-seg__thumb`);
  (c.setAttribute(`aria-hidden`, `true`), o.prepend(c));
  let l = () => {
    s.forEach((e, t) => {
      let n = e.dataset.grain === a;
      (e.setAttribute(`aria-checked`, String(n)),
        e.classList.toggle(`is-active`, n),
        n && o.style.setProperty(`--i`, String(t)));
    });
  };
  l();
  let u = Nt(`颗粒感`, o);
  u.dataset.row = `grain`;
  let d = F(`span`, `settings-row__value`),
    f = F(`input`, `slider`);
  ((f.type = `range`),
    (f.min = `0`),
    (f.max = `100`),
    (f.step = `1`),
    (f.value = String(e.opacity)),
    f.setAttribute(`aria-label`, `背景不透明度`));
  let p = () => {
    let e = Number(f.value);
    ((d.textContent = `${e}%`),
      f.style.setProperty(`--p`, `${e}%`));
  };
  p();
  let m = 0;
  (f.addEventListener(`input`, () => {
    (p(),
      At(Number(f.value)),
      !m &&
        (m = requestAnimationFrame(() => {
          ((m = 0), e.setOpacity(Number(f.value), !1));
        })));
  }),
    f.addEventListener(`change`, () => {
      (cancelAnimationFrame(m), (m = 0), e.setOpacity(Number(f.value), !0));
    }));
  let h = Nt(`背景不透明度`, d);
  (h.classList.add(`is-stacked`),
    (bt = F(`div`, `settings-row__hint is-below`)),
    h.append(f, bt),
    Ct(e.glassOff));
  let g = zt(e),
    _ = e.collapseMode,
    v = [],
    y = () => {
      for (let e of v) {
        let t = e.value === _;
        (e.el.setAttribute(`aria-checked`, String(t)), (e.check.hidden = !t));
        let n = e.el.querySelector(`.settings-row__hint`);
        n && (n.hidden = !t);
      }
    },
    b = (r, i, a) => {
      let o = F(`span`, `settings-row__check`);
      o.innerHTML = O.check;
      let s = Nt(i, o, a, `button`);
      return (
        s.classList.add(`settings-row--choice`),
        s.setAttribute(`role`, `radio`),
        s.addEventListener(`click`, () => {
          if (_ === r) return;
          let i = _;
          ((_ = r),
            y(),
            (t.textContent = ``),
            e
              .setCollapseMode(r)
              .then(() => {
                (r === `click_away` && Bt(`现在点窗口外面试试`),
                  r === `edge` && Bt(`把窗口拖到屏幕左、右或上边缘试试`));
              })
              .catch((e) => {
                ((_ = i), y(), n(e));
              }));
        }),
        v.push({ value: r, el: s, check: o }),
        s
      );
    },
    x = F(`div`, `settings-row__hint is-below`),
    S = (e) => {
      ((x.textContent = e ? St[e] : ``), (x.hidden = !e));
    };
  S(e.autostartProblem);
  let C = Pt(e.autostart, `开机自启`, (r) => {
      (C.set(r),
        (t.textContent = ``),
        e
          .setAutostart(r)
          .then((e) => C.set(e))
          .catch((e) => {
            (C.set(!r), n(e));
          })
          .finally(() => void e.checkAutostart().then(S, () => {})));
    });
  let D = Nt(`Todo`, null, `v${e.version} · 字体 MiSans`);
  let ee = Nt(`开机自启`, C.el);
  return (
    ee.classList.add(`is-stacked`),
    ee.append(x),
    pt.replaceChildren(
      t,
      ...Mt(`外观`, [i, h, u]),
      ...Mt(`呼出`, g.rows),
      ...Mt(`收起方式`, [
        b(`desktop`, `桌面常驻`, `平时在其他窗口下面，用快捷键呼出`),
        b(`edge`, `贴边隐藏`, `拖到屏幕边缘，不用时缩进去`),
        b(`click_away`, `点击外部隐藏`, `用快捷键呼出，点外面就隐藏`),
      ]),
      ...Mt(`通用`, [ee]),
      ...Mt(`关于`, [D]),
    ),
    y(),
    ht(),
    () => {
      (cancelAnimationFrame(m), g.stop(), clearTimeout(yt), (vt = null));
    }
  );
}
function Ht(e) {
  if (gt) return;
  let t = Vt(e);
  (dt.classList.add(`is-settings`),
    (ft.hidden = !1),
    (pt.scrollTop = 0),
    jt(ft, `is-entering`),
    ft.focus({ preventScroll: !0 }));
  let n = (e) => {
      _t ||
        (wt
          ? (e.preventDefault(), e.stopImmediatePropagation(), wt(e))
          : e.isComposing ||
            (e.key === `Escape` && (e.preventDefault(), Ut()),
            e.stopImmediatePropagation()));
    },
    r = () => Ut();
  (document.addEventListener(`keydown`, n, !0),
    mt.addEventListener(`click`, r),
    (gt = () => {
      (t(),
        document.removeEventListener(`keydown`, n, !0),
        mt.removeEventListener(`click`, r),
        e.onClose());
    }));
}
function Ut() {
  let e = gt;
  e &&
    ((gt = null),
    (_t = !1),
    (ft.hidden = !0),
    dt.classList.remove(`is-settings`),
    jt(dt, `is-returning`),
    e());
}
var I = document.querySelector(`#list`),
  L = document.querySelector(`#new-task`),
  Wt = document.querySelector(`#new-task-wrap`),
  Gt = document.querySelector(`#info`),
  Kt = document.querySelector(`#segmented`),
  qt = document.querySelector(`#notice`);
(Te(I, document.querySelector(`#vscroll`)),
  (document.documentElement.dataset.input = `pointer`),
  document.addEventListener(
    `pointerdown`,
    () => (document.documentElement.dataset.input = `pointer`),
    !0,
  ),
  document.addEventListener(
    `keydown`,
    () => (document.documentElement.dataset.input = `keyboard`),
    !0,
  ));
var Jt = !1;
document.addEventListener(
  `pointerdown`,
  () =>
    (Jt = !!document.querySelector(`.ctx-menu, .time-panel, .repeat-panel`)),
  !0,
);
