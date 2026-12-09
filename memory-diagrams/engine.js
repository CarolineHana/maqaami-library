/* Maqaami Library · architectural memory diagrams engine (massing style)
   A structure is built on a grid of unit cubes. Each step either ADDS a volume, which floats in from one side,
   or CUTS one away, which lifts out and leaves a dashed ghost. Drawn in isometric with white and grey faces and
   black outlines only where the form turns or where one part meets another, like a concept massing diagram.
     MemDiag.steps(el, recipe)    the static steps, read left to right, wrapping onto more lines when needed
     MemDiag.animate(el, recipe)  the structure forming
   Visibility is solved exactly on the isometric triangle grid, so faces never overlap wrongly.
   Used by index.html (the Library) and diagram-studio.html. */
(function (root) {
  "use strict";
  const C30 = Math.cos(Math.PI / 6);

  /* ---------- style (tunable from the studio) ---------- */
  const STYLE = {
    top: "#fbfbfb", left: "#ececec", right: "#dbdbdb",   /* face greys: top, the face toward you on the left, on the right */
    stroke: "#161616", strokeW: 1, ghost: "#9d9d9d", arrow: "#222",
    gap: 0.7,            /* how far a moving piece floats away, as a share of its size */
    unit: 15,            /* largest px per cube in the steps */
    stepMaxH: 250,       /* tallest a step drawing may be, px */
    animUnit: 20, animMaxH: 420,
    moveMs: 1000, pauseMs: 350, holdMs: 2400,
    captions: true,
  };

  /* ---------- recipe helpers ---------- */
  const H = {
    rep: (n, f) => [].concat(...Array.from({ length: n }, (_, i) => { const r = f(i); return Array.isArray(r[0]) ? r : [r]; })),
    /* a frame of width t around a w×d rectangle, h high */
    ring: (x, y, z, w, d, h, t = 1) => [[x, y, z, w, t, h], [x, y + d - t, z, w, t, h], [x, y + t, z, t, d - 2 * t, h], [x + w - t, y + t, z, t, d - 2 * t, h]],
    /* the same frame standing upright in the x–z plane (a door or window frame), d deep in y */
    frame: (x, y, z, w, h, d = 1, t = 1) => [[x, y, z, w, d, t], [x, y, z + h - t, w, d, t], [x, y, z + t, t, d, h - 2 * t], [x + w - t, y, z + t, t, d, h - 2 * t]],
    /* courses of blocks len long with staggered joints; use with split:true so the joints show */
    bond: (x, y, z, w, d, h, len = 3) => {
      const out = [];
      for (let k = 0; k < h; k++) {
        let xx = x; const first = k % 2 ? Math.ceil(len / 2) : len;
        while (xx < x + w) { const l = Math.min(xx === x ? first : len, x + w - xx); out.push([xx, y, z + k, l, d, 1]); xx += l; }
      }
      return out;
    },
  };

  /* ---------- recipe → states ---------- */
  const DIRS = { up: [0, 0, 1], down: [0, 0, -1], "+x": [1, 0, 0], "-x": [-1, 0, 0], "+y": [0, 1, 0], "-y": [0, -1, 0], right: [1, 0, 0], left: [0, 1, 0], front: [0, 1, 0], back: [0, -1, 0] };
  const K = (x, y, z) => x + "," + y + "," + z;
  const P = k => k.split(",").map(Number);
  function cellsOf(boxes) {
    const out = [];
    for (const b of boxes) {
      const [x, y, z, w, d, h] = b.map(v => Math.round(v));
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) out.push(K(x + i, y + j, z + k));
    }
    return out;
  }
  function bboxOf(keys) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const k of keys) { const p = P(k); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i] + 1); } }
    return { lo, hi };
  }
  function prepare(recipe, style) {
    const state = new Map(), out = [];
    (recipe.steps || []).forEach((st, i) => {
      const isCut = !!st.cut, raw = [].concat(st.cut || st.add || []);
      const list = raw.length && !Array.isArray(raw[0]) ? [raw] : raw;
      const before = new Map(state), piece = new Map();
      if (isCut) {
        for (const k of cellsOf(list)) if (state.has(k)) { piece.set(k, state.get(k)); state.delete(k); }
      } else {
        list.forEach((b, j) => {
          const part = st.split ? `${i}.${j}` : (st.merge && out.length ? out[out.length - 1].part : String(i));
          for (const k of cellsOf([b])) if (!state.has(k)) { state.set(k, part); piece.set(k, part); }
        });
      }
      const dirName = isCut ? (st.to || "up") : (st.from || (i === 0 ? null : "up"));
      const u = Array.isArray(dirName) ? dirName : (dirName ? DIRS[dirName] : null);
      const bb = piece.size ? bboxOf(piece.keys()) : null;
      let dist = 0;
      if (u && bb) {
        const ext = [0, 1, 2].reduce((s, a) => s + Math.abs(u[a]) * (bb.hi[a] - bb.lo[a]), 0);
        dist = st.dist ?? Math.round(ext + Math.max(2, ext * style.gap));
      }
      out.push({ label: st.t || st.label || "", cut: isCut, before, after: new Map(state), piece, u, dist, bb, part: st.merge && out.length ? out[out.length - 1].part : String(i) });
    });
    return out;
  }

  /* ---------- the isometric triangle buffer ----------
     A lattice point (x,y,z) maps to (u,v) = (x−y, x+y−2z); screen = (u·cos30, v/2) per unit.
     Triangles are L(u,v) {(u,v),(u,v+2),(u−1,v+1)} and R(u,v) {(u,v),(u,v+2),(u+1,v+1)}.
     Each triangle keeps the nearest face plane over it, so hidden surfaces are removed exactly. */
  const planeDepth = (face, k, u, v) => face === "T" ? v + 3 * k : face === "X" ? 3 * k - 1.5 * u - 0.5 * v : 3 * k + 1.5 * u - 0.5 * v;
  function buffer(groups) {
    const tris = new Map();
    const put = (t, u, v, face, k, region) => {
      const key = t + u + "," + v, d = planeDepth(face, k, u + (t === "R" ? 1 / 3 : -1 / 3), v + 1);
      const cur = tris.get(key);
      if (!cur || d > cur.d + 1e-9) tris.set(key, { t, u, v, face, d, k, region });
    };
    groups.forEach((g, gi) => {
      const [ox, oy, oz] = g.off || [0, 0, 0];
      for (const [key, part] of g.cells) {
        const [x0, y0, z0] = P(key), x = x0 + ox, y = y0 + oy, z = z0 + oz;
        const u = x - y, v = x + y - 2 * z, reg = f => gi + "|" + part + "|" + f;
        if (!g.cells.has(K(x0, y0, z0 + 1))) { put("L", u, v - 2, "T", z + 1, reg("T" + (z + 1))); put("R", u, v - 2, "T", z + 1, reg("T" + (z + 1))); }
        if (!g.cells.has(K(x0 + 1, y0, z0))) { put("R", u, v, "X", x + 1, reg("X" + (x + 1))); put("L", u + 1, v - 1, "X", x + 1, reg("X" + (x + 1))); }
        if (!g.cells.has(K(x0, y0 + 1, z0))) { put("L", u, v, "Y", y + 1, reg("Y" + (y + 1))); put("R", u - 1, v - 1, "Y", y + 1, reg("Y" + (y + 1))); }
      }
    });
    return tris;
  }
  function triPts(t) { return t.t === "L" ? [[t.u, t.v], [t.u, t.v + 2], [t.u - 1, t.v + 1]] : [[t.u, t.v], [t.u, t.v + 2], [t.u + 1, t.v + 1]]; }
  const mod2 = n => ((n % 2) + 2) % 2;
  function locate(tris, u, v) {
    const u0 = Math.floor(u), a = u - u0, fv = Math.floor(v);
    for (let vr = fv - 3; vr <= fv + 1; vr++) if (mod2(u0 + vr) === 0 && v >= vr + a - 1e-9 && v <= vr + 2 - a + 1e-9) { const t = tris.get("R" + u0 + "," + vr); if (t) return t; }
    for (let vl = fv - 3; vl <= fv + 1; vl++) if (mod2(u0 + 1 + vl) === 0 && v >= vl + 1 - a - 1e-9 && v <= vl + 1 + a + 1e-9) { const t = tris.get("L" + (u0 + 1) + "," + vl); if (t) return t; }
    return null;
  }
  function hiddenAt(tris, p) {
    const u = p[0] - p[1], v = p[0] + p[1] - 2 * p[2], d = p[0] + p[1] + p[2];
    const test = (du, dv) => { const t = locate(tris, u + du, v + dv); return !!t && planeDepth(t.face, t.k, u + du, v + dv) > d + 1e-6; };
    return test(0.04, 0.03) && test(-0.04, -0.03);
  }
  const fmt = n => (Math.round(n * 10) / 10).toString();
  function drawTris(tris, sc, ox, oy, style) {
    const X = u => fmt(ox + u * C30 * sc), Y = v => fmt(oy + v * 0.5 * sc);
    const fills = { T: [], X: [], Y: [] }, lines = [], seen = new Set();
    for (const t of tris.values()) {
      const p = triPts(t);
      fills[t.face].push(`M${X(p[0][0])} ${Y(p[0][1])}L${X(p[1][0])} ${Y(p[1][1])}L${X(p[2][0])} ${Y(p[2][1])}Z`);
      const nb = t.t === "R"
        ? [["L" + t.u + "," + t.v, p[0], p[1]], ["L" + (t.u + 1) + "," + (t.v - 1), p[0], p[2]], ["L" + (t.u + 1) + "," + (t.v + 1), p[1], p[2]]]
        : [["R" + t.u + "," + t.v, p[0], p[1]], ["R" + (t.u - 1) + "," + (t.v - 1), p[0], p[2]], ["R" + (t.u - 1) + "," + (t.v + 1), p[1], p[2]]];
      for (const [nk, a, b] of nb) {
        const n = tris.get(nk);
        if (n && n.region === t.region) continue;
        const ek = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? a + "|" + b : b + "|" + a;
        if (seen.has(ek)) continue;
        seen.add(ek);
        lines.push(`M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}`);
      }
    }
    const col = { T: style.top, Y: style.left, X: style.right };
    return ["T", "Y", "X"].map(f => fills[f].length ? `<path d="${fills[f].join("")}" fill="${col[f]}" stroke="${col[f]}" stroke-width=".6" stroke-linejoin="round"/>` : "").join("") +
      (lines.length ? `<path d="${lines.join("")}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeW}" stroke-linecap="round"/>` : "");
  }
  /* a 3D line drawn only where nothing stands in front of it */
  function visibleRuns(tris, pts) {
    const runs = []; let run = null;
    for (const p of pts) { if (!hiddenAt(tris, p)) { if (!run) { run = []; runs.push(run); } run.push(p); } else run = null; }
    return runs.filter(r => r.length > 1);
  }
  const seg = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / n));
  function ghostSVG(tris, bb, sc, ox, oy, style) {
    const c = corners(bb);
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const S = p => fmt(ox + (p[0] - p[1]) * C30 * sc) + " " + fmt(oy + (p[0] + p[1] - 2 * p[2]) * 0.5 * sc);
    const d = E.map(([i, j]) => {
      const len = Math.round(Math.hypot(...[0, 1, 2].map(k => c[j][k] - c[i][k])));
      return visibleRuns(tris, seg(c[i], c[j], Math.max(2, len * 4))).map(r => "M" + S(r[0]) + "L" + S(r[r.length - 1])).join("");
    }).join("");
    return d ? `<path d="${d}" fill="none" stroke="${style.ghost}" stroke-width=".9" stroke-dasharray="3 3"/>` : "";
  }
  function arrowSVG(tris, a, b, sc, ox, oy, style) {
    const S = p => [ox + (p[0] - p[1]) * C30 * sc, oy + (p[0] + p[1] - 2 * p[2]) * 0.5 * sc];
    const runs = visibleRuns(tris, seg(a, b, 40));
    if (!runs.length) return "";
    const line = runs.map(r => { const p = S(r[0]), q = S(r[r.length - 1]); return `M${fmt(p[0])} ${fmt(p[1])}L${fmt(q[0])} ${fmt(q[1])}`; }).join("");
    let out = `<path d="${line}" fill="none" stroke="${style.arrow}" stroke-width=".9"/>`;
    const last = runs[runs.length - 1], end = last[last.length - 1];
    if (Math.hypot(...[0, 1, 2].map(k => end[k] - b[k])) < 0.2) {
      const p = S(a), q = S(b), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, hs = 6.5;
      const hx = q[0] - ux * hs, hy = q[1] - uy * hs;
      out += `<path d="M${fmt(q[0])} ${fmt(q[1])}L${fmt(hx - uy * 2.6)} ${fmt(hy + ux * 2.6)}L${fmt(hx + uy * 2.6)} ${fmt(hy - ux * 2.6)}Z" fill="${style.arrow}"/>`;
    }
    return out;
  }
  /* screen bounds, in units, of a buffer plus extra 3D points */
  function bounds(tris, pts = []) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (u, v) => { const x = u * C30, y = v * 0.5; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    for (const t of tris.values()) for (const p of triPts(t)) add(p[0], p[1]);
    for (const p of pts) add(p[0] - p[1], p[0] + p[1] - 2 * p[2]);
    return { x0, x1, y0, y1 };
  }
  function corners(bb) { const o = []; for (const x of [bb.lo[0], bb.hi[0]]) for (const y of [bb.lo[1], bb.hi[1]]) for (const z of [bb.lo[2], bb.hi[2]]) o.push([x, y, z]); return o; }

  /* ---------- static steps, left to right ---------- */
  function panelsOf(S) {
    /* panel k: the mass as it stands, with step k's piece floating in (add) or lifted out (cut); then the finished form */
    const panels = S.filter(st => st.piece.size || !st.u).map(st => {
      if (!st.u || !st.bb) return { groups: [{ cells: st.after }], label: st.label };
      const off = st.u.map(c => c * st.dist);
      const mass = st.cut ? st.after : st.before;
      const pbb = { lo: st.bb.lo.map((c, i) => c + off[i]), hi: st.bb.hi.map((c, i) => c + off[i]) };
      const ctr = st.bb.lo.map((c, i) => (c + st.bb.hi[i]) / 2), h = [0, 1, 2].reduce((s, a) => s + Math.abs(st.u[a]) * (st.bb.hi[a] - st.bb.lo[a]) / 2, 0);
      const near = ctr.map((c, i) => c + st.u[i] * (st.dist - h - 0.35)), far = ctr.map((c, i) => c + st.u[i] * (h + 0.35));
      return { groups: [{ cells: mass }, { cells: st.piece, off }], ghost: st.bb, pbb, label: st.label,
        arrow: st.cut ? [ctr.map((c, i) => c + st.u[i] * Math.min(h, 0.6)), near] : [near, far] };
    });
    if (S.length > 1) panels.push({ groups: [{ cells: S[S.length - 1].after }], label: "" });
    return panels.map(p => { p.tris = buffer(p.groups); p.b = bounds(p.tris, p.ghost ? corners(p.ghost).concat(corners(p.pbb)) : []); return p; });
  }
  function steps(el, recipe, opt = {}) {
    const style = Object.assign({}, STYLE, opt.style || {});
    const S = prepare(recipe, style);
    if (!S.length) { el.innerHTML = ""; return; }
    const panels = panelsOf(S), n = panels.length;
    const W = (opt.width || el.clientWidth || 900) - 2, pad = 8, gap = 46, minW = style.captions ? 112 : 40;
    const hMax = Math.max(...panels.map(p => p.b.y1 - p.b.y0));
    const target = Math.min(style.unit, (opt.maxH || style.stepMaxH) / hMax);
    const pw = (p, s) => Math.max((p.b.x1 - p.b.x0) * s + pad * 2, minW);
    const rowW = (list, s, trailing) => list.reduce((a, p) => a + pw(p, s), 0) + gap * (list.length - 1 + (trailing ? 1 : 0));
    const fit = (list, trailing) => {
      if (rowW(list, target, trailing) <= W) return target;
      let lo = 0.3, hi = target;
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (rowW(list, m, trailing) <= W) lo = m; else hi = m; }
      return lo;
    };
    let rows = [panels], sc = target;
    for (let r = 1; r <= n; r++) {                 /* fewest lines that keep the drawings near full size */
      const k = Math.ceil(n / r), chunks = [];
      for (let i = 0; i < n; i += k) chunks.push(panels.slice(i, i + k));
      const s = Math.min(...chunks.map((c, i) => fit(c, i < chunks.length - 1)));
      rows = chunks; sc = s;
      if (s >= target * 0.78 || k === 1) break;
    }
    const arrow = h => `<span class="md-arrow" aria-hidden="true" style="height:${fmt(h)}px"><svg viewBox="0 0 20 14" width="20" height="14"><path d="M1 7h11" stroke="#000" stroke-width="2.6"/><path d="M10.5 1.5 18.5 7 10.5 12.5z" fill="#000"/></svg></span>`;
    el.classList.add("md-steps");
    el.innerHTML = rows.map((row, ri) => {
      const y0 = Math.min(...row.map(p => p.b.y0)), y1 = Math.max(...row.map(p => p.b.y1)), Hh = (y1 - y0) * sc + pad * 2;
      return `<div class="md-row">` + row.map((p, i) => {
        const w = pw(p, sc), ox = (w - (p.b.x1 - p.b.x0) * sc) / 2 - p.b.x0 * sc, oy = pad - y0 * sc;
        let g = drawTris(p.tris, sc, ox, oy, style);
        if (p.ghost) g += ghostSVG(p.tris, p.ghost, sc, ox, oy, style) + arrowSVG(p.tris, p.arrow[0], p.arrow[1], sc, ox, oy, style);
        const last = ri === rows.length - 1 && i === row.length - 1;
        return `<figure class="md-step" style="width:${fmt(w)}px"><svg viewBox="0 0 ${fmt(w)} ${fmt(Hh)}" width="${fmt(w)}" height="${fmt(Hh)}" role="img" aria-label="${esc(p.label || "Finished form")}">${g}</svg>` +
          (style.captions ? `<figcaption>${esc(p.label)}</figcaption>` : "") + `</figure>` + (last ? "" : arrow(Hh));
      }).join("") + `</div>`;
    }).join("");
  }

  /* ---------- animation ---------- */
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function animate(el, recipe, opt = {}) {
    const style = Object.assign({}, STYLE, opt.style || {});
    const S = prepare(recipe, style).filter(s => s.piece.size);
    if (el._mdStop) el._mdStop();
    if (!S.length) { el.innerHTML = ""; return { stop() {} }; }
    /* in the animation the first step drops in too */
    S.forEach(st => { if (!st.u) { st.u = [0, 0, 1]; const h = st.bb.hi[2] - st.bb.lo[2]; st.dist = Math.round(h + Math.max(2, h * style.gap)); } });
    const T = [];
    let t = 0;
    S.forEach(st => { T.push({ st, t0: t, t1: t + style.moveMs }); t += style.moveMs + style.pauseMs; });
    const total = t + style.holdMs;
    /* fixed frame: the finished form plus every piece at its farthest */
    const ext = [];
    S.forEach(st => { const off = st.u.map(c => c * st.dist); corners(st.bb).forEach(p => { ext.push(p); ext.push(p.map((c, i) => c + off[i])); }); });
    const fb = bounds(buffer([{ cells: S[S.length - 1].after }]), ext);
    const W0 = opt.width || el.clientWidth || 800, pad = 14;
    const sc = Math.min(style.animUnit, (W0 - pad * 2) / (fb.x1 - fb.x0), (opt.maxH || style.animMaxH) / (fb.y1 - fb.y0));
    const W = (fb.x1 - fb.x0) * sc + pad * 2, Hh = (fb.y1 - fb.y0) * sc + pad * 2, ox = pad - fb.x0 * sc, oy = pad - fb.y0 * sc;
    el.classList.add("md-anim");
    el.innerHTML = `<div class="md-stage"><svg viewBox="0 0 ${fmt(W)} ${fmt(Hh)}" width="${fmt(W)}" height="${fmt(Hh)}" role="img" aria-label="${esc(opt.label || "The structure forming, step by step")}"></svg></div>
      <div class="md-bar"><button type="button" class="md-play"></button><span class="md-track"><span class="md-fill"></span></span></div>`;
    const svg = el.querySelector("svg"), fill = el.querySelector(".md-fill"), btn = el.querySelector(".md-play");
    const cache = new Map();
    const massSVG = (cells, key) => { if (!cache.has(key)) cache.set(key, cells.size ? drawTris(buffer([{ cells }]), sc, ox, oy, style) : ""); return cache.get(key); };
    function pieceLayer(st, away) {
      const key = "p" + S.indexOf(st);
      if (!cache.has(key)) cache.set(key, drawTris(buffer([{ cells: st.piece }]), sc, ox, oy, style));
      const d = st.u.map(c => c * away), dx = (d[0] - d[1]) * C30 * sc, dy = (d[0] + d[1] - 2 * d[2]) * 0.5 * sc;
      return `<g transform="translate(${fmt(dx)} ${fmt(dy)})">${cache.get(key)}</g>`;
    }
    let lastSig = "";
    function frame(ms) {
      let cur = null;
      for (const it of T) if (ms >= it.t0) cur = it;
      fill.style.width = (Math.min(1, ms / total) * 100).toFixed(1) + "%";
      if (!cur) { if (lastSig !== "empty") { svg.innerHTML = ""; lastSig = "empty"; } return; }
      const st = cur.st, i = S.indexOf(st), p = Math.min(1, (ms - cur.t0) / (cur.t1 - cur.t0)), e = ease(p);
      if (p >= 1) {                                   /* settled: the finished state of this step */
        const sig = "done" + i;
        if (sig !== lastSig) { svg.innerHTML = massSVG(st.after, "a" + i); lastSig = sig; }
        return;
      }
      const away = st.cut ? e * st.dist : (1 - e) * st.dist;      /* distance of the piece from its place */
      const mass = st.cut ? st.after : st.before;
      const off = st.u.map(c => c * away), pb = { lo: st.bb.lo.map((c, k) => c + off[k]), hi: st.bb.hi.map((c, k) => c + off[k]) };
      const mb = mass.size ? bboxOf(mass.keys()) : null;
      const overlap = mb && [0, 1, 2].every(k => pb.lo[k] < mb.hi[k] - 1e-6 && pb.hi[k] > mb.lo[k] + 1e-6);
      if (overlap) {
        /* close to its place: step by whole cubes and solve both together, so nothing shows through */
        const n = Math.ceil(away - 1e-6), sig = i + ":" + n;
        if (sig === lastSig) return;
        lastSig = sig;
        svg.innerHTML = drawTris(buffer([{ cells: mass }, { cells: st.piece, off: st.u.map(c => c * n) }]), sc, ox, oy, style);
        return;
      }
      /* apart: the piece goes in front of or behind the mass, by the axis that separates them */
      let front = true;
      if (mb) for (let k = 0; k < 3; k++) { if (pb.lo[k] >= mb.hi[k] - 1e-6) { front = true; break; } if (pb.hi[k] <= mb.lo[k] + 1e-6) { front = false; break; } }
      const m = massSVG(mass, (st.cut ? "a" : "b") + i);
      svg.innerHTML = front ? m + pieceLayer(st, away) : pieceLayer(st, away) + m;
      lastSig = "";
    }
    const reduce = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let clock = reduce ? total - style.holdMs + 1 : 0, playing = !reduce, last = null, raf = 0, visible = true;
    function tick(ts) {
      raf = 0;
      if (!playing || !visible) { last = null; return; }
      if (last != null) clock += ts - last;
      last = ts;
      if (clock > total) clock = 0;
      frame(clock);
      raf = requestAnimationFrame(tick);
    }
    const setBtn = () => {
      btn.innerHTML = playing ? '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M2 1h2v8H2zM6 1h2v8H6z"/></svg>' : '<svg viewBox="0 0 10 10" width="10" height="10"><path d="M2 1l7 4-7 4z"/></svg>';
      btn.setAttribute("aria-label", playing ? (opt.pauseText || "Pause") : (opt.playText || "Play"));
    };
    btn.onclick = () => { playing = !playing; setBtn(); if (playing && !raf) { if (clock >= total - 1) clock = 0; raf = requestAnimationFrame(tick); } };
    setBtn(); frame(clock);
    let io = null;
    if ("IntersectionObserver" in root) {
      io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && playing && !raf) raf = requestAnimationFrame(tick); });
      io.observe(el);
    }
    if (playing) raf = requestAnimationFrame(tick);
    const ctl = { stop() { playing = false; cancelAnimationFrame(raf); if (io) io.disconnect(); }, seek(ms) { clock = ms; lastSig = ""; frame(ms); }, total };
    el._mdStop = ctl.stop;
    return ctl;
  }

  /* ---------- one still drawing of the finished form ---------- */
  function still(recipe, opt = {}) {
    const style = Object.assign({}, STYLE, opt.style || {});
    const S = prepare(recipe, style);
    if (!S.length) return "";
    const tris = buffer([{ cells: S[S.length - 1].after }]), b = bounds(tris), sc = opt.scale || 16, pad = 8;
    const W = (b.x1 - b.x0) * sc + pad * 2, Hh = (b.y1 - b.y0) * sc + pad * 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(W)} ${fmt(Hh)}" width="${fmt(W)}" height="${fmt(Hh)}">${drawTris(tris, sc, pad - b.x0 * sc, pad - b.y0 * sc, style)}</svg>`;
  }

  /* recipes are JS (helpers in scope) or plain JSON */
  function compile(src) {
    if (typeof src !== "string") return src;
    const t = src.trim();
    if (/^\{[\s\S]*\}$/.test(t)) { try { return JSON.parse(t); } catch (e) { /* not JSON: run as JS */ } }
    const names = Object.keys(H);
    return new Function(...names, '"use strict"; return (' + t + ");")(...names.map(n => H[n]));
  }

  /* default look; pages can override it */
  if (typeof document !== "undefined" && !document.getElementById("md-css")) {
    const st = document.createElement("style"); st.id = "md-css";
    st.textContent = `.md-steps{display:flex;flex-direction:column;align-items:center;gap:34px;max-width:100%}
.md-row{display:flex;align-items:flex-start;justify-content:center;max-width:100%}
.md-step{margin:0;flex:none;display:flex;flex-direction:column;align-items:center}
.md-step svg{display:block}
.md-step figcaption{font:12px/1.35 Arial,Helvetica,sans-serif;color:#444;text-align:center;width:100%;max-width:170px;margin-top:8px}
.md-arrow{flex:none;display:flex;align-items:center;justify-content:center;width:46px}
.md-anim{display:flex;flex-direction:column;align-items:center;max-width:100%}
.md-stage{max-width:100%}.md-stage svg{display:block;max-width:100%;height:auto}
.md-bar{display:flex;align-items:center;gap:14px;width:min(420px,100%);margin-top:16px}
.md-play{all:unset;cursor:pointer;width:28px;height:28px;border:1px solid #000;border-radius:50%;display:grid;place-items:center;flex:none}
.md-play:focus-visible{outline:2px solid #000;outline-offset:2px}
.md-track{flex:1;height:1px;background:#c8c8c8;position:relative}.md-fill{position:absolute;left:0;top:-1px;height:3px;background:#000;width:0}`;
    document.head.appendChild(st);
  }
  function esc(s) { return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  /* Diagram Studio saves drafts and a tuned look in this browser; pages pick them up */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage off */ } },
  };
  const saved = store.get("md-style2", null);
  if (saved) for (const k in saved) if (k in STYLE) STYLE[k] = saved[k];
  const RECIPES = (root.MemDiag && root.MemDiag.RECIPES) || {};
  const drafts = () => store.get("md-drafts2", {});
  const recipeFor = id => drafts()[id] ?? RECIPES[id];
  const isDraft = id => id in drafts();

  root.MemDiag = { STYLE, H, steps, animate, still, compile, prepare, RECIPES, recipeFor, isDraft, drafts, store };
})(typeof window !== "undefined" ? window : globalThis);
