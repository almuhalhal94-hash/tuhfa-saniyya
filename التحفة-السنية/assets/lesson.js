/* التحفة السنية — رسم الخريطة الذهنية وأزرار الإجابات والطباعة.
   الخريطة تُكتب في كل درس داخل <script type="application/json" class="map-data">
   على شكل شجرة: { "t": "العنوان", "c": [ { "t": "فرع", "c": [ { "t": "ورقة", "d": "شرح قصير" } ] } ] }
   ويمكن أن يكون "d" مصفوفة أسطر. الألوان تتوزع على الفروع تلقائيًا. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const PALETTE = ["#0a6e4b", "#b8862b", "#1f6f8b", "#8a3b5c", "#5a3e8a", "#6b7a1f", "#b4542a"];
  const LEAF_GAP = 10, GROUP_GAP = 22, COL_GAP = 46, PAD_X = 20, PAD_Y = 14, MARGIN = 16;

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function render(holder, tree) {
    const svg = el("svg", { role: "img", "aria-label": "خريطة ذهنية: " + tree.t });
    holder.appendChild(svg);
    const layer = el("g", {}, svg);

    // 1) إنشاء العقد وقياسها
    function build(node, depth, color) {
      node.depth = depth;
      node.color = color;
      const g = el("g", {}, layer);
      const sizes = [34, 25, 20, 18];
      const fs = sizes[Math.min(depth, 3)];
      const title = el("text", {
        "font-size": fs, "font-weight": 700, "text-anchor": "middle",
        fill: depth === 0 ? "#fff2c8" : depth === 1 ? "#fff" : color
      }, g);
      title.textContent = node.t;
      const details = [];
      const d = node.d ? [].concat(node.d) : [];
      d.forEach(line => {
        const t = el("text", { "font-size": 15.5, "text-anchor": "middle", fill: "#3d4a43" }, g);
        t.textContent = line;
        details.push(t);
      });
      let w = title.getBBox().width;
      details.forEach(t => (w = Math.max(w, t.getBBox().width)));
      const lineH = fs * 1.45, detH = 15.5 * 1.5;
      node.w = w + PAD_X * 2;
      node.h = lineH + details.length * detH + PAD_Y * (depth === 0 ? 2.2 : 1.1);
      node.g = g; node.title = title; node.details = details; node.lineH = lineH; node.detH = detH;
      (node.c || []).forEach((ch, i) => build(ch, depth + 1, depth === 0 ? PALETTE[i % PALETTE.length] : color));
    }
    build(tree, 0, "#053524");

    // 2) توزيع الفروع على جانبين متوازنين: الأولى يمينًا ثم البقية يسارًا
    const branches = tree.c || [];
    const weight = n => (n.c && n.c.length) ? n.c.reduce((a, c) => a + weight(c) + LEAF_GAP, -LEAF_GAP) : n.h;
    const total = branches.reduce((a, c) => a + weight(c), 0);
    let acc = 0, split = branches.length;
    for (let i = 0; i < branches.length; i++) {
      const next = acc + weight(branches[i]);
      if (i > 0 && Math.abs(next - total / 2) > Math.abs(acc - total / 2)) { split = i; break; }
      acc = next;
    }
    const sides = { R: branches.slice(0, split), L: branches.slice(split) };
    const colW = { R: [], L: [] };
    function measure(n, side) {
      n.side = side;
      colW[side][n.depth] = Math.max(colW[side][n.depth] || 0, n.w);
      (n.c || []).forEach(c => measure(c, side));
    }
    sides.R.forEach(n => measure(n, "R"));
    sides.L.forEach(n => measure(n, "L"));

    // 3) التوزيع العمودي: الأوراق تتراص، والأب في منتصف أبنائه
    let y;
    function place(n) {
      if (!n.c || !n.c.length) { n.y = y + n.h / 2; y += n.h + LEAF_GAP; return; }
      const startY = y;
      n.c.forEach(place);
      n.y = (n.c[0].y + n.c[n.c.length - 1].y) / 2;
      const top = n.y - n.h / 2;
      if (top < startY) { const dy = startY - top; shiftTree(n, dy); y += dy; }
    }
    function shiftTree(n, dy) { n.y += dy; (n.c || []).forEach(c => shiftTree(c, dy)); }
    const sideH = {};
    for (const s of ["R", "L"]) {
      y = MARGIN;
      sides[s].forEach((b, i) => { if (i) y += GROUP_GAP; place(b); });
      sideH[s] = y - LEAF_GAP;
    }
    const H = Math.max(sideH.R, sideH.L, tree.h + MARGIN) + MARGIN;
    for (const s of ["R", "L"]) {
      const dy = (H - MARGIN - sideH[s]) / 2;
      sides[s].forEach(b => shiftTree(b, dy));
    }
    tree.y = H / 2;

    // 4) الأعمدة: الجذر في الوسط، والفروع تتجه للخارج
    const extent = s => colW[s].reduce((a, w) => a + (w ? w + COL_GAP : 0), 0);
    const W = MARGIN * 2 + extent("L") + tree.w + extent("R");
    tree.x1 = MARGIN + extent("L"); tree.x2 = tree.x1 + tree.w;
    function setX(n) {
      let edge = n.side === "R" ? tree.x2 : tree.x1;
      for (let d = 1; d <= n.depth; d++) {
        const gapped = COL_GAP + (d < n.depth ? colW[n.side][d] : 0);
        edge += n.side === "R" ? gapped : -gapped;
      }
      if (n.side === "R") { n.x1 = edge; n.x2 = edge + n.w; } else { n.x2 = edge; n.x1 = edge - n.w; }
      (n.c || []).forEach(setX);
    }
    branches.forEach(setX);

    // 5) الرسم
    const edges = el("g", {}, null);
    layer.insertBefore(edges, layer.firstChild);
    (function draw(n) {
      const rect = el("rect", {
        x: n.x1, y: n.y - n.h / 2, width: n.w, height: n.h,
        rx: n.depth === 0 ? 22 : 12,
        fill: n.depth === 0 ? "#053524" : n.depth === 1 ? n.color : "#ffffff",
        stroke: n.depth === 0 ? "#e9b44c" : n.color,
        "stroke-width": n.depth === 0 ? 4 : n.depth === 1 ? 0 : 2
      });
      n.g.insertBefore(rect, n.g.firstChild);
      const cx = n.x1 + n.w / 2;
      const blockH = n.lineH + n.details.length * n.detH;
      let ty = n.y - blockH / 2 + n.lineH * 0.78;
      n.title.setAttribute("x", cx); n.title.setAttribute("y", ty);
      ty += n.lineH * 0.22;
      n.details.forEach(t => { ty += n.detH; t.setAttribute("x", cx); t.setAttribute("y", ty - n.detH * 0.28); });
      (n.c || []).forEach(ch => {
        draw(ch);
        const right = ch.side === "R";
        const sx = right ? n.x2 : n.x1, sy = n.y, ex = right ? ch.x1 : ch.x2, ey = ch.y, mx = (sx + ex) / 2;
        el("path", {
          d: `M${sx},${sy} C${mx},${sy} ${mx},${ey} ${ex},${ey}`,
          fill: "none", stroke: ch.color, "stroke-width": n.depth === 0 ? 5 : 3, "stroke-linecap": "round",
          opacity: .85
        }, edges);
      });
    })(tree);

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  }

  function init() {
    document.querySelectorAll(".mindmap").forEach(holder => {
      const data = holder.querySelector("script.map-data");
      if (data) render(holder, JSON.parse(data.textContent));
    });

    const toggle = document.querySelector("[data-toggle-answers]");
    if (toggle) toggle.addEventListener("click", () => {
      const on = document.body.classList.toggle("show-answers");
      toggle.textContent = on ? "إخفاء الإجابات" : "إظهار الإجابات";
      if (on) document.getElementById("answers").scrollIntoView({ behavior: "smooth" });
    });
    document.querySelectorAll("[data-print]").forEach(b => b.addEventListener("click", () => {
      document.body.classList.toggle("print-answers", b.dataset.print === "answers");
      window.print();
    }));
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else window.addEventListener("load", init);
})();
