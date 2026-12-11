/* Maqaami Library · design studio · generated house model
   Turns a direction (its wall, roof, base, openings, outdoor room and inside parts) plus the brief's area, sun side
   and slope into a 3D concept model made of solids on named layers, like a massing file from a CAD program.
     StudioModel.build(spec)                       -> model {layers, order, info, qty, bbox}
     StudioModel.view(THREE, Orbit, el, model)      -> viewer {setStyle, setExplode, setCut, setLayer, preset, snapshot, dispose}
     StudioModel.obj(model, visible, name)  .mtl(model, visible)  .dxf(model, visible)
   Units are metres. Sizes are rules of thumb read from the practices, for discussion only: this is not a
   construction or structural model. */
(function (root) {
  "use strict";

  /* ---------- materials and layers ---------- */
  const MAT = {
    stone:    {c: "#b9b1a4", aci: 8,   n: "Stone"},
    stoneDk:  {c: "#8f877b", aci: 250, n: "Stone"},
    timber:   {c: "#9c6b43", aci: 30,  n: "Timber"},
    earth:    {c: "#cdab7f", aci: 42,  n: "Earth"},
    concrete: {c: "#c6c6c3", aci: 9,   n: "Concrete"},
    steel:    {c: "#6f7a84", aci: 5,   n: "Steel"},
    sheet:    {c: "#a3acb1", aci: 151, n: "Metal sheet"},
    glass:    {c: "#a9d0e2", aci: 4,   n: "Glass", op: .38},
    site:     {c: "#ece9e2", aci: 254, n: "Site"},
    ghost:    {c: "#2C6F10", aci: 3,   n: "Future", op: .12},
  };
  function Model() { this.layers = {}; this.order = []; this.info = {}; this.qty = {}; }
  Model.prototype.layer = function (name, mat, lv, hidden) {
    if (!this.layers[name]) { this.layers[name] = {name, mat, lv, hidden: !!hidden, faces: [], vol: 0}; this.order.push(name); }
    return this.layers[name];
  };

  /* ---------- solids ---------- */
  const HEX = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  function hexa(L, p, vol) { HEX.forEach(f => L.faces.push(f.map(i => p[i]))); if (vol) L.vol += vol; }
  function box(L, a, b, c, d, e, f) {
    const x0 = Math.min(a, d), x1 = Math.max(a, d), y0 = Math.min(b, e), y1 = Math.max(b, e), z0 = Math.min(c, f), z1 = Math.max(c, f);
    if (x1 - x0 < 2e-3 || y1 - y0 < 2e-3 || z1 - z0 < 2e-3) return;
    hexa(L, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], (x1 - x0) * (y1 - y0) * (z1 - z0));
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  /* a member of section w (sideways) x h (in the vertical plane through it) from p to q */
  function beam(L, p, q, w, h) {
    h = h || w;
    const d = sub(q, p), len = Math.hypot(d[0], d[1], d[2]); if (len < 1e-3) return;
    const up = Math.abs(d[1]) / len > .9 ? [1, 0, 0] : [0, 1, 0];
    const u = mul(norm(cross(d, up)), w / 2), v = mul(norm(cross(u, d)), h / 2);
    const ring = c => [add(sub(c, u), mul(v, -1)), add(add(c, u), mul(v, -1)), add(add(c, u), v), add(sub(c, u), v)];
    hexa(L, [...ring(p), ...ring(q)], len * w * h);
  }
  /* a vertical prism over a convex plan polygon [[x,z],...] */
  function prismY(L, pts, y0, y1) {
    const b = pts.map(p => [p[0], y0, p[1]]), t = pts.map(p => [p[0], y1, p[1]]);
    L.faces.push(b.slice().reverse(), t);
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; L.faces.push([b[i], b[j], t[j], t[i]]); }
    let a = 0; for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
    L.vol += Math.abs(a / 2) * (y1 - y0);
  }
  /* any flat polygon pushed along vector d */
  function prism(L, pts, d) {
    const t = pts.map(p => add(p, d));
    L.faces.push(pts.slice().reverse(), t);
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; L.faces.push([pts[i], pts[j], t[j], t[i]]); }
  }
  /* rectangle slab with an optional square hole */
  function slabHole(L, x0, z0, x1, z1, y0, y1, h) {
    if (!h) return box(L, x0, y0, z0, x1, y1, z1);
    box(L, x0, y0, z0, x1, y1, h.z0); box(L, x0, y0, h.z1, x1, y1, z1);
    box(L, x0, y0, h.z0, h.x0, y1, h.z1); box(L, h.x1, y0, h.z0, x1, y1, h.z1);
  }

  /* ---------- what each practice contributes (rules of thumb) ---------- */
  const WALL = {
    "cator-cribbage-wall": {t: .6, mat: "stone", band: "timber", every: .75, corner: .2},
    "bhatar-wall":         {t: .55, mat: "stone", band: "timber", every: 1.0, corner: .12},
    "rubble-mud-wall":     {t: .46, mat: "stone"},
    "dressed-stone-wall":  {t: .45, mat: "stone"},
    "retaining-wall":      {t: .6, mat: "stone"},
    "banded-stone-wall":   {t: .45, mat: "stone", band: "rc"},
    "dhajji-wall":         {t: .15, mat: "stone", frame: "dhajji"},
    "confined-masonry-wall": {t: .23, mat: "concrete", band: "rc", confined: true, rcLintel: true},
    "block-masonry-wall":  {t: .2, mat: "concrete", rcLintel: true},
    "earth-block-wall":    {t: .4, mat: "earth"},
    "plank-wall":          {t: .14, mat: "timber", posts: true},
  };
  const FOUND = {
    "raised-plinth":           {ph: .6, ext: .25},
    "dry-stone-footing":       {ph: .3, ext: .15, footing: .6},
    "mother-stone":            {ph: .35, ext: .15, corner: true},
    "banded-strip-foundation": {ph: .45, ext: .1, footing: .6, band: true},
    "retaining-basement":      {ph: .45, ext: .15, sunk: true},
  };
  const WIN = {
    "small-lintel-window": {w: .6, s: 1.25, h: 2.0},
    "panjira-window":      {w: .9, s: .8, h: 2.0, lattice: true},
    "bay-window":          {w: 1.3, s: .65, h: 2.0, bay: true},
    "glazed-window":       {w: 1.6, s: .6, h: 2.1},
    "banded-window":       {w: 1.0, s: .9, h: 2.1, rcFrame: true},
  };
  const DOOR = {
    "carved-door":    {w: 1.0, h: 2.0, frame: "timber"},
    "baloski-hing":   {w: .9, h: 1.75, frame: "timber"},
    "mosaic-door":    {w: 1.1, h: 2.1, glass: true},
    "sunken-entrance": {w: 1.0, h: 2.0, raised: .45},
    "banded-door":    {w: 1.0, h: 2.1, frame: "rc"},
  };
  const LANTERN_CEIL = /gandeleksi|pangtani|gasiraski|uzwariski/;

  /* ---------- the house ---------- */
  function build(spec) {
    const M = new Model();
    const P = spec.parts || {};
    const q = spec.q || [];
    const W = Object.assign({t: .45, mat: "stone"}, WALL[P.wall] || {});
    const F = Object.assign({ph: .4, ext: .15}, FOUND[P.foundation] || {});
    const roofId = P.roof || "flat-earth-roof";
    const openId = P.opening || "", outId = P.outdoor || "", inId = P.inside || "";
    const win = Object.assign({w: .8, s: 1.0, h: 2.0}, WIN[openId] || {});
    const door = Object.assign({w: 1.0, h: 2.0, frame: W.mat === "stone" || W.mat === "earth" ? "" : ""}, DOOR[openId] || {});
    const n = spec.floors || 1, SH = 2.7, t = W.t, ph = F.ph;
    const ha = roofId === "ha-lantern-roof" || inId === "ha-posts" || inId === "mun-platform";
    const pitched = /pitched|truss|pyramidal/.test(roofId);
    const A = spec.area / n, Am = spec.guest ? A * .64 : A;
    const ratio = ha ? 1 : 1.3;
    const iw = Math.sqrt(Am * ratio), id = Am / iw;
    const mw = iw + 2 * t, md = id + 2 * t;
    const main = {name: "main", x0: -mw / 2, x1: mw / 2, z0: -md / 2, z1: md / 2, n, sh: SH, skip: {}, ov: {N: 1, S: 1, E: 1, W: 1}};
    main.H = ph + n * SH;
    const blocks = [main];
    if (spec.guest) {
      const Ag = A - Am, gd = Math.max(3.2, id * .62), gw = Math.max(3, Ag / gd);
      const g = {name: "guest", x0: main.x1, x1: main.x1 + gw + t, z0: main.z0, z1: main.z0 + gd + 2 * t, n: 1, sh: SH, skip: {W: true}, ov: {N: 1, S: 1, E: 1, W: 0}};
      g.H = ph + SH; main.ov.E = 0; blocks.push(g);
    }
    const wallMat = W.mat;

    /* layers, in the order they stack when exploded */
    const Lsite = M.layer("Site", "site", 0);
    const Lfnd = M.layer("Foundation", "stone", 0);
    const Lfloor = M.layer("Floor", pitched || W.mat === "timber" ? "timber" : "earth", 1);
    const Lwall = M.layer("Walls", wallMat, 2);
    const Lglass = M.layer("Openings · glazing", "glass", 2);
    const Ldoor = M.layer("Openings · doors and frames", "timber", 2);
    const Llint = M.layer("Lintels", W.rcLintel ? "concrete" : "timber", 2);
    const Lroof = M.layer("Roof · structure", roofId === "cgi-truss-roof" ? "steel" : "timber", 4);

    /* ground, and a terrace behind if the site slopes */
    const R = 7 + (mw + (spec.guest ? 8 : 0)) * .75;
    box(Lsite, -R, -.06, -R, R, 0, R);
    if (spec.slope) {
      const th = F.sunk ? 1.3 : 1.0, zb = F.sunk ? main.z0 : main.z0 - 2.2;
      const Lter = M.layer("Site · terrace wall", "stone", 0);
      box(Lsite, -R, 0, -R, R, th, zb - .5);
      if (F.sunk) {
        const xa = main.x0 - F.ext, xb = blocks[blocks.length - 1].x1 + F.ext;
        box(Lter, -R, -.3, zb - .5, xa, th + .12, zb); box(Lter, xb, -.3, zb - .5, R, th + .12, zb);
        box(Lsite, xa, 0, zb - .5, xb, th, zb);
      } else box(Lter, -R, -.3, zb - .5, R, th + .12, zb);
      M.info.terrace = th;
    }

    /* foundations and plinth */
    blocks.forEach(b => {
      box(Lfnd, b.x0 - F.ext, 0, b.z0 - F.ext, b.x1 + F.ext, ph, b.z1 + F.ext);
      if (F.footing) {
        const w = t + .3, o = .15;
        box(Lfnd, b.x0 - o, -F.footing, b.z0 - o, b.x1 + o, 0, b.z0 - o + w);
        box(Lfnd, b.x0 - o, -F.footing, b.z1 + o - w, b.x1 + o, 0, b.z1 + o);
        box(Lfnd, b.x0 - o, -F.footing, b.z0 - o + w, b.x0 - o + w, 0, b.z1 + o - w);
        box(Lfnd, b.x1 + o - w, -F.footing, b.z0 - o + w, b.x1 + o, 0, b.z1 + o - w);
      }
      if (F.band) { const Lb = M.layer("RC bands", "concrete", 2); box(Lb, b.x0 - F.ext - .01, ph - .15, b.z0 - F.ext - .01, b.x1 + F.ext + .01, ph + .004, b.z1 + F.ext + .01); }
      if (F.corner) {
        const Lm = M.layer("Foundation · mother stones", "stoneDk", 0);
        [[b.x0, b.z0, 1, 1], [b.x1, b.z0, -1, 1], [b.x0, b.z1, 1, -1], [b.x1, b.z1, -1, -1]].forEach(([x, z, sx, sz]) => { if (b.skip.W && sx > 0) return; box(Lm, x - sx * .07, ph - .12, z - sz * .07, x + sx * .85, ph + .38, z + sz * .85); });
      }
      box(Lfloor, b.x0 + t, ph, b.z0 + t, b.x1 - t, ph + .06, b.z1 - t);
      for (let k = 1; k < b.n; k++) {
        const y = ph + k * b.sh;
        box(W.rcLintel ? M.layer("Floor · RC slab", "concrete", 2) : Lfloor, b.x0 + t, y - .2, b.z0 + t, b.x1 - t, y, b.z1 - t);
      }
    });

    /* where the openings go: the long sunny side gets the door and most windows */
    const sides = b => ({
      N: {k: "N", axis: "x", a0: b.x0, a1: b.x1, c0: b.z0, c1: b.z0 + t, out: -1},
      S: {k: "S", axis: "x", a0: b.x0, a1: b.x1, c0: b.z1 - t, c1: b.z1, out: 1},
      W: {k: "W", axis: "z", a0: b.z0 + t, a1: b.z1 - t, c0: b.x0, c1: b.x0 + t, out: -1},
      E: {k: "E", axis: "z", a0: b.z0 + t, a1: b.z1 - t, c0: b.x1 - t, c1: b.x1, out: 1},
    });
    const spots = (a0, a1, count, w) => {
      const m = .9, use = a1 - a0 - 2 * m; if (count < 1 || use < w) return [];
      count = Math.min(count, Math.floor((use + .7) / (w + .7)));
      return Array.from({length: count}, (_, i) => a0 + m + (i + .5) * use / count);
    };
    const warm = q.includes("warmth"), light = q.includes("light");
    const plainWin = {w: Math.min(win.w, .8), s: Math.max(win.s, 1.0), h: 2.0};
    const jharoq = outId === "jharoq";
    function openingsFor(b, s, k) {
      const len = s.a1 - s.a0, ops = [];
      const mk = (u, o, kind) => ops.push({u, w: o.w, s: o.s, h: o.h, kind, o});
      if (s.k === "S") {
        let us = spots(s.a0, s.a1, Math.max(2, Math.round(len / (light ? 2.0 : 2.5))), win.w);
        if (k === 0) {
          const target = b.name === "guest" ? s.a0 + len * .5 : s.a0 + len * .3;
          let di = 0; us.forEach((u, i) => { if (Math.abs(u - target) < Math.abs(us[di] - target)) di = i; });
          const du = us.length ? us[di] : target; us = us.filter((_, i) => i !== di);
          us = us.filter(u => Math.abs(u - du) > (door.w + win.w) / 2 + .35);
          mk(du, {w: door.w, s: door.raised || 0, h: door.h + (door.raised || 0)}, "door");
        }
        if (jharoq && b.name === "main" && k === b.n - 1) {
          const cu = (s.a0 + s.a1) / 2 + (k === 0 ? len * .18 : 0);
          us = us.filter(u => Math.abs(u - cu) > 1.6); mk(cu, {w: 1.6, s: .5, h: 2.3}, "jharoq");
        }
        us.forEach(u => mk(u, win, "win"));
      } else if (s.k === "N") {
        spots(s.a0, s.a1, warm ? (ha ? 0 : 1) : Math.round(len / 3.5), plainWin.w).forEach(u => mk(u, plainWin, "win"));
      } else {
        if (b.name === "guest" && s.k === "E" && k === 0 && spec.guestDoorEast) mk((s.a0 + s.a1) / 2, {w: door.w, s: 0, h: door.h}, "door");
        else spots(s.a0, s.a1, warm && ha ? (s.k === "E" ? 1 : 0) : 1, plainWin.w).forEach(u => mk(u, s.k === "E" || s.k === "W" ? plainWin : win, "win"));
      }
      return ops;
    }

    /* side-local helpers: u along the wall, y up, c across (outer face fo) */
    const put = (L, s, u0, u1, y0, y1, c0, c1) => {
      if (u1 - u0 < .004 || y1 - y0 < .004) return;
      c0 = c0 == null ? s.c0 : c0; c1 = c1 == null ? s.c1 : c1;
      if (s.axis === "x") box(L, u0, y0, c0, u1, y1, c1); else box(L, c0, y0, u0, c1, y1, u1);
    };
    const fo = s => s.out > 0 ? s.c1 : s.c0, fi = s => s.out > 0 ? s.c0 : s.c1;
    const at = (s, u, y, outward) => { const c = fo(s) + s.out * outward; return s.axis === "x" ? [u, y, c] : [c, y, u]; };
    const cRange = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const lh = .15;
    function bayBox(s, u, w, yA, yB, d) {
      const Lt = M.layer("Openings · bays", "timber", 2);
      const p = [[-w / 2 - .1, 0], [-w / 2 + .2, d], [w / 2 - .2, d], [w / 2 + .1, 0]];
      const world = (pu, po) => { const v = at(s, u + pu, 0, po); return [v[0], v[2]]; };
      const poly = p.map(([pu, po]) => world(pu, po));
      const cw = (poly[1][0] - poly[0][0]) * (poly[2][1] - poly[0][1]) - (poly[1][1] - poly[0][1]) * (poly[2][0] - poly[0][0]);
      const pl = cw < 0 ? poly.slice().reverse() : poly;
      prismY(Lt, pl, yA - .12, yA); prismY(Lt, pl, yB, yB + .14);
      for (let i = 0; i < 3; i++) {
        const a = p[i], b = p[i + 1];
        beam(Lt, at(s, u + a[0], yA, a[1]), at(s, u + a[0], yB, a[1]), .07, .07);
        const g = [at(s, u + a[0], yA, a[1] - .01), at(s, u + b[0], yA, b[1] - .01), at(s, u + b[0], yB, b[1] - .01), at(s, u + a[0], yB, a[1] - .01)];
        Lglass.faces.push(g);
      }
      beam(Lt, at(s, u + p[3][0], yA, p[3][1]), at(s, u + p[3][0], yB, p[3][1]), .07, .07);
    }
    function wallSide(b, s, k) {
      const y0 = ph + k * b.sh, y1 = y0 + b.sh, ops = openingsFor(b, s, k).sort((a, c) => a.u - c.u);
      const lint = !W.band || W.band === "timber";
      let cur = s.a0;
      ops.forEach(op => {
        const l = op.u - op.w / 2, r = op.u + op.w / 2, top = y0 + op.h + (lint ? lh : 0);
        put(Lwall, s, cur, l, y0, y1);
        if (op.s > 0) put(Lwall, s, l, r, y0, y0 + op.s);
        put(Lwall, s, l, r, Math.min(top, y1), y1);
        if (lint && top <= y1 + 1e-6) put(Llint, s, l - .2, r + .2, y0 + op.h, top, s.c0 - .006, s.c1 + .006);
        cur = r;
        const cm = (s.c0 + s.c1) / 2;
        if (op.kind === "win") {
          if (op.o.bay) bayBox(s, op.u, op.w, y0 + op.s, y0 + op.h, .5);
          else put(Lglass, s, l, r, y0 + op.s, y0 + op.h, cm - .01, cm + .01);
          if (op.o.lattice) {
            const Ll = M.layer("Openings · lattice", "timber", 2), [ca, cb] = cRange(fo(s) - s.out * .06, fo(s) - s.out * .1);
            for (let x = l + .15; x < r - .05; x += .15) put(Ll, s, x - .012, x + .012, y0 + op.s, y0 + op.h, ca, cb);
            for (let y = y0 + op.s + .15; y < y0 + op.h - .05; y += .15) put(Ll, s, l, r, y - .012, y + .012, ca, cb);
          }
          if (op.o.rcFrame) {
            const Lb = M.layer("RC bands", "concrete", 2), [ca, cb] = cRange(fo(s) + s.out * .03, fo(s) - s.out * .02);
            put(Lb, s, l - .12, l, y0 + op.s - .12, y0 + op.h + .12, ca, cb); put(Lb, s, r, r + .12, y0 + op.s - .12, y0 + op.h + .12, ca, cb);
            put(Lb, s, l, r, y0 + op.s - .12, y0 + op.s, ca, cb); put(Lb, s, l, r, y0 + op.h, y0 + op.h + .12, ca, cb);
          }
        } else if (op.kind === "door") {
          const [ca, cb] = cRange(fo(s) - s.out * .12, fo(s) - s.out * .17);
          put(door.glass ? Lglass : Ldoor, s, l, r, y0 + op.s, y0 + op.h, ca, cb);
          if (door.frame) {
            const Lf = door.frame === "rc" ? M.layer("RC bands", "concrete", 2) : Ldoor, [fa, fb] = cRange(fo(s) + s.out * .04, fo(s) - s.out * .03), fw = .18;
            put(Lf, s, l - fw, l, y0 + op.s, y0 + op.h + fw, fa, fb); put(Lf, s, r, r + fw, y0 + op.s, y0 + op.h + fw, fa, fb); put(Lf, s, l, r, y0 + op.h, y0 + op.h + fw, fa, fb);
          }
          const rise = y0 + op.s;
          if (k === 0 && rise > .25) {
            const Ls = M.layer("Steps", "stone", 1), ns = Math.max(2, Math.round(rise / .18));
            for (let i = 0; i < ns; i++) { const [ca2, cb2] = cRange(fo(s), fo(s) + s.out * (F.ext + .3 * (ns - i))); put(Ls, s, l - .2, r + .2, 0, rise * (i + 1) / ns, ca2, cb2); }
          }
        }
      });
      put(Lwall, s, cur, s.a1, y0, y1);

      /* bands across the wall */
      const crosses = (y, h) => ops.filter(op => y + h > y0 + op.s + .001 && y < y0 + op.h + (lint ? lh : 0) - .001);
      const runs = (y, h) => { const cut = crosses(y, h).map(op => [op.u - op.w / 2, op.u + op.w / 2]); const out = []; let c = s.a0; cut.forEach(([a, b2]) => { out.push([c, a]); c = b2; }); out.push([c, s.a1]); return out; };
      if (W.band === "timber") {
        const Lb = M.layer("Timber bands", "timber", 2), ext = W.corner || .12;
        const ea = s.axis === "x" ? ext : t + ext;
        for (let y = y0 + .12; y < y1 - .05; y += W.every) {
          const yy = Math.min(y, y1 - .12);
          runs(yy, .1).forEach(([a, b2], i, arr) => {
            const A0 = i === 0 ? a - ea : a, A1 = i === arr.length - 1 ? b2 + ea : b2;
            put(Lb, s, A0, A1, yy, yy + .1, ...cRange(fo(s) - s.out * .11, fo(s) + s.out * .012));
            put(Lb, s, A0, A1, yy, yy + .1, ...cRange(fi(s) + s.out * .11, fi(s) - s.out * .012));
            for (let u = a + .35; u < b2 - .2; u += .8) put(Lb, s, u - .05, u + .05, yy, yy + .1, s.c0 - .012, s.c1 + .012);
          });
        }
      }
      if (W.band === "rc") {
        const Lb = M.layer("RC bands", "concrete", 2);
        [[y0 + .8, .1], [y0 + 2.1, .15], [y1 - .15, .15]].forEach(([y, h]) => runs(y, h).forEach(([a, b2]) => put(Lb, s, a - (s.axis === "x" ? .008 : 0), b2 + (s.axis === "x" ? .008 : 0), y, y + h, s.c0 - .008, s.c1 + .008)));
      }
      if (W.confined && s.axis === "x") {
        const Lc = M.layer("RC bands", "concrete", 2);
        const cols = [s.a0, s.a1 - t]; if (s.a1 - s.a0 > 7) cols.push((s.a0 + s.a1) / 2 - t / 2);
        cols.forEach(u => put(Lc, s, u - .008, u + t + .008, y0, y1, s.c0 - .008, s.c1 + .008));
      }
      if (W.frame === "dhajji") {
        const Lf = M.layer("Timber frame (dhajji)", "timber", 2), cm = (s.c0 + s.c1) / 2, fw = t + .03;
        const posts = [s.a0 + .06, s.a1 - .06];
        for (let u = s.a0 + 1; u < s.a1 - .5; u += 1) if (!ops.some(op => Math.abs(u - op.u) < op.w / 2 + .15)) posts.push(u);
        ops.forEach(op => posts.push(op.u - op.w / 2 - .06, op.u + op.w / 2 + .06));
        posts.sort((a, c) => a - c);
        posts.forEach(u => put(Lf, s, u - .06, u + .06, y0, y1, s.c0 - .015, s.c1 + .015));
        [[y0, .1], [y0 + .9, .1], [y0 + 2.1, .12], [y1 - .1, .1]].forEach(([y, h]) => runs(y, h).forEach(([a, b2]) => put(Lf, s, a, b2, y, y + h, s.c0 - .015, s.c1 + .015)));
        const zones = [[y0 + .1, y0 + .9], [y0 + 1.0, y0 + 2.1], [y0 + 2.22, y1 - .1]];
        for (let i = 0; i < posts.length - 1; i++) {
          const a = posts[i] + .06, b2 = posts[i + 1] - .06; if (b2 - a < .4) continue;
          zones.forEach(([ya, yb], zi) => {
            if (ops.some(op => op.u + op.w / 2 > a && op.u - op.w / 2 < b2 && y0 + op.h > ya && y0 + op.s < yb)) return;
            const flip = (i + zi) % 2;
            const P0 = s.axis === "x" ? [flip ? b2 : a, ya, cm] : [cm, ya, flip ? b2 : a], P1 = s.axis === "x" ? [flip ? a : b2, yb, cm] : [cm, yb, flip ? a : b2];
            beam(Lf, P0, P1, fw, .08);
          });
        }
      }
    }
    blocks.forEach(b => {
      const S_ = sides(b);
      for (let k = 0; k < b.n; k++) Object.values(S_).forEach(s => { if (!b.skip[s.k]) wallSide(b, s, k); });
      if (W.posts) {
        const Lp = M.layer("Timber posts", "timber", 2);
        [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].forEach(([x, z]) => box(Lp, x - .1, ph, z - .1, x + .1, b.H, z + .1));
      }
    });

    /* roofs */
    const hole = ha && roofId === "ha-lantern-roof" ? (() => { const cx = (main.x0 + main.x1) / 2, cz = (main.z0 + main.z1) / 2, h = .65; return {x0: cx - h, x1: cx + h, z0: cz - h, z1: cz + h, cx, cz, h}; })() : null;
    function ringBeams(L, cx, cz, half, rot, y, sz) {
      const c = Array.from({length: 4}, (_, i) => { const a = rot + Math.PI / 4 + i * Math.PI / 2, r = half * Math.SQRT2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; });
      for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], d = norm(sub(b, a)); beam(L, sub(a, mul(d, sz * .6)), add(b, mul(d, sz * .6)), sz, sz); }
    }
    function roofFlat(b, hl) {
      const o = .45, x0 = b.x0 - o * b.ov.W, x1 = b.x1 + o * b.ov.E, z0 = b.z0 - o * b.ov.N, z1 = b.z1 + o * b.ov.S, H = b.H;
      const Le = M.layer("Roof · earth", "earth", 5);
      const alongZ = (b.x1 - b.x0) >= (b.z1 - b.z0);
      if (alongZ) { for (let u = b.x0 + .3; u < b.x1 - .2; u += .6) { if (hl && u > hl.x0 - .06 && u < hl.x1 + .06) { box(Lroof, u - .06, H, z0, u + .06, H + .16, hl.z0); box(Lroof, u - .06, H, hl.z1, u + .06, H + .16, z1); } else box(Lroof, u - .06, H, z0, u + .06, H + .16, z1); } }
      else { for (let u = b.z0 + .3; u < b.z1 - .2; u += .6) { if (hl && u > hl.z0 - .06 && u < hl.z1 + .06) { box(Lroof, x0, H, u - .06, hl.x0, H + .16, u + .06); box(Lroof, hl.x1, H, u - .06, x1, H + .16, u + .06); } else box(Lroof, x0, H, u - .06, x1, H + .16, u + .06); } }
      slabHole(Lroof, x0, z0, x1, z1, H + .16, H + .2, hl);
      slabHole(Le, x0 + .06, z0 + .06, x1 - .06, z1 - .06, H + .2, H + .5, hl);
      box(Lroof, x0, H + .2, z0, x1, H + .5, z0 + .05); box(Lroof, x0, H + .2, z1 - .05, x1, H + .5, z1);
      box(Lroof, x0, H + .2, z0 + .05, x0 + .05, H + .5, z1 - .05); box(Lroof, x1 - .05, H + .2, z0 + .05, x1, H + .5, z1 - .05);
      if (hl) {
        const Ll = M.layer("Roof · lantern", "timber", 5);
        for (let k = 0; k < 3; k++) ringBeams(Ll, hl.cx, hl.cz, hl.h + .12 - k * .16, k % 2 ? Math.PI / 4 : 0, H + .56 + k * .13, .13);
        if (light) box(Lglass, hl.cx - hl.h, H + .95, hl.cz - hl.h, hl.cx + hl.h, H + .97, hl.cz + hl.h);
      }
      return H + .5;
    }
    function roofSlab(b) {
      const L = M.layer("Roof · RC slab", "concrete", 5), H = b.H;
      box(L, b.x0, H, b.z0, b.x1, H + .15, b.z1);
      box(L, b.x0, H + .15, b.z0, b.x1, H + .7, b.z0 + .15); box(L, b.x0, H + .15, b.z1 - .15, b.x1, H + .7, b.z1);
      box(L, b.x0, H + .15, b.z0 + .15, b.x0 + .15, H + .7, b.z1 - .15); box(L, b.x1 - .15, H + .15, b.z0 + .15, b.x1, H + .7, b.z1 - .15);
      return H + .7;
    }
    function roofGable(b, pitchDeg, th, Lc, kind) {
      const o = .5, alongX = (b.x1 - b.x0) >= (b.z1 - b.z0), tn = Math.tan(pitchDeg * Math.PI / 180), H = b.H;
      const a0 = alongX ? b.x0 - o * b.ov.W : b.z0 - o * b.ov.N, a1 = alongX ? b.x1 + o * b.ov.E : b.z1 + o * b.ov.S;
      const c0 = alongX ? b.z0 : b.x0, c1 = alongX ? b.z1 : b.x1, oc0 = o * (alongX ? b.ov.N : b.ov.W), oc1 = o * (alongX ? b.ov.S : b.ov.E);
      const half = (c1 - c0) / 2, cm = (c0 + c1) / 2, Hr = H + half * tn;
      const Pt = (a, y, c) => alongX ? [a, y, c] : [c, y, a];
      [[c0 - oc0, H - oc0 * tn], [c1 + oc1, H - oc1 * tn]].forEach(([ce, he]) => {
        const p = [Pt(a0, he, ce), Pt(a1, he, ce), Pt(a1, Hr, cm), Pt(a0, Hr, cm)];
        hexa(Lc, [...p, ...p.map(v => [v[0], v[1] + th, v[2]])], Math.hypot(Math.abs(cm - ce), Hr - he) * (a1 - a0) * th);
      });
      /* gable ends in the wall material */
      const ga = alongX ? [b.x0, b.x1] : [b.z0, b.z1];
      ga.forEach((a, i) => {
        if ((alongX && ((i === 0 && b.skip.W) || (i === 1 && b.skip.E))) || (!alongX && ((i === 0 && b.skip.N) || (i === 1 && b.skip.S)))) return;
        const tri = [Pt(a, H, c0), Pt(a, H, c1), Pt(a, Hr - .02, cm)];
        const d = alongX ? [i === 0 ? t : -t, 0, 0] : [0, 0, i === 0 ? t : -t];
        prism(W.mat === "timber" || kind === "plank" ? M.layer("Gable ends", "timber", 2) : Lwall, tri, d);
      });
      /* structure under the cladding */
      const step = kind === "cgi" ? 1.2 : .9, sz = kind === "cgi" ? .06 : .08;
      for (let a = a0 + .3; a < a1 - .2; a += step) {
        beam(Lroof, Pt(a, H - oc0 * tn - .07, c0 - oc0), Pt(a, Hr - .07, cm), sz, sz * 1.6);
        beam(Lroof, Pt(a, H - oc1 * tn - .07, c1 + oc1), Pt(a, Hr - .07, cm), sz, sz * 1.6);
        if (kind === "cgi") { beam(Lroof, Pt(a, H + .03, c0), Pt(a, H + .03, c1), sz, sz); beam(Lroof, Pt(a, H + .03, cm), Pt(a, Hr - .1, cm), sz, sz); }
      }
      beam(Lroof, Pt(a0, Hr - .1, cm), Pt(a1, Hr - .1, cm), .12, .14);
      return Hr + th;
    }
    function roofHip(b, pitchDeg, lantern) {
      const o = .5, tn = Math.tan(pitchDeg * Math.PI / 180), L = M.layer("Roof · cladding", "timber", 5);
      const x0 = b.x0 - o * b.ov.W, x1 = b.x1 + o * b.ov.E, z0 = b.z0 - o * b.ov.N, z1 = b.z1 + o * b.ov.S;
      const He = b.H - o * tn, lx = x1 - x0, lz = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, Hr = He + Math.min(lx, lz) / 2 * tn;
      let R1, R2, faces;
      const c = [[x0, He, z0], [x1, He, z0], [x1, He, z1], [x0, He, z1]];
      if (lx >= lz) { const d = (lx - lz) / 2; R1 = [cx - d, Hr, cz]; R2 = [cx + d, Hr, cz]; faces = [[c[3], c[2], R2, R1], [c[1], c[0], R1, R2], [c[0], c[3], R1], [c[2], c[1], R2]]; }
      else { const d = (lz - lx) / 2; R1 = [cx, Hr, cz - d]; R2 = [cx, Hr, cz + d]; faces = [[c[0], c[3], R2, R1], [c[2], c[1], R1, R2], [c[1], c[0], R1], [c[3], c[2], R2]]; }
      faces.forEach(f => { prism(L, f, [0, .07, 0]); });
      L.vol += lx * lz / Math.cos(Math.atan(tn)) * .07;
      [[c[0], R1], [c[3], lx >= lz ? R1 : R2], [c[1], lx >= lz ? R2 : R1], [c[2], R2]].forEach(([p, r]) => beam(Lroof, [p[0], p[1] - .06, p[2]], [r[0], r[1] - .06, r[2]], .1, .12));
      if (R1[0] !== R2[0] || R1[2] !== R2[2]) beam(Lroof, [R1[0], Hr - .08, R1[2]], [R2[0], Hr - .08, R2[2]], .12, .14);
      let top = Hr + .07;
      if (lantern) {
        const Ll = M.layer("Roof · lantern", "timber", 5), s = .5;
        box(Ll, cx - s, Hr - .3, cz - s, cx + s, Hr + .55, cz + s);
        const cap = [[cx - s - .15, Hr + .55, cz - s - .15], [cx + s + .15, Hr + .55, cz - s - .15], [cx + s + .15, Hr + .55, cz + s + .15], [cx - s - .15, Hr + .55, cz + s + .15]], ap = [cx, Hr + 1.05, cz];
        for (let i = 0; i < 4; i++) Ll.faces.push([cap[i], cap[(i + 1) % 4], ap]);
        Ll.faces.push(cap.slice().reverse());
        beam(Ll, ap, [cx, Hr + 2.0, cz], .06, .06);
        top = Hr + 2.0;
      }
      return top;
    }
    const tops = [];
    blocks.forEach(b => {
      let r = roofId;
      if (b.name === "guest" && r === "ha-lantern-roof") r = "flat-earth-roof";
      if (b.name === "guest" && r === "pyramidal-lantern-roof") r = "pitched-plank-roof";
      if (r === "rcc-slab-roof") tops.push(roofSlab(b));
      else if (r === "pitched-plank-roof") tops.push(roofGable(b, 38, .06, M.layer("Roof · planks", "timber", 5), "plank"));
      else if (r === "cgi-truss-roof") tops.push(roofGable(b, 20, .025, M.layer("Roof · CGI sheet", "sheet", 5), "cgi"));
      else if (r === "pyramidal-lantern-roof") tops.push(roofHip(b, 30, true));
      else tops.push(roofFlat(b, b.name === "main" ? hole : null));
    });

    /* inside */
    const cx = (main.x0 + main.x1) / 2, cz = (main.z0 + main.z1) / 2, H1 = ph + SH;
    const hearth = ha || q.includes("gather");
    if (hearth) box(M.layer("Hearth", "stoneDk", 1), cx - .45, ph + .06, cz - .45, cx + .45, ph + .38, cz + .45);
    const Lin = M.layer("Interior · posts", inId === "rc-column" ? "concrete" : "timber", 1);
    const ring4 = r => [[cx - r, cz - r], [cx + r, cz - r], [cx + r, cz + r], [cx - r, cz + r]];
    if (inId === "ha-posts" || inId === "voluted-capital" || inId === "shiri-dako" || (roofId === "ha-lantern-roof" && !/cribbage|leepa|rc-column/.test(inId))) {
      ring4(1.25).forEach(([x, z]) => { box(Lin, x - .11, ph + .06, z - .11, x + .11, H1 - .18, z + .11); box(Lin, x - .3, H1 - .18, z - .14, x + .3, H1, z + .14); });
      if (inId === "ha-posts" || roofId === "ha-lantern-roof") { const r = 1.25; [[[cx - r, cz - r], [cx + r, cz - r]], [[cx - r, cz + r], [cx + r, cz + r]], [[cx - r, cz - r], [cx - r, cz + r]], [[cx + r, cz - r], [cx + r, cz + r]]].forEach(([p, q2]) => beam(Lin, [p[0], ph + .1, p[1]], [q2[0], ph + .1, q2[1]], .12, .1)); }
    } else if (inId === "cribbage-column") {
      ring4(1.3).forEach(([x, z]) => { for (let y = ph + .06, i = 0; y < H1 - .05; y += .15, i++) { if (i % 2) { box(Lin, x - .3, y, z - .3, x + .3, y + .15, z - .18); box(Lin, x - .3, y, z + .18, x + .3, y + .15, z + .3); } else { box(Lin, x - .3, y, z - .3, x - .18, y + .15, z + .3); box(Lin, x + .18, y, z - .3, x + .3, y + .15, z + .3); } } });
    } else if (inId === "leepa-post-beam") {
      const xs = [], zs = []; for (let x = main.x0 + t + 2.4; x < main.x1 - t - 1; x += 2.4) xs.push(x); for (let z = main.z0 + t + 2.4; z < main.z1 - t - 1; z += 2.4) zs.push(z);
      xs.forEach(x => zs.forEach(z => box(Lin, x - .08, ph + .06, z - .08, x + .08, H1 - .2, z + .08)));
      zs.forEach(z => box(Lin, main.x0 + t, H1 - .2, z - .08, main.x1 - t, H1, z + .08));
    } else if (inId === "rc-column") {
      ring4(1.4).forEach(([x, z]) => box(Lin, x - .15, ph + .06, z - .15, x + .15, H1, z + .15));
    }
    if (inId === "mun-platform" || (ha && !inId)) {
      const Lm = M.layer("Interior · platforms (mun)", "earth", 1), x0 = main.x0 + t, x1 = main.x1 - t, z0 = main.z0 + t, z1 = main.z1 - t, d = Math.min(1.3, (x1 - x0) * .2);
      box(Lm, x0, ph + .06, z0, x1, ph + .45, z0 + d);
      box(Lm, x0, ph + .06, z0 + d, x0 + d, ph + .45, z1 - 1.4);
      box(Lm, x1 - d, ph + .06, z0 + d, x1, ph + .45, z1 - 1.4);
    }
    if (/ceiling/.test(inId)) {
      const Lc = M.layer("Ceiling", "timber", 3), y = H1 - .06, lc = LANTERN_CEIL.test(inId), h = lc ? {x0: cx - 1.1, x1: cx + 1.1, z0: cz - 1.1, z1: cz + 1.1} : null;
      slabHole(Lc, main.x0 + t, main.z0 + t, main.x1 - t, main.z1 - t, y, y + .04, h);
      if (lc) for (let k = 0; k < 4; k++) ringBeams(Lc, cx, cz, 1.0 - k * .17, k % 2 ? Math.PI / 4 : 0, y - .5 + k * .14, .12);
      else for (let x = main.x0 + t + .6; x < main.x1 - t - .2; x += .6) box(Lc, x - .03, y - .05, main.z0 + t, x + .03, y, main.z1 - t);
    }

    /* outdoor room on the sunny side */
    if (outId) {
      const Lv = M.layer("Veranda", outId === "baramdah" ? "stone" : "timber", 2), Lvt = M.layer("Veranda · timber", "timber", 2);
      const H = main.H, zf = main.z1, x0 = main.x0, x1 = main.x1;
      const yTop = pitched ? H - .62 : H - .12;
      if (/leepa-veranda|baramdah|baldi|angun|jaroka/.test(outId)) {
        const portico = outId === "jaroka", w = portico ? Math.min(4, x1 - x0) : x1 - x0;
        const vx0 = portico ? x0 + (x1 - x0) * .3 - w / 2 : x0, vx1 = vx0 + w;
        const dpt = portico ? 2.6 : 2.3, ze = zf + dpt, yEdge = yTop - .42;
        if (outId === "baramdah" || outId === "baldi" || outId === "angun") box(Lv, vx0, 0, zf, vx1, ph, ze);
        else { box(Lvt, vx0, ph - .1, zf, vx1, ph, ze); for (let x = vx0 + .15; x < vx1; x += 1.2) box(Lv.mat === "stone" ? Lv : M.layer("Foundation", "stone", 0), x - .15, 0, ze - .4, x + .15, ph - .1, ze - .1); }
        const np = Math.max(2, Math.round((vx1 - vx0) / 2.4) + 1), ps = outId === "leepa-veranda" ? .12 : .17;
        for (let i = 0; i < np; i++) { const x = vx0 + .15 + i * (vx1 - vx0 - .3) / (np - 1); box(Lvt, x - ps / 2, ph, ze - .2 - ps / 2, x + ps / 2, yEdge - .2, ze - .2 + ps / 2); if (portico && n > 1) box(Lvt, x - ps, ph + SH - .1, ze - .2 - ps, x + ps, ph + SH + .05, ze - .2 + ps); }
        box(Lvt, vx0, yEdge - .2, ze - .3, vx1, yEdge, ze - .1);
        const p = [[vx0 - .3, yTop, zf], [vx1 + .3, yTop, zf], [vx1 + .3, yEdge - .05, ze + .35], [vx0 - .3, yEdge - .05, ze + .35]];
        hexa(Lvt, [...p, ...p.map(v => [v[0], v[1] + .08, v[2]])], (vx1 - vx0 + .6) * (dpt + .35) * .08);
        if (outId === "baldi" || outId === "angun") { box(Lwall, vx0, ph, zf, vx0 + t, yTop, ze); box(Lwall, vx1 - t, ph, zf, vx1, yTop, ze); }
      } else if (/cantilever-veranda/.test(outId)) {
        const y = n > 1 ? ph + SH : ph, d = 1.4, w = (x1 - x0) * .6, bx0 = x0 + (x1 - x0) * .2, bx1 = bx0 + w;
        box(Lvt, bx0, y - .12, zf, bx1, y, zf + d);
        for (let x = bx0 + .2; x < bx1; x += 1.0) { beam(Lvt, [x, y - .12, zf + d - .1], [x, y - .12, zf], .12, .18); beam(Lvt, [x, y - .9, zf], [x, y - .2, zf + d * .8], .1, .1); }
        box(Lvt, bx0, y + .95, zf + d - .08, bx1, y + 1.02, zf + d); box(Lvt, bx0, y + .95, zf, bx0 + .08, y + 1.02, zf + d); box(Lvt, bx1 - .08, y + .95, zf, bx1, y + 1.02, zf + d);
        for (let x = bx0 + .04; x <= bx1; x += .45) box(Lvt, x - .025, y, zf + d - .07, x + .025, y + .95, zf + d - .02);
      } else if (outId === "jharoq") {
        const s = sides(main).S, len = s.a1 - s.a0, cu = (s.a0 + s.a1) / 2 + (n === 1 ? len * .18 : 0), k = n - 1;
        bayBox(s, cu, 1.6, ph + k * SH + .5, ph + k * SH + 2.3, .75);
      }
    }

    /* room to grow */
    if (q.includes("grow") && n === 1) box(M.layer("Future floor (ghost)", "ghost", 6, true), main.x0, main.H + (pitched ? 0 : .5), main.z0, main.x1, main.H + (pitched ? 0 : .5) + SH, main.z1);

    /* turn the house so its sunny side faces the sun */
    const rot = {S: 0, W: -Math.PI / 2, E: Math.PI / 2, N: Math.PI}[spec.sun || "S"] || 0;
    if (rot) {
      const c = Math.cos(rot), s = Math.sin(rot), seen = new Set();
      M.order.forEach(nm => M.layers[nm].faces.forEach(f => f.forEach(p => { if (seen.has(p)) return; seen.add(p); const x = p[0], z = p[2]; p[0] = x * c + z * s; p[2] = -x * s + z * c; })));
    }
    /* north arrow on the ground */
    const Ln = M.layer("North arrow", "stoneDk", 0), ax = R - 4, az = R - 4;
    Ln.faces.push([[ax, .01, az - 1.6], [ax + .7, .01, az + .9], [ax, .01, az + .4]], [[ax, .01, az - 1.6], [ax, .01, az + .4], [ax - .7, .01, az + .9]]);

    /* drop empty layers, measure */
    M.order = M.order.filter(nm => M.layers[nm].faces.length);
    const bb = {min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9]};
    M.order.forEach(nm => { if (/^Site|North arrow|ghost/.test(nm)) return; M.layers[nm].faces.forEach(f => f.forEach(p => { for (let i = 0; i < 3; i++) { bb.min[i] = Math.min(bb.min[i], p[i]); bb.max[i] = Math.max(bb.max[i], p[i]); } })); });
    M.bbox = bb;
    M.order.forEach(nm => { const L = M.layers[nm]; if (nm === "Site" || /ghost|North/.test(nm)) return; const k = MAT[L.mat].n; M.qty[k] = (M.qty[k] || 0) + L.vol; });
    const fa = blocks.reduce((s, b) => s + (b.x1 - b.x0 - (b.skip.W ? 1 : 2) * t) * (b.z1 - b.z0 - 2 * t) * b.n, 0);
    M.info = Object.assign(M.info, {
      main: [mw, md], guest: blocks[1] ? [blocks[1].x1 - blocks[1].x0, blocks[1].z1 - blocks[1].z0] : null,
      wallT: t, plinth: ph, storeys: n, eave: main.H, top: Math.max(...tops), floorArea: fa, sun: spec.sun || "S",
      wall: W, roof: roofId,
    });
    return M;
  }

  /* ---------- viewer ---------- */
  function view(THREE, OrbitControls, el, M) {
    const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.cssText = "position:absolute;inset:0;display:block"; el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#ffffff");
    const bb = M.bbox, size = Math.max(bb.max[0] - bb.min[0], bb.max[2] - bb.min[2], bb.max[1] - bb.min[1]);
    const ctr = new THREE.Vector3((bb.min[0] + bb.max[0]) / 2, (bb.max[1] + Math.max(0, bb.min[1])) * .4, (bb.min[2] + bb.max[2]) / 2);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb7b1a5, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(ctr.x + size * .7, size * 1.5, ctr.z + size * 1.2); sun.target.position.copy(ctr); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -size * 1.3, right: size * 1.3, top: size * 1.3, bottom: -size * 1.3, near: .5, far: size * 6});
    sun.shadow.bias = -.0015; sun.shadow.normalBias = .06;
    const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
    const G = {};
    M.order.forEach(name => {
      const L = M.layers[name], mm = MAT[L.mat], pos = [];
      L.faces.forEach(f => { for (let i = 1; i < f.length - 1; i++) pos.push(...f[0], ...f[i], ...f[i + 1]); });
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({color: mm.c, roughness: .93, metalness: 0, side: THREE.DoubleSide, transparent: !!mm.op, opacity: mm.op || 1, depthWrite: !mm.op, clippingPlanes: [clip], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = !mm.op && name !== "Site"; mesh.receiveShadow = !mm.op;
      const g = new THREE.Group(); g.add(mesh);
      let edges = null;
      if (name !== "Site") { edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({color: 0x161616, transparent: true, opacity: .45, clippingPlanes: [clip]})); g.add(edges); }
      g.visible = !L.hidden; scene.add(g); G[name] = {g, mesh, edges, L, mm};
    });
    const persp = new THREE.PerspectiveCamera(30, 1, .1, 2000);
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 2000);
    let cam = persp, controls = null, raf = 0, eCur = 0, eTo = 0, style = "material";
    function fit() {
      const w = el.clientWidth || 800, h = el.clientHeight || 500; renderer.setSize(w, h, false); renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px";
      persp.aspect = w / h; persp.updateProjectionMatrix();
      const hh = size * .78, a = w / h; Object.assign(ortho, {left: -hh * a, right: hh * a, top: hh, bottom: -hh}); ortho.updateProjectionMatrix();
    }
    function useCam(c, p) {
      if (controls) controls.dispose();
      cam = c; cam.position.copy(p); cam.up.set(0, 1, 0);
      if (c === ortho && Math.abs(p.y - ctr.y) > size * 2) cam.up.set(0, 0, -1);
      controls = new OrbitControls(cam, renderer.domElement); controls.target.copy(ctr); controls.enableDamping = true; controls.dampingFactor = .12;
      controls.maxPolarAngle = Math.PI * .495; controls.update();
    }
    /* views are taken from the house's front (its sunny side), whichever way it faces */
    const ra = {S: 0, W: -Math.PI / 2, E: Math.PI / 2, N: Math.PI}[M.info.sun] || 0, rc = Math.cos(ra), rs = Math.sin(ra);
    const off = (x, y, z) => new THREE.Vector3(ctr.x + x * rc + z * rs, ctr.y + y, ctr.z - x * rs + z * rc);
    function preset(k) {
      const d = size * 3;
      if (k === "plan") useCam(ortho, new THREE.Vector3(ctr.x, ctr.y + d, ctr.z + .001));
      else if (k === "south") useCam(ortho, off(0, 0, d));
      else if (k === "east") useCam(ortho, off(d, 0, 0));
      else if (k === "axo") useCam(ortho, off(d * .62, d * .55, d * .62));
      else useCam(persp, off(size * 1.5, size * 1.15, size * 2.0));
      if (k === "plan" || k === "south" || k === "east") controls.enableRotate = k !== "plan" ? true : false;
    }
    function tick() {
      raf = requestAnimationFrame(tick);
      if (Math.abs(eTo - eCur) > .001) { eCur += (eTo - eCur) * .14; M.order.forEach(nm => { G[nm].g.position.y = G[nm].L.lv * 1.15 * eCur; }); }
      controls.update(); renderer.render(scene, cam);
    }
    const ro = new ResizeObserver(fit); ro.observe(el);
    fit(); preset("3d"); tick();
    return {
      preset,
      setExplode(on) { eTo = on ? 1 : 0; },
      setCut(y) { clip.constant = y == null ? 1e4 : y; },
      setLayer(nm, on) { if (G[nm]) G[nm].g.visible = on; },
      visible() { return new Set(M.order.filter(nm => G[nm].g.visible)); },
      setStyle(s) {
        style = s;
        M.order.forEach(nm => { const o = G[nm]; o.mesh.material.color.set(s === "white" && !o.mm.op && nm !== "Site" ? "#f6f6f4" : o.mm.c); if (o.edges) o.edges.material.opacity = s === "white" ? .85 : .45; });
      },
      snapshot() { renderer.render(scene, cam); return renderer.domElement.toDataURL("image/png"); },
      dispose() { cancelAnimationFrame(raf); ro.disconnect(); if (controls) controls.dispose(); renderer.dispose(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); renderer.domElement.remove(); },
    };
  }

  /* ---------- exports ---------- */
  const safe = nm => nm.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
  function obj(M, vis, title, mtlName) {
    const lines = [`# ${title || "Maqaami Library concept model"}`, "# Maqaami Library design studio: generated concept model, not a construction or structural model", "# units: metres; Y is up; one group per layer", `mtllib ${mtlName || "model.mtl"}`];
    const idx = new Map(); const vl = [], fl = [];
    const vi = p => { const k = p[0].toFixed(4) + " " + p[1].toFixed(4) + " " + p[2].toFixed(4); let i = idx.get(k); if (!i) { i = idx.size + 1; idx.set(k, i); vl.push("v " + k); } return i; };
    M.order.forEach(nm => { if (vis && !vis.has(nm)) return; const g = safe(nm); fl.push(`g ${g}`, `usemtl ${g}`); M.layers[nm].faces.forEach(f => fl.push("f " + f.map(vi).join(" "))); });
    return lines.concat(vl, fl).join("\n") + "\n";
  }
  function mtl(M, vis) {
    const out = ["# Maqaami Library design studio materials"];
    M.order.forEach(nm => { if (vis && !vis.has(nm)) return; const mm = MAT[M.layers[nm].mat], c = mm.c.match(/\w\w/g).map(h => (parseInt(h, 16) / 255).toFixed(3)).join(" "); out.push("", `newmtl ${safe(nm)}`, `Kd ${c}`, "Ka 0 0 0", "Ks 0 0 0", `d ${mm.op || 1}`, "illum 1"); });
    return out.join("\n") + "\n";
  }
  function dxf(M, vis) {
    const o = [], g = (c, v) => o.push(String(c), String(v));
    const ln = nm => safe(nm).toUpperCase().slice(0, 31);
    const names = M.order.filter(nm => !vis || vis.has(nm));
    g(999, "Maqaami Library design studio: concept model, metres, Z up, 3DFACE entities on named layers");
    g(0, "SECTION"); g(2, "HEADER"); g(9, "$ACADVER"); g(1, "AC1009"); g(0, "ENDSEC");
    g(0, "SECTION"); g(2, "TABLES"); g(0, "TABLE"); g(2, "LAYER"); g(70, names.length);
    names.forEach(nm => { g(0, "LAYER"); g(2, ln(nm)); g(70, 0); g(62, MAT[M.layers[nm].mat].aci); g(6, "CONTINUOUS"); });
    g(0, "ENDTAB"); g(0, "ENDSEC");
    g(0, "SECTION"); g(2, "ENTITIES");
    const P = p => [p[0], -p[2], p[1]];
    names.forEach(nm => M.layers[nm].faces.forEach(f => {
      const quads = f.length <= 4 ? [f] : f.slice(1, -1).map((_, i) => [f[0], f[i + 1], f[i + 2]]);
      quads.forEach(qd => { const v = qd.map(P); if (v.length === 3) v.push(v[2]); g(0, "3DFACE"); g(8, ln(nm)); v.forEach((p, i) => { g(10 + i, p[0].toFixed(4)); g(20 + i, p[1].toFixed(4)); g(30 + i, p[2].toFixed(4)); }); });
    }));
    g(0, "ENDSEC"); g(0, "EOF");
    return o.join("\n") + "\n";
  }

  root.StudioModel = {build, view, obj, mtl, dxf, MAT};
})(window);
