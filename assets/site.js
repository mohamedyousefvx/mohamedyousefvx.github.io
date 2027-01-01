(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(any-hover: hover) and (any-pointer: fine)').matches; /* a laptop with a touch screen still has a mouse */
/* the website's words: these are the originals, data/site.json holds what the dashboard saved */
const WORDS = {"mn.close": "Close", "mn.move": "Move folders", "mn.reset": "Put them back", "mn.icons": "Folders", "mn.list": "List", "mn.done": "Done", "mn.hint": "Drag the folders where you like", "mn.open": "Press the laptop to open it", "word.edit": "EDIT", "word.motion": "MOTION", "pan.typed": "Melt the pieces into one solid logo. Surround it with a world of light.", "cut.0": "Grab the razor: cut on both sides of a boring clip.", "cut.1": "Good cut. Now the other side.", "cut.2": "Gone. Now press Join to close the gap.", "cut.3": "Smooth. One more boring clip to go.", "cut.4": "That is an edit: only the good parts stay.", "cut.join": "Join", "cut.again": "Cut it again", "ai.s0": "Story", "ai.s1": "Cutting silence", "ai.s2": "Captions", "ai.s3": "Masking", "ai.s4": "Extra shots", "ai.s5": "Final touches", "ai.saved": "Time saved", "lap.h": "What do you want to watch?", "win.back": "Back to website", "win.backs": "Back", "win.best": "Director's Cut", "win.allc": "All", "win.one": "video", "win.many": "videos", "win.more": "Show more", "ab.years": "{n}+ years", "ab.near": "Nearly {n} years", "ab.yt": "of video editing and motion design", "ab.count": "{n} projects", "ab.ct": "you can watch on this page", "or.copy": "Copy link", "or.copied": "Link copied", "or.add": "I want this style", "or.adds": "Pick", "or.added": "Picked", "or.one": "1 reference", "or.many": "{n} references", "or.send": "Send to Mohamed", "or.h": "Your references", "or.p": "Tell me what you like in each one, and I will get them as a PDF.", "or.note": "What do you like here? (optional)", "or.name": "Your name", "or.type": "What do you need?", "or.both": "Both", "or.when": "When do you need it? (optional)", "or.msg": "Anything else? (optional)", "or.make": "Make my PDF", "or.ready": "Your PDF is ready", "or.hint": "Choose how to send it. The message opens ready, with the PDF link inside.", "or.wa": "Send on WhatsApp", "or.em": "Send by email", "or.share": "Share the PDF file", "or.dl": "Download the PDF", "or.back": "Edit my references", "or.hi": "Hi Mohamed, I picked these references from your website:", "pdf.t": "References", "pdf.open": "Open this order on the website", "or.clear": "Clear all", "or.cleared": "All cleared", "or.undo": "Undo"}, say = (k, n) => String(WORDS[k] ?? '').replace('{n}', n);
/* After Effects style easing: outgoing and incoming influence, zero speed at both keys */
const bez = (x1, y1, x2, y2) => p => {
  if (p <= 0) return 0; if (p >= 1) return 1;
  let a = 0, b = 1, t = p;
  for (let i = 0; i < 22; i++) { t = (a + b) / 2; const x = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3; x < p ? a = t : b = t; }
  return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3;
};
const MAG = bez(.8, 0, .5, 1), SHARP = bez(.01, 0, 0, 1), MID = bez(.7, 0, .25, 1), SOFT = bez(.32, 0, 0, 1), SLAM = bez(1, 0, .65, 1), LINK = bez(.35, 0, .45, 1);
const key = (t, a, b, e = SOFT) => e(clamp((t - a) / (b - a)));

/* ---------- hero: raw footage to finished shot ---------- */
const LEN = 10, hero = $('.hero'), comp = $('#comp'), tl = $('.timeline'), seek = $('#seek'), tc = $('#tc'), head = $('.head'), logo = $('#logo3'), words = $('.words');
const W = Object.fromEntries($$('.word').map(w => [w.dataset.w, $$('b', w)]));
const P = Object.fromEntries($$('.panel').map(p => [p.dataset.p, p]));
const curve = $('.curve'), dot = $('.panel circle'), typed = $('.type span'), wheels = $$('.wheels i'), bars = $$('.bars i'), clips = $$('.clip'), g1 = $('.g1');
const PCS = $$('.pc').map(e => ({ e, f: $('.f', e), s: $$('.s', e), r: $('.r', e), c: $('.c', e), g: $('.y', e), x: 0, y: 0 }));
const STOPS = [0, 1.1, 3.4, 6.7, 10];
const TILT = [-7, 5, -3, 6, -5], SPIN = [360, -360, 360, -360, 360], AWAY = [-178, -74, -36, 26, 132], AWAYS = [-120, -21, -3, 57, 160]; /* where every piece waits so that none ever passes over another */
const small = () => innerWidth <= 860;
let U = 1, HW = 1, HH = 1, ox = 0, oy = 0;
const cv = $('#world'), g = cv.getContext('2d');
const DOTS = Array.from({ length: small() ? 480 : 1200 }, (_, i, n = small() ? 480 : 1200) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sx: Math.random(), sy: Math.random(), d: Math.random() }; });
{ /* a resting place on the logo for every point of light */
  const ps = $$('#my path').map(p => new Path2D(p.getAttribute('d'))); DOTS.forEach(d => { let n = 0; do { d.lx = 551 + Math.random() * 818; d.ly = 213 + Math.random() * 654; } while (n++ < 60 && !ps.some(p => g.isPointInPath(p, d.lx, d.ly))); d.lx -= 960; d.ly -= 540; });
}
const dv = $('#dust'), dg = dv.getContext('2d'), WH = { s: $$('.whole .s'), y: $('.whole .y'), g: $('.whole .g') };
/* the logo takes the room the words leave, whatever the screen and however long the text is */
function fit() {
  const w = hero.clientWidth, h = hero.clientHeight, side = w > 860 || w > h * 1.3, nav = $('.nav'), nb = nav.offsetTop + nav.offsetHeight + 14, it = $('.intro'), room = side ? 0 : Math.min(190, h * .27); let k = 1;
  hero.classList.remove('tight'); hero.style.setProperty('--hs', 1); if (it.offsetTop < nb + room) hero.classList.add('tight'); for (let i = 0; i < 9 && it.offsetTop < nb + room; i++) hero.style.setProperty('--hs', k *= .93);
  let L, X, Y;
  if (side) { const g = document.createRange(), l = hero.getBoundingClientRect().left; let r = 0; $$('h1,p,.cta', it).forEach(e => { g.selectNodeContents(e); for (const q of g.getClientRects()) if (q.width > 1) r = Math.max(r, q.right - l); }); const x0 = r + w * .02, a = w - w * .012 - x0; L = Math.max(140, Math.min(a * .92, h * .82, w * .5)); X = x0 + a / 2; Y = Math.max(h * .44, nb + L * .37); }
  else { const a = it.offsetTop - nb; L = Math.max(120, Math.min(w * .8, a / .98)); X = w / 2; Y = nb + a / 2; }
  const s = $('.stage3').style; s.left = g1.style.left = X + 'px'; s.top = g1.style.top = Y + 'px'; logo.style.setProperty('--L', L + 'px'); hero.style.setProperty('--px', X - L * .3 + 'px');
}
function size() {
  if (!hero.clientHeight) return; fit();
  HW = hero.clientWidth; HH = hero.clientHeight; U = logo.clientWidth / 818; const k = Math.min(small() ? 1.75 : 2, devicePixelRatio || 1, Math.sqrt(3.4e6 / (HW * HH))) * quality; if (SOLID?.on) SOLID.size(HW, HH, k); else { cv.width = HW * k; cv.height = HH * k; g.setTransform(k, 0, 0, k, 0, 0); dv.width = cv.width; dv.height = cv.height; dg.setTransform(k, 0, 0, k, 0, 0); }
  const s = $('.stage3'); ox = s.offsetLeft; oy = s.offsetTop;
  PCS.forEach(p => { p.x = 409 * U - (p.e.offsetLeft + p.e.offsetWidth / 2); p.y = 327 * U - (p.e.offsetTop + p.e.offsetHeight / 2); });
}
/* the logo as a real solid: five extruded shapes with true side walls, so it keeps its body from every angle. Without WebGL the stacked pictures stay in charge */
const SOLID = (() => {
  const cn = $('#solid'), gl = calm.matches ? null : cn.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); return o; }, prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `in vec3 p; in vec4 n; uniform mat4 M; uniform vec4 V; uniform vec4 R; uniform float D; out vec2 uv; out vec2 lg; out vec3 nn; flat out float kind;
    void main(){ vec4 q = M * vec4(p.xy, p.z * D, 1.); float w = 1. - q.z / 1500.; gl_Position = vec4((V.x * w + q.x) / V.z * 2. - w, w - (V.y * w + q.y) / V.w * 2., -q.z / 2400. * w, w); uv = (p.xy - R.xy) / R.zw; lg = p.xy; nn = normalize(mat3(M) * n.xyz); kind = n.w; }`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `in vec2 uv; in vec2 lg; in vec3 nn; flat in float kind; uniform sampler2D A, B, Y, W; uniform float mixAB, gold, melt, alpha; uniform int mode; out vec4 o;
    void main(){ if (mode == 1) { vec4 g = texture(A, uv); o = vec4(g.rgb * g.a, g.a) * alpha; return; }
      float lit = dot(normalize(nn), normalize(vec3(-.45, -.7, .55))); vec3 wall = mix(vec3(.43, .345, .15), vec3(.9, .745, .4), smoothstep(-.7, .9, lit));
      if (kind > 1.5) { o = vec4(wall, 1.); return; }
      if (mode == 3 && kind > .5) { o = vec4(vec3(.77, .66, .4), 1.); return; }
      vec4 y = texture(Y, uv); vec3 f = mix(vec3(.96, .82, .5), y.rgb, y.a);
      if (kind > .5) { o = vec4(f * .8, 1.); return; }
      vec4 a = texture(A, uv), b = texture(B, uv); vec4 ft = mix(a, b, mixAB); f = mix(mix(f, ft.rgb, ft.a), f, gold);
      if (mode == 3) { vec4 w = texture(W, lg / vec2(818., 654.)); o = vec4(mix(vec3(.96, .82, .5), w.rgb, w.a), 1.); return; }
      float k = 1.; if (mode == 2) { float r = distance(lg, vec2(392.6, 274.7)) / 570.; k = 1. - clamp((melt - r) / .22, 0., 1.); } o = vec4(f * k, k); }`));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null; gl.useProgram(prog);
  const at = n => gl.getUniformLocation(prog, n), u = Object.fromEntries(['M', 'V', 'R', 'D', 'A', 'B', 'Y', 'W', 'mixAB', 'gold', 'melt', 'alpha', 'mode'].map(n => [n, at(n)])), ap = gl.getAttribLocation(prog, 'p'), an = gl.getAttribLocation(prog, 'n');
  /* outline from the logo's own path data */
  const line = d => {
    const k = d.match(/[MLCZ]|-?[\d.]+/g), P = []; let i = 0, c = '', x = 0, y = 0; const put = (a, b) => { const l = P.at(-1); if (!l || Math.hypot(l[0] - a, l[1] - b) > .3) P.push([a, b]); x = a; y = b; };
    while (i < k.length) { if (/[MLCZ]/.test(k[i])) { c = k[i++]; continue; } const v = n => +k[i + n]; if (c === 'C') { const q = [x, y, v(0), v(1), v(2), v(3), v(4), v(5)]; for (let s = 1; s <= 20; s++) { const t = s / 20, m = 1 - t, a = m * m * m, b = 3 * m * m * t, e = 3 * m * t * t, f = t * t * t; put(a * q[0] + b * q[2] + e * q[4] + f * q[6], a * q[1] + b * q[3] + e * q[5] + f * q[7]); } i += 6; } else { put(v(0), v(1)); i += 2; } }
    if (Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < .3) P.pop(); const S = P.reduce((s, p, j) => { const q = P[(j + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (S < 0) P.reverse(); return P.map(p => [p[0] - 551, p[1] - 213]);
  };
  const ears = P => { const I = P.map((_, i) => i), T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let g = 0; while (I.length > 3 && g++ < 9999) { let cut = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length], A = P[a], B = P[b], C = P[c]; if (cr(A, B, C) <= 1e-6) continue; if (I.some(j => j !== a && j !== b && j !== c && cr(A, B, P[j]) >= 0 && cr(B, C, P[j]) >= 0 && cr(C, A, P[j]) >= 0)) continue; T.push(a, b, c); I.splice(i, 1); cut = true; break; } if (!cut) I.splice(0, 1); } T.push(...I); return T; };
  const mesh = v => { const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(an); gl.vertexAttribPointer(an, 4, gl.FLOAT, false, 28, 12); return { a, n: v.length / 7 }; };
  const ONE = 'M 695.8 213.7 L 688.4 213.9 L 681.1 214.4 L 673.9 215.4 L 666.8 216.6 L 659.8 218.2 L 653.0 220.2 L 646.3 222.4 L 639.8 225.0 L 633.4 227.9 L 627.2 231.1 L 621.1 234.6 L 615.3 238.3 L 609.7 242.3 L 604.2 246.6 L 599.0 251.1 L 594.0 255.9 L 589.2 260.9 L 584.7 266.1 L 580.4 271.6 L 576.4 277.2 L 572.7 283.0 L 569.2 289.1 L 566.0 295.3 L 563.1 301.7 L 560.5 308.2 L 558.3 314.9 L 556.3 321.7 L 554.7 328.7 L 553.5 335.8 L 552.5 343.0 L 552.0 350.3 L 551.8 357.7 L 551.8 817.9 L 559.2 817.7 L 566.5 817.2 L 573.7 816.2 L 580.8 815.0 L 587.8 813.4 L 594.6 811.4 L 601.3 809.2 L 607.8 806.6 L 614.2 803.7 L 620.4 800.5 L 626.5 797.0 L 632.3 793.3 L 637.9 789.3 L 643.4 785.0 L 648.6 780.5 L 653.6 775.7 L 658.4 770.7 L 662.9 765.5 L 667.2 760.0 L 671.2 754.4 L 674.9 748.6 L 678.4 742.5 L 681.6 736.3 L 684.5 729.9 L 687.1 723.4 L 689.3 716.7 L 691.3 709.9 L 692.9 702.9 L 694.1 695.8 L 695.1 688.6 L 695.6 681.3 L 695.8 673.9 L 695.8 473.5 L 701.6 481.9 L 706.1 487.6 L 710.8 493.1 L 715.8 498.3 L 721.0 503.2 L 726.4 507.9 L 732.0 512.2 L 737.8 516.2 L 743.7 519.9 L 749.8 523.3 L 756.1 526.4 L 762.4 529.2 L 768.9 531.7 L 775.5 533.8 L 782.1 535.7 L 788.9 537.2 L 795.7 538.4 L 802.5 539.3 L 809.4 539.8 L 816.3 540.0 L 823.3 539.9 L 830.2 539.5 L 837.2 538.7 L 844.1 537.5 L 850.3 536.2 L 856.5 537.5 L 863.4 538.7 L 870.4 539.5 L 877.3 539.9 L 884.3 540.0 L 891.2 539.8 L 898.1 539.3 L 904.9 538.4 L 911.7 537.2 L 918.5 535.7 L 925.1 533.8 L 931.7 531.7 L 938.2 529.2 L 944.5 526.4 L 950.8 523.3 L 956.9 519.9 L 962.8 516.2 L 968.6 512.2 L 974.2 507.9 L 979.6 503.2 L 984.8 498.3 L 989.8 493.1 L 994.5 487.6 L 999.0 481.9 L 1003.3 475.8 L 1048.6 407.9 L 1093.8 475.8 L 1098.1 481.9 L 1102.6 487.6 L 1107.3 493.1 L 1112.3 498.3 L 1117.5 503.2 L 1122.9 507.9 L 1128.5 512.2 L 1134.3 516.2 L 1140.2 519.9 L 1146.3 523.3 L 1152.6 526.4 L 1156.5 528.2 L 1114.8 691.0 L 1113.1 698.2 L 1111.9 705.5 L 1110.9 712.7 L 1110.4 719.9 L 1110.2 727.0 L 1110.4 734.1 L 1110.9 741.2 L 1111.8 748.1 L 1113.0 755.0 L 1114.6 761.8 L 1116.4 768.5 L 1118.6 775.1 L 1121.1 781.6 L 1123.9 787.9 L 1127.0 794.1 L 1130.3 800.1 L 1134.0 806.0 L 1137.9 811.7 L 1142.2 817.2 L 1146.6 822.5 L 1151.4 827.5 L 1156.3 832.4 L 1161.6 837.0 L 1167.0 841.4 L 1172.7 845.5 L 1178.6 849.4 L 1184.8 853.0 L 1191.1 856.2 L 1197.7 859.2 L 1204.4 861.9 L 1211.4 864.3 L 1218.5 866.3 L 1368.2 282.0 L 1361.0 280.3 L 1353.7 279.1 L 1346.5 278.1 L 1339.3 277.6 L 1332.2 277.4 L 1325.1 277.6 L 1318.0 278.2 L 1311.1 279.0 L 1304.2 280.2 L 1297.4 281.8 L 1290.7 283.6 L 1284.1 285.8 L 1277.6 288.3 L 1271.3 291.1 L 1265.1 294.2 L 1259.1 297.6 L 1253.2 301.2 L 1247.5 305.2 L 1242.0 309.4 L 1236.8 313.9 L 1231.7 318.6 L 1226.8 323.6 L 1222.2 328.8 L 1217.8 334.3 L 1213.7 340.0 L 1209.9 345.9 L 1206.3 352.0 L 1203.0 358.4 L 1200.0 365.0 L 1197.4 371.6 L 1169.9 330.3 L 1165.6 324.2 L 1161.1 318.5 L 1156.4 313.0 L 1151.4 307.8 L 1146.2 302.9 L 1140.8 298.2 L 1135.2 293.9 L 1129.4 289.9 L 1123.5 286.2 L 1117.4 282.8 L 1111.1 279.7 L 1104.8 276.9 L 1098.3 274.4 L 1091.7 272.3 L 1085.1 270.4 L 1078.3 268.9 L 1071.5 267.7 L 1064.7 266.9 L 1057.8 266.3 L 1050.9 266.1 L 1043.9 266.2 L 1037.0 266.7 L 1030.0 267.5 L 1023.1 268.6 L 1016.3 270.1 L 1009.4 271.9 L 1002.7 274.1 L 996.0 276.6 L 989.4 279.4 L 982.9 282.7 L 976.5 286.3 L 965.5 293.2 L 959.7 297.2 L 954.1 301.5 L 948.7 306.2 L 943.5 311.1 L 938.5 316.3 L 933.8 321.8 L 929.3 327.5 L 925.0 333.6 L 850.3 445.8'; /* the outer edge of all five shapes together */
  const build = d => {
    const P = line(d), T = ears(P), v = [], n = P.length, xs = P.map(p => p[0]), ys = P.map(p => p[1]), N = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    T.forEach(i => v.push(P[i][0], P[i][1], 0, 0, 0, 1, 0)); T.forEach(i => v.push(P[i][0], P[i][1], -1, 0, 0, -1, 1));
    const soft = (i, j) => { const a = N[i], b = N[j]; if (a[0] * b[0] + a[1] * b[1] < .85) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    P.forEach((p, i) => { const q = P[(i + 1) % n], a = soft(i, (i + n - 1) % n), b = soft(i, (i + 1) % n); [[p, a, 0], [q, b, 0], [q, b, -1], [p, a, 0], [q, b, -1], [p, a, -1]].forEach(([s, m, z]) => v.push(s[0], s[1], z, m[0], m[1], 0, 2)); });
    const x = Math.min(...xs), y = Math.min(...ys); return { ...mesh(v), face: T.length, r: [x, y, Math.max(...xs) - x, Math.max(...ys) - y] };
  }, parts = $$('#my path').map(e => build(e.getAttribute('d'))), whole = build(ONE);
  const gr = [-.1956 * 818, -.2446 * 654, 1.3912 * 818, 1.4893 * 654], quad = mesh([[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].flatMap(([a, b]) => [gr[0] + a * gr[2], gr[1] + b * gr[3], 0, 0, 0, 1, 0]));
  const tex = im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const go = () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); tick(); }; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); im.complete && im.naturalWidth ? go() : im.addEventListener('load', go, { once: true }); return t; };
  let TX = null; const load = () => TX = { p: $$('.pc').map(e => ({ r: tex($('.r', e)), c: tex($('.c', e)), y: tex($('.y', e)) })), w: tex($('.whole .y')), g: tex($('.whole .g')) };
  ['A', 'B', 'Y', 'W'].forEach((n, i) => gl.uniform1i(u[n], i)); const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  /* the points of light live in the same picture as the logo, so they can never drift away from it */
  const dp = gl.createProgram(); gl.attachShader(dp, sh(gl.VERTEX_SHADER, 'in vec4 d; uniform vec3 V; out float a; void main(){ gl_Position = vec4(d.x / V.x * 2. - 1., 1. - d.y / V.y * 2., 0., 1.); gl_PointSize = d.z * 2. * V.z + 1.; a = d.w; }')); gl.attachShader(dp, sh(gl.FRAGMENT_SHADER, 'in float a; uniform vec3 K; out vec4 o; void main(){ float r = length(gl_PointCoord - .5) * 2.; float m = (1. - smoothstep(.62, 1., r)) * a; o = vec4(K * m, m); }')); gl.linkProgram(dp);
  const dV = gl.getUniformLocation(dp, 'V'), dK = gl.getUniformLocation(dp, 'K'), da = gl.createVertexArray(), db = gl.createBuffer(), DB = new Float32Array(DOTS.length * 4), DF = new Float32Array(DOTS.length * 4); gl.bindVertexArray(da); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferData(gl.ARRAY_BUFFER, DB.byteLength, gl.DYNAMIC_DRAW); { const l = gl.getAttribLocation(dp, 'd'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); } let dk = 1;
  const fill = (t, im) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
  const me = {
    swap(i, r, c) { if (TX) { fill(TX.p[i].r, r); fill(TX.p[i].c, c); } },
    on: true, back: DB, front: DF,
    dots(a, n, col) { if (!n) return; gl.useProgram(dp); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform3f(dV, HW, HH, dk); gl.uniform3f(dK, ...col); gl.bindVertexArray(da); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, n * 4); gl.drawArrays(gl.POINTS, 0, n); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }, load, size(w, h, k) { dk = k; cn.width = w * k; cn.height = h * k; gl.viewport(0, 0, cn.width, cn.height); },
    begin(lg) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog); gl.uniform4f(u.V, ox, oy, HW, HH); gl.uniform1i(u.mode, 0); me.L = new DOMMatrix(lg); bind(3, TX.w); },
    /* from the first moment of melting there is one solid body underneath, and the five faces dissolve on top of it: no seams from any angle */
    solid() { gl.uniform1i(u.mode, 3); gl.uniformMatrix4fv(u.M, false, me.L.scale(U, U, U).translate(-409, -327, 0).toFloat32Array()); gl.uniform4f(u.R, ...whole.r); gl.uniform1f(u.D, 45); gl.bindVertexArray(whole.a); gl.drawArrays(gl.TRIANGLES, 0, whole.n); },
    part(i, css, th, o) { if (o.melt >= 1.35) return; const thaw = o.melt > 0; gl.enable(gl.DEPTH_TEST); if (!thaw) gl.disable(gl.BLEND); gl.uniform1i(u.mode, thaw ? 2 : 0); if (thaw) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } const m = parts[i], x = m.r[0] + m.r[2] / 2, y = m.r[1] + m.r[3] / 2, M = me.L.translate((x - 409) * U, (y - 327) * U).multiply(new DOMMatrix(css)).scale(U, U, U).translate(-x, -y, thaw ? .3 + i * .12 : i * .12); gl.uniformMatrix4fv(u.M, false, M.toFloat32Array()); gl.uniform4f(u.R, ...m.r); gl.uniform1f(u.D, 45 * th); gl.uniform1f(u.mixAB, o.mix); gl.uniform1f(u.gold, o.gold ? 1 : 0); gl.uniform1f(u.melt, o.melt); const t = TX.p[i]; bind(0, t.r); bind(1, t.c); bind(2, t.y); gl.bindVertexArray(m.a); gl.drawArrays(gl.TRIANGLES, 0, th > .001 && !thaw ? m.n : m.face); },
    glow(a) { if (a < .004) return; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.mode, 1); gl.uniform1f(u.alpha, a); gl.uniform4f(u.R, ...gr); gl.uniform1f(u.D, 1); gl.uniformMatrix4fv(u.M, false, me.L.scale(U, U, U).translate(-409, -327, 4).toFloat32Array()); bind(0, TX.g); gl.bindVertexArray(quad.a); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  };
  /* the merge: whole pieces flow together only where they touch. Every piece is a distance field. Where two of them face each other a small tight neck of liquid grows between them, like magnets closing; every other edge stays sharp */
  const LQ = (() => {
    const five = f => [0, 1, 2, 3, 4].map(f).join(''), pr = gl.createProgram(), pad = 64, cell = 2.5;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'in vec3 p; uniform mat4 M; uniform vec4 V; out vec2 lg; void main(){ vec4 q = M * vec4(p.xy, 0., 1.); float w = 1. - q.z / 1500.; gl_Position = vec4((V.x * w + q.x) / V.z * 2. - w, w - (V.y * w + q.y) / V.w * 2., -q.z / 2400. * w, w); lg = p.xy; }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `in vec2 lg; out vec4 o; uniform mat4 M; uniform sampler2D W, ${[0, 1, 2, 3, 4].map(i => `S${i}, Y${i}`).join(', ')}; uniform vec4 R[5], A[5]; uniform vec3 eye; uniform float k, fin, gold;
      vec2 to(int i, vec2 p){ vec2 c = R[i].xy + R[i].zw * .5, q = p - c - A[i].xy; float a = cos(A[i].z), b = sin(A[i].z); return c + vec2(a * q.x + b * q.y, a * q.y - b * q.x) / A[i].w; }
      vec3 one(sampler2D s, int i, vec2 p){ vec2 z = R[i].zw + ${pad * 2}., u = (to(i, p) - R[i].xy + ${pad}.) / z, c = clamp(u, .004, .996); vec3 v = texture(s, c).rgb; float a = cos(A[i].z), b = sin(A[i].z); return vec3((v.x + length((u - c) * z)) * A[i].w, a * v.y - b * v.z, b * v.y + a * v.z); }
      vec2 N;
      void link(inout float d, vec3 a, vec3 b){ float w = smoothstep(.55, -.45, dot(a.yz, b.yz)), K = k * w, m = max(a.x, b.x); if (K < .4) return; d = min(d, max(K, min(a.x, b.x)) - length(max(vec2(K - a.x, K - b.x), 0.))); }
      float sd(vec2 p){ vec3 ${[0, 1, 2, 3, 4].map(i => `a${i} = one(S${i}, ${i}, p)`).join(', ')}; float d = min(min(min(a0.x, a1.x), min(a2.x, a3.x)), a4.x); ${[0, 1, 2, 3].map(i => `link(d, a${i}, a${i + 1}); `).join('')} float q = min(min(min(a0.x, a1.x), min(a2.x, a3.x)), a4.x); N = ${[0, 1, 2, 3, 4].map(i => `a${i}.yz * exp((q - a${i}.x) * .22)`).join(' + ')}; return d; }
      void main(){
        vec3 ray = vec3(lg, 0.) - eye; vec2 run = ray.xy * (-45. / ray.z); float L = length(run), px = max(length(fwidth(lg)) * .75, .2), d = sd(lg); if (d > L + px * 2.) discard;
        float face = clamp(.5 - d / px, 0., 1.), wa = 0.; vec3 side = vec3(0.);
        if (face < 1.) { vec2 dr = run / max(L, 1e-4), at = N; float s = 0., best = d; for (int i = 0; i < 16; i++) { float e = sd(lg + dr * s); if (e < best) { best = e; at = N; } if (e < .12 || s >= L) break; s = min(L, s + max(e, .5)); }
          wa = clamp(.5 - best / px, 0., 1.); if (wa > 0.) { vec3 n = normalize(mat3(M) * vec3(at + 1e-5, 0.)); side = mix(vec3(.43, .345, .15), vec3(.9, .745, .4), smoothstep(-.7, .9, dot(n, normalize(vec3(-.45, -.7, .55))))); } }
        vec3 f = vec3(0.);
        if (face > 0.) { float t[5]; ${five(i => `t[${i}] = one(S${i}, ${i}, lg).x; `)} float m = min(min(min(t[0], t[1]), min(t[2], t[3])), t[4]), sum = 0., g; vec4 y;
          ${five(i => `y = texture(Y${i}, (to(${i}, lg) - R[${i}].xy) / R[${i}].zw); g = max(0., 1. - (t[${i}] - m) / (k * .4 + 3.)); g *= g; sum += g; f += g * mix(vec3(.96, .82, .5), y.rgb, y.a); `)} f /= sum; float v = clamp(lg.y / 654., 0., 1.); f = mix(f, mix(mix(vec3(1., .925, .735), vec3(.996, .882, .57), smoothstep(0., .5, v)), vec3(.935, .795, .44), smoothstep(.45, 1., v)), gold);
          vec4 w = texture(W, lg / vec2(818., 654.)); f = mix(f, mix(vec3(.96, .82, .5), w.rgb, w.a), fin); }
        float a = max(face, wa); o = vec4(mix(side, f, face) * a, a); }`));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
    const loc = n => gl.getUniformLocation(pr, n), L = Object.fromEntries(['M', 'V', 'R', 'A', 'eye', 'k', 'fin', 'gold'].map(n => [n, loc(n)])), box = gl.createVertexArray(), bb = gl.createBuffer(); gl.bindVertexArray(box); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-170, -150, 0, 990, -150, 0, 990, 810, 0, -170, -150, 0, 990, 810, 0, -170, 810, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.useProgram(pr); gl.uniform1i(loc('W'), 3); for (let i = 0; i < 5; i++) { gl.uniform1i(loc('S' + i), 4 + i); gl.uniform1i(loc('Y' + i), 9 + i); } gl.useProgram(prog);
    const S = [], ds = $$('#my path').map(e => e.getAttribute('d'));
    const field = i => { if (S[i]) return; const r = parts[i].r, P = line(ds[i]), n = P.length, w = Math.ceil((r[2] + pad * 2) / cell), h = Math.ceil((r[3] + pad * 2) / cell), sx = (r[2] + pad * 2) / w, sy = (r[3] + pad * 2) / h, D = new Float32Array(w * h * 4), E = P.map((a, j) => { const b = P[(j + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1]; return [a[0], a[1], ex, ey, 1 / (ex * ex + ey * ey), b[1]]; });
      for (let y = 0, o = 0; y < h; y++) for (let x = 0, py = r[1] - pad + (y + .5) * sy; x < w; x++, o++) { const X = r[0] - pad + (x + .5) * sx; let m = 1e9, ins = false, gx = 0, gy = 0; for (let j = 0; j < n; j++) { const e = E[j], ax = X - e[0], ay = py - e[1]; let t = (ax * e[2] + ay * e[3]) * e[4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax - e[2] * t, qy = ay - e[3] * t, q = qx * qx + qy * qy; if (q < m) { m = q; gx = qx; gy = qy; } if ((e[1] > py) !== (e[5] > py) && ax < e[2] * ay / e[3]) ins = !ins; } const l = Math.sqrt(m) || 1e-6, f = ins ? -1 : 1; D[o * 4] = f * l; D[o * 4 + 1] = f * gx / l; D[o * 4 + 2] = f * gy / l; }
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, D); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); S[i] = t; };
    const RR = new Float32Array(parts.flatMap(m => m.r)); for (let i = 0; i < 5; i++) setTimeout(() => { if (me.on) field(i); }, 700 + i * 90);
    return (A, v) => { for (let i = 0; i < 5; i++) field(i); gl.useProgram(pr); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const M = me.L.scale(U, U, U).translate(-409, -327, 0), e = M.inverse().transformPoint(new DOMPoint(0, 0, 1500));
      gl.uniformMatrix4fv(L.M, false, M.toFloat32Array()); gl.uniform4f(L.V, ox, oy, HW, HH); gl.uniform4fv(L.R, RR); gl.uniform4fv(L.A, A); gl.uniform3f(L.eye, e.x / e.w, e.y / e.w, e.z / e.w); gl.uniform1f(L.k, Math.max(v.k, .01)); gl.uniform1f(L.fin, v.fin); gl.uniform1f(L.gold, v.gold);
      bind(3, TX.w); for (let i = 0; i < 5; i++) { bind(4 + i, S[i]); bind(9 + i, TX.p[i].y); } gl.bindVertexArray(box); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); };
  })();
  me.liquid = LQ;
  cn.addEventListener('webglcontextlost', () => { me.on = false; comp.classList.remove('gl'); cn.style.display = 'none'; size(); draw(); }); comp.classList.add('gl'); return me;
})();
let quality = 1, pace = .016, paced = 0, held = false, T = 0, playing = false, last = 0, mx = 0, my = 0, cx = 0, cy = 0, sy = 0, raf = 0, seen = true, idle = 0;
function word(k, t, a, out) {
  const b = W[k], on = t > a && t < out + .5; b[0].parentNode.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
  b.forEach((c, i) => { const p = key(t, a + i * .07, a + i * .07 + 1.2, SHARP), q = key(t, out - .25 + i * .04, out + .35, SLAM); c.style.transform = `translateY(${(1 - p) * 120 - q * 120}%) rotate(${(1 - p) * 13}deg)`; });
}
function draw() {
  if (!HH) return; const t = T, s = clamp(sy / HH), live2 = Math.max(0, t - 7) + idle, sway = Math.sin(live2 * .8) * 9 * clamp(live2 / 3);
  comp.style.transform = `translateY(${s * 16}%)`; words.style.transform = `translate3d(${cx * 14}px,${cy * 9 - s * 60}px,0)`;
  word('edit', t, 1.1, 3.3); word('motion', t, 3.15, 6.4);
  /* camera on the logo: every turn is its own move, and starts while the one before is still going, so nothing ever parks */
  const ry = 20 * (1 - key(t, -.3, 2.5, SOFT)) - 24 * key(t, .9, 3.5, LINK) - 12 * key(t, 2.1, 4.7, LINK) + 40 * key(t, 3.7, 7, LINK) - 20 * key(t, 5.6, 10, LINK);
  const rx = 9 * (1 - key(t, -.3, 2.6, SOFT)) + 15 * key(t, 1.9, 4.4, LINK) - 20 * key(t, 3.9, 7.4, LINK) + 9 * key(t, 6, 10, LINK);
  const mg = key(t, 7.35, 8.65, MID), pulse = Math.sin(Math.PI * clamp((t - 7.2) / 1.7));
  const z = .93 + key(t, 0, 3.3, MID) * .1 - key(t, 2.9, 4.9, MID) * .12 + key(t, 4.5, 7, MID) * .1 + pulse * .04 + key(t, 5.7, 7.9, LINK) * .09 - key(t, 7.5, 10, LINK) * .09, RY = ry + cx * 15 + sway, RX = rx - cy * 9 + s * 24;
  const G = SOLID?.on ? SOLID : null, turn = `rotateX(${RX}deg) rotateY(${RY}deg) scale(${z})`; logo.style.transform = turn; if (G) G.begin(turn);
  const th = key(t, 2.5, 4.1, LINK), gone = clamp((mg - .42) / .3), left = 1 - gone, spread = lerp(140, 178, key(t, -.2, 3, bez(.25, 0, .5, 1))), grow = lerp(.41, .5, key(t, -.2, 3, bez(.25, 0, .5, 1)));
  /* points of light: scattered, drawn into the logo to fuse it, then thrown out as the halo */
  let nb = 0, nf = 0; if (!G) { g.clearRect(0, 0, HW, HH); dg.clearRect(0, 0, HW, HH); }
  const on = clamp((t - 6.1) / .6); g1.style.opacity = .55 + key(t, 7.4, 9.4) * .45;
  if (on > 0) {
    const R = logo.clientWidth * (small() ? .57 : .64), an = cx * .5 + idle * .09 + t * .16, ca = Math.cos(an), sa = Math.sin(an), y0 = oy, rad = Math.PI / 180, cY = Math.cos(RY * rad), sY = Math.sin(RY * rad), cX = Math.cos(RX * rad), sX = Math.sin(RX * rad);
    g.fillStyle = '#FEE08D'; dg.fillStyle = '#FFF3C9';
    for (const d of DOTS) {
      const a = key(t, 6.2 + d.d * .8, 7.6 + d.d * .75, MID), p = key(t, 7.9 + d.d * .5, 9.2 + d.d * .7, SOFT);
      const lx = d.lx * U * z, ly = d.ly * U * z, z1 = -lx * sY, yy = ly * cX - z1 * sX, zz = ly * sX + z1 * cX, pf = 1500 / (1500 - zz), X = d.x * ca - d.z * sa, Z = d.x * sa + d.z * ca, f = 1 / (1.9 - Z * .55) * 1.7, swirl = Math.sin(a * Math.PI) * 90 * (d.d - .5);
      const ax = lerp(d.sx * HW, ox + lx * cY * pf, a) + swirl, ay = lerp(d.sy * HH, y0 + yy * pf, a) - swirl * .6, x = lerp(ax, ox + X * R * f, p), y = lerp(ay, y0 + d.y * R * f, p);
      const r = lerp(lerp(1, 1.7, a), .7 + (Z + 1) * .95, p), al = on * lerp(lerp(.5, .95, a), .16 + (Z + 1) * .34, p); if (G) { const b = p > .12, A = b ? G.back : G.front, n = (b ? nb++ : nf++) * 4; A[n] = x; A[n + 1] = y; A[n + 2] = r; A[n + 3] = al; continue; } const q = p > .12 ? g : dg; q.globalAlpha = al;
      if (r < 1.1) q.fillRect(x - r, y - r, r * 2, r * 2); else { q.beginPath(); q.arc(x, y, r, 0, 6.3); q.fill(); }
    }
    if (!G) g.globalAlpha = dg.globalAlpha = 1;
  }
  if (G) G.dots(G.back, nb, [.996, .878, .553]);
  const flow = G && G.liquid && t >= 5.5 && t < 8.05, drops = flow ? new Float32Array(20) : null; if (G && (G.liquid ? t >= 8.05 : mg > 0)) G.solid();
  PCS.forEach((p, i) => {
    const inn = key(t, i * .1 - .2, 1.3 + i * .1, SHARP), c = 1.05 + i * .27, a = key(t, c, c + 1.7, bez(.08, .3, .15, 1)), q = key(t, c, c + .8, SOFT), cut = t >= c;
    /* every piece lives in its own space until all of them close like magnets */
    const e = 1 - key(t, 5.1 + Math.abs(i - 2) * .07, 6.55 + Math.abs(i - 2) * .07, MAG), sp = key(t, 2.6 + i * .07, 5.2 + i * .07, bez(.42, 0, .3, 1)) * SPIN[i], solid = Math.abs(sp) >= 90; /* the footage turns away and the logo itself turns in */
    const rawX = p.x + (i - 2) * spread * U, rawY = p.y + (i % 2 ? 26 : -18) * U + (1 - inn) * 900 * U;
    const X = lerp(rawX, e * (small() ? AWAYS : AWAY)[i] * U, a), Y = lerp(rawY, 0, a), sc = lerp(grow, 1 - e * (small() ? .44 : .4), a), rot = lerp(TILT[i] + (1 - inn) * 22, e * TILT[i] * 1.2, a);
    const pose = `translate3d(${X}px,${Y}px,0) rotateZ(${rot}deg) rotateY(${sp}deg) scale(${sc})`; p.e.style.transform = pose;
    p.f.style.visibility = q >= 1 ? 'hidden' : 'visible'; p.f.style.opacity = cut ? (1 - q) * .8 : clamp(inn * 4); p.f.style.transform = `translateY(${q * 260 * U}px) rotate(${q * TILT[i] * 2}deg)`; p.f.style.filter = cut && t < c + .1 ? 'brightness(1.8)' : 'none';
    const gr = key(t, 1.7 + i * .17, 2.5 + i * .17, SOFT); if (flow) { drops.set([X / U, Y / U, rot * Math.PI / 180, sc], i * 4); return; } if (G) { if (G.liquid && t >= 8.05) return; if (cut) G.part(i, pose, th, { mix: gr, gold: Math.abs(sp) >= 180, melt: mg * 1.35 }); return; } p.r.style.opacity = cut && gr < 1 ? 1 : 0; p.c.style.opacity = solid ? 0 : gr; p.g.style.opacity = solid ? left : 0;
    p.s.forEach((l, k) => { l.style.opacity = th > 0 && gone < 1 ? 1 : 0; l.style.transform = `translateZ(${-(10 - k) * 4.5 * U * th}px)`; });
  });
  if (flow) { const liq = key(t, 5.5, 6.1, LINK) - key(t, 6.9, 7.9, LINK); G.liquid(drops, { k: 44 * liq, gold: key(t, 5.5, 5.9, LINK), fin: key(t, 7.1, 8.03, LINK) }); }
  /* the pieces melt into one solid logo */
  if (G) G.glow(pulse * pulse * .95); else {
  WH.y.style.opacity = mg > 0 ? 1 : 0; WH.y.style.setProperty('--m', mg * 135 + '%'); WH.y.style.transform = `translateZ(${1.5 * U}px)`;
  WH.s.forEach((l, k) => { l.style.opacity = gone > 0 ? 1 : 0; l.style.transform = `translateZ(${-(10 - k) * 4.5 * U}px)`; });
  WH.g.style.opacity = pulse * pulse * .95; WH.g.style.transform = `translateZ(${4 * U}px)`; }
  if (G) G.dots(G.front, nf, [1, .953, .788]);
  /* tool panels */
  const pan = (k, a, b) => { const p = key(t, a, a + .9, SHARP), q = key(t, b - .4, b, SLAM); P[k].style.opacity = clamp(p * 3) * (1 - q); P[k].style.transform = `translate3d(${(1 - p) * 140 + cx * -14}px,${cy * -9}px,0) rotate(${(1 - p) * 9}deg)`; };
  pan('edit', 1.6, 3.5); pan('motion', 3.3, 6.4); pan('ai', 6.2, 9.2);
  wheels.forEach((w, i) => { const a = [2.4, 5.6, .5][i], r = key(t, 1.9 + i * .15, 3.3, MID) * 13; w.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)`; });
  bars.forEach((b, i) => b.style.setProperty('--b', lerp(.2, [.72, .58, .84][i], key(t, 1.9 + i * .15, 3.4, MID))));
  const cp = key(t, 3.6, 5.7, MID); curve.style.strokeDashoffset = 1 - cp;
  if (t > 3.5 && t < 7 && !small()) { const q = curve.getPointAtLength(curve.getTotalLength() * cp); dot.setAttribute('cx', q.x); dot.setAttribute('cy', q.y); }
  const PROMPT = say('pan.typed'), tx = PROMPT.slice(0, Math.round(clamp((t - 6.6) / 1.2) * PROMPT.length)); if (typed.textContent !== tx) typed.textContent = tx;
  /* timeline */
  clips.forEach((c, i) => { const f = clamp((t - STOPS[i]) / (STOPS[i + 1] - STOPS[i])); c.style.setProperty('--f', f); c.classList.toggle('done', f >= 1); c.classList.toggle('now', f > 0 && f < 1); });
  head.style.left = t / LEN * 100 + '%';
  const fr = Math.floor(t * 30); tc.textContent = `00:${String(Math.floor(fr / 30)).padStart(2, '0')}:${String(fr % 30).padStart(2, '0')}`;
  if (document.activeElement !== seek || playing) seek.value = t / LEN * 1000;
}
function setPlay(v) { playing = v; tl.classList.toggle('playing', v); $('#play').setAttribute('aria-label', v ? 'Pause' : 'Play'); if (v) { last = 0; idle = 0; } tick(); }
function tick() { if (!raf) raf = requestAnimationFrame(loop); }
function loop(now) {
  raf = 0; if (!seen) { last = 0; return; }
  const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
  if (playing) { T = Math.min(LEN, T + dt); if (T >= LEN) { setPlay(false); setTimeout(prep, 400); } } else if (T >= LEN && !calm.matches) idle += dt; else idle = 0;
  cx = lerp(cx, mx, .08); cy = lerp(cy, my, .08); draw();
  if (playing || (T >= LEN && !calm.matches) || Math.abs(cx - mx) + Math.abs(cy - my) > .003) tick(); else last = 0;
  /* a slow graphics card gets a lighter picture instead of a stutter */
  if (dt) { pace = pace * .94 + dt * .06; if (++paced > 45 && pace > .024 && quality > .5) { quality *= .8; paced = 0; size(); draw(); } }
}
seek.addEventListener('input', () => { setPlay(false); T = seek.value / 1000 * LEN; idle = 0; tick(); });
$('#play').addEventListener('click', () => { if (!playing && T >= LEN) T = 0; setPlay(!playing); });
if (fine && !calm.matches) addEventListener('pointermove', e => { if (!seen || e.pointerType === 'touch') return; mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; tick(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) tick(); }, { rootMargin: '-110px 0px 0px 0px' }).observe(hero);
addEventListener('scroll', () => { sy = calm.matches ? 0 : scrollY; if (seen) tick(); }, { passive: true });
addEventListener('resize', () => { size(); draw(); });
SOLID?.load(); size();
if (calm.matches) { T = LEN; draw(); }
else { draw(); Promise.race([Promise.all($$(SOLID?.on ? '.pc .f,.pc .r,.pc .c,.pc .y,.whole .y,.whole .g' : '.pc .f').map(p => p.decode ? p.decode().catch(() => {}) : 0)).then(() => openingReady), new Promise(r => setTimeout(r, 2500))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (!held) setPlay(true); }))); }

/* ---------- nav ---------- */
const links = () => $$('.nav nav a').filter(a => a.offsetWidth), pill = $('.pill');
const mark = a => { if (!a || !a.offsetWidth) a = links()[0]; if (!a) return; $$('.nav nav a').forEach(x => { x.classList.toggle('on', x === a); x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); }); pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`; };
const spy = () => { const all = links(); if (!all.length) return; let cur = all[0]; all.forEach(a => { const s = $(a.getAttribute('href')); if (s && !s.hidden && s.getBoundingClientRect().top < innerHeight * .45) cur = a; }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = all.at(-1); if (!cur.classList.contains('on')) mark(cur); };
mark(links()[0]); addEventListener('scroll', spy, { passive: true }); addEventListener('resize', () => mark($('.nav nav .on')));
document.fonts && document.fonts.ready.then(() => mark($('.nav nav .on')));

/* ---------- glow ---------- */
addEventListener('pointerdown', e => {
  if (calm.matches) return;
  const b = el('i', 'burst'); if (e.target.closest && e.target.closest('footer')) b.classList.add('dk');
  b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px'; ($('#player').open ? $('#player') : $('#order')?.open ? $('#order') : document.body).append(b); setTimeout(() => b.remove(), 850);
});
const cur = $('.cur');
if (fine && !calm.matches) {
  const cg = $('.cursorglow'), lens = $('.lens'), tip = $('.tip'); let x = 0, y = 0, lx = 0, ly = 0, id = 0, first = true;
  const put = (e, a, b) => e.style.transform = `translate(${a}px,${b}px)`;
  const go = () => { id = 0; lx = lerp(lx, x, .3); ly = lerp(ly, y, .3); put(lens, lx, ly); if (Math.abs(lx - x) + Math.abs(ly - y) > .2) id = requestAnimationFrame(go); };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; if (first) { first = false; lx = x; ly = y; document.documentElement.classList.add('hascur'); }
    cur.style.opacity = cg.style.opacity = 1; put(tip, x, y); put(cg, x, y); if (!id) id = requestAnimationFrame(go);
    const q = s => e.target.closest && e.target.closest(s), f = q('footer'); cur.dataset.s = q('.card') ? 'play' : q('.rz') ? 'cut' : q('input[type=range],.edit') ? 'drag' : q('a,button') ? (f || q('.cta,[aria-pressed=true],#play') ? 'dark' : 'over') : f ? 'ink' : '';
  }, { passive: true });
  addEventListener('pointerdown', () => cur.classList.add('down')); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => cur.classList.remove('down')));
  document.documentElement.addEventListener('mouseleave', () => cur.style.opacity = cg.style.opacity = 0);
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seenit'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.rv').forEach(e => io.observe(e));

/* ---------- skill demos ---------- */
/* a tiny edit: cut around the boring clips, watch them drop, close the gap */
{
  const box = $('#cutg'), strip = $('.strip', box), mon = $('.mon', box), hint = $('#cuthint'), again = $('.again', box);
  const ART = {
    build: 'M8 42l14-14M22 28a9 9 0 0 1 11-12l-6 6 3 5 5 3 6-6a9 9 0 0 1-12 11L15 49a5 5 0 0 1-7-7zM40 46h16M44 38h12M48 30h8',
    pad: 'M32 8c8 7 9 18 6 30H26c-3-12-2-23 6-30zM32 20a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM26 30l-7 8v6l8-4M38 30l7 8v6l-8-4M14 54h36M22 54v-6M42 54v-6',
    zzz: 'M12 38h14L12 54h14M28 24h12L28 38h12M44 10h10L44 22h10',
    fly: 'M50 10c-12 0-21 6-27 16l13 13C46 33 52 23 50 10zM39 21a3 3 0 1 0 1 1M23 26l-9 1-5 7 10 1M36 39l-1 9-7 6-1-10M20 40c-6 1-8 6-9 13 7-1 12-3 13-9',
    um: 'M10 14h44v28H30L19 52V42h-9zM22 28h.1M32 28h.1M42 28h.1',
    moon: 'M8 52c10-9 38-9 48 0M32 45V12M32 12l18 6-18 7M16 26h.1M22 12h.1M52 34h.1M12 38h.1M18 50h4M42 49h4'
  };
  const FILM = [['build'], ['pad'], ['zzz', 1], ['fly'], ['um', 1], ['moon']], NS = 'http://www.w3.org/2000/svg';
  const art = k => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 64 64'); s.style.strokeWidth = 3; p.setAttribute('d', ART[k]); s.append(p); return s; };
  let C, run = 0; const frame = k => mon.replaceChildren(art(k));
  function start() {
    cancelAnimationFrame(run); mon.classList.remove('done'); again.hidden = true; hint.textContent = say('cut.0'); frame('build');
    C = FILM.map(([k, bad], i) => { const e = el('div', 'tl' + (bad ? ' bad' : '')); e.append(art(k)); e.addEventListener('pointerenter', () => { if (!run) frame(k); }); if (i) { const r = el('button', 'rz' + (i === 2 ? ' tip1' : '')); r.type = 'button'; r.setAttribute('aria-label', `Cut between clip ${i} and clip ${i + 1}`); r.addEventListener('click', () => slice(i)); e.append(r); } return { k, bad, e, cut: !i }; });
    strip.replaceChildren(...C.map(c => c.e)); run = 0;
  }
  function slice(i) {
    const c = C[i]; if (c.cut) return; c.cut = true; $('.rz', c.e).remove(); c.e.classList.add('cl'); C[i - 1].e.classList.add('cr'); $$('.tip1', strip).forEach(x => x.classList.remove('tip1'));
    let fell = false; C.forEach((b, j) => { if (b.bad && !b.gone && b.cut && C[j + 1].cut) { b.gone = fell = true; b.e.classList.add('gone'); const n = el('button', 'jn', say('cut.join')); n.type = 'button'; n.setAttribute('aria-label', 'Close the gap'); n.addEventListener('click', () => { n.remove(); b.shut = true; b.e.classList.add('shut'); C[j - 1].e.classList.remove('cr'); C[j + 1].e.classList.remove('cl'); next(); }); b.e.append(n); } });
    hint.textContent = say(fell ? 'cut.2' : 'cut.1');
  }
  function next() {
    if (C.some(c => c.bad && !c.shut)) { hint.textContent = say('cut.3'); const w = C.findIndex(c => c.bad && !c.gone); if (w > 0 && !C[w].cut) $('.rz', C[w].e).classList.add('tip1'); return; }
    hint.textContent = say('cut.4'); $$('.rz', strip).forEach(r => r.remove()); const good = C.filter(c => !c.bad), ph = el('i', 'ph'); let t0 = 0, was = -1; strip.append(ph); mon.classList.add('done');
    const play = n => { if (!t0) t0 = n + 700; const p = clamp((n - t0) / 3200), i = Math.min(good.length - 1, Math.floor(p * good.length)); if (n > t0 && i !== was) { was = i; frame(good[i].k); } ph.style.left = p * 100 + '%'; if (p < 1) run = requestAnimationFrame(play); else { ph.remove(); again.hidden = false; } };
    run = requestAnimationFrame(play);
  }
  again.addEventListener('click', start); start(); addEventListener('words', () => { if (!run && C.every((c, i) => !i || !c.cut)) start(); });
}
/* the same edit, with and without AI: only the slow steps shrink */
{
  const STEPS = [['Story', 15, 15], ['Cutting silence', 16, 3, 1], ['Captions', 18, 3, 1], ['Masking', 21, 5, 1], ['Extra shots', 19, 6, 1], ['Final touches', 11, 11]];
  const box = $('#fast'), rg = $('input', box), bs = $$('#ideas button'), end = STEPS.reduce((a, s) => a + s[2], 0); let v = 0, id = 0, used = false;
  const rows = STEPS.map(s => { const r = el('div', 'rw' + (s[3] ? ' ai' : '')), u = el('u'); u.append(el('i')); r.append(el('span', '', s[0]), u); $('.rows', box).append(r); return r; });
  const show = () => { let x = 0; rows.forEach((r, i) => { const w = lerp(STEPS[i][1], STEPS[i][2], v); r.style.setProperty('--l', x + '%'); r.style.setProperty('--w', `calc(${w}% - 3px)`); r.style.setProperty('--k', v); x += w; }); box.style.setProperty('--e', x + '%'); box.style.setProperty('--k', clamp((v - .45) / .4)); rg.value = v * 100; rg.setAttribute('aria-valuetext', `${Math.round(v * 100)}% AI help`); bs.forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === (v > .5 ? 100 : 0))); };
  const to = g => { cancelAnimationFrame(id); if (calm.matches) { v = g; return show(); } const a = v, t0 = performance.now(), f = n => { const p = clamp((n - t0) / 1500); v = lerp(a, g, MID(p)); show(); if (p < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); };
  const at = e => { const r = $('.lane', box).getBoundingClientRect(); used = true; cancelAnimationFrame(id); v = clamp(1 - ((e.clientX - r.left) / r.width * 100 - end) / (100 - end)); show(); };
  let dn = false; rg.addEventListener('pointerdown', e => { dn = true; at(e); }); rg.addEventListener('pointermove', e => { if (dn) at(e); }); ['pointerup', 'pointercancel'].forEach(n => rg.addEventListener(n, () => { dn = false; show(); }));
  rg.addEventListener('input', () => { if (dn) return show(); used = true; v = rg.value / 100; show(); });
  bs.forEach(b => b.addEventListener('click', () => { used = true; to(b.dataset.v / 100); }));
  addEventListener('words', () => rows.forEach((r, i) => r.firstChild.textContent = say('ai.s' + i)));
  show(); const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); setTimeout(() => { if (!used) to(1); }, 700); } }, { threshold: .5 }); o.observe(box);
}
{
  const svg = $('.edit'), pts = { p1: [.8, 0], p2: [.2, 1] }, X = v => 60 + v * 480, Y = v => 260 - v * 220;
  let ease, vis = false, rid = 0, start = 0; const mover = $('#mover'), gh = $('#ghosts');
  const dots = Array.from({ length: 25 }, () => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 4); c.setAttribute('cy', 235); gh.append(c); return c; });
  const upd = () => {
    const [a, b] = pts.p1, [c, d] = pts.p2; ease = bez(a, b, c, d);
    $('#cv').setAttribute('d', `M60 260C${X(a)} ${Y(b)} ${X(c)} ${Y(d)} 540 40`); $('#h1').setAttribute('d', `M60 260L${X(a)} ${Y(b)}`); $('#h2').setAttribute('d', `M540 40L${X(c)} ${Y(d)}`);
    for (const k in pts) { const n = $('#' + k); n.setAttribute('cx', X(pts[k][0])); n.setAttribute('cy', Y(pts[k][1])); n.setAttribute('aria-valuenow', Math.round(pts[k][0] * 100)); }
    dots.forEach((n, i) => n.setAttribute('cx', 60 + ease(i / 24) * 480)); if (calm.matches) mover.setAttribute('transform', 'translate(540 130)');
  };
  const run = now => { rid = 0; if (!vis) return; if (!start) start = now; const c = ((now - start) / 1000) % 3.6, p = c < 1.8 ? ease(clamp(c / 1.4)) : 1 - ease(clamp((c - 1.8) / 1.4)); mover.setAttribute('transform', `translate(${60 + p * 480} 130) rotate(${p * 360})`); rid = requestAnimationFrame(run); };
  let drag = null;
  const at = e => { const m = svg.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [clamp((q.x - 60) / 480), clamp((260 - q.y) / 220, -.12, 1.12)]; };
  svg.addEventListener('pointerdown', e => { const q = at(e), d = k => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]); drag = d('p1') < d('p2') ? 'p1' : 'p2'; svg.setPointerCapture(e.pointerId); pts[drag] = q; upd(); });
  svg.addEventListener('pointermove', e => { if (drag) { pts[drag] = at(e); upd(); } });
  ['pointerup', 'pointercancel'].forEach(n => svg.addEventListener(n, () => drag = null));
  ['p1', 'p2'].forEach(k => $('#' + k).addEventListener('keydown', e => { const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key]; if (!d) return; e.preventDefault(); pts[k] = [clamp(pts[k][0] + d[0]), clamp(pts[k][1] + d[1])]; upd(); }));
  upd(); if (!calm.matches) new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !rid) rid = requestAnimationFrame(run); }).observe($('#graph'));
}

/* ---------- content ---------- */
const RATIO = { vertical: 9 / 16, wide: 16 / 9, square: 1 };
const safeUrl = u => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : '#'; } catch { return '#'; } };
const thumbs = p => { const y = n => `https://i.ytimg.com/vi/${encodeURIComponent(p.youtube)}/${n}.jpg`; return [p.thumb, ...(p.format === 'wide' ? ['maxresdefault'] : ['oardefault', 'maxresdefault']).map(y), y('hqdefault')].filter(Boolean); };
let cors = false; /* YouTube does not let websites read its pictures */
function picture(p) {
  const i = el('img'); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; const list = thumbs(p); let n = 0;
  const next = () => { if (n >= list.length) return i.remove(); const u = list[n++]; if (cors && /^https/.test(u)) i.crossOrigin = 'anonymous'; else i.removeAttribute('crossorigin'); i.src = u; };
  i.addEventListener('error', () => { if (i.crossOrigin !== null && n) { n--; const was = cors; cors = false; next(); cors = was; i.addEventListener('load', () => { if (i.crossOrigin === null) cors = false; }, { once: true }); return; } next(); }); i.addEventListener('load', () => { if (i.naturalWidth <= 120) next(); }); next(); return i;
}
let still = false; /* rebuilt by a resize: no entrance */
const BEST0 = '1cbTfmaClNM,SJXk4T8e3BE,cXQw1fm4q4k,dhMqki8jFhQ,Tu4_A2wopR4,NszzKQ-rObI,KIhPuBRUa28,2BjAethdaac,HFLxbfY4I5M,vN5LNhzC-u0,A12uZT_Ho3Q,uDUuwNYxqDk'.split(','); /* the middle folder: the best of both, in the order chosen in the dashboard */
const picks = () => { const all = pub(); return (D.best || BEST0).map(id => all.find(p => p.id === id)).filter(Boolean); }, nameOf = k => k === 'best' ? say('win.best') : D.sections[k]?.label || '';
let hop = null; /* moves the visitor from one folder to another; set by the laptop */
let D, sec = 'best', cat = 'all', shown = 0; const STEP = () => small() ? 10 : 16;
const pub = () => D.projects.filter(p => p.status !== 'draft');
const hit = () => (sec === 'best' ? picks() : pub().filter(p => p.section === sec)).filter(p => (cat === 'all' || p.category === cat));
const catName = p => (D.sections[p.section]?.categories.find(c => c.id === p.category) || {}).label || '';
const btn = (label, on, fn) => { const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', on); b.addEventListener('click', () => { tapped = b; fn(); }); return b; };
let tapped = null; /* the word that was pressed: its videos come out of it */
const pressedWord = () => tapped?.isConnected && tapped.closest('#chips') && $('#drawer').classList.contains('open') ? tapped : $('#tabs [aria-pressed=true]');
function filters() {
  const all = pub(), box = $('#tabs'), tabs = Object.keys(D.sections).flatMap((k, i) => i ? [k] : [k, 'best']).filter(k => k === 'best' ? picks().length : all.some(p => p.section === k)).map(k => [k, nameOf(k)]);
  if (!box.children.length) { box.append(el('i', 'thumb'), ...tabs.map(([k, l]) => { const b = btn(l, false, () => { if (sec === k || hop?.(k)) return; sec = k; cat = 'all'; filters(); swap(); }); b.dataset.k = k; return b; })); document.fonts && document.fonts.ready.then(slide); }
  $$('button', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === sec)); slide();
  const cs = D.sections[sec] ? D.sections[sec].categories.filter(c => all.some(p => p.section === sec && p.category === c.id)) : [], open = cs.length > 1, ch = $('#chips');
  if (open && ch.dataset.k !== sec) { ch.dataset.k = sec; ch.replaceChildren(...[{ id: 'all', label: say('win.allc') }, ...cs].map((c, i) => { const b = btn(c.label, false, () => { if (cat === c.id) return; cat = c.id; filters(); swap(); }); b.dataset.c = c.id; b.style.setProperty('--i', i); return b; })); }
  $$('button', ch).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cat)); $('#drawer').classList.toggle('open', open); ch.inert = !open; titled();
}
const titled = () => { const n = hit().length; $('.wt').textContent = `${nameOf(sec)}, ${n} ${say(n === 1 ? 'win.one' : 'win.many')}`; };
/* the glass thumb stretches toward the new tab, then its tail catches up */
let tabX = 0;
function slide() { const box = $('#tabs'), b = $('[aria-pressed=true]', box); if (!b) return; box.classList.toggle('back', b.offsetLeft < tabX); tabX = b.offsetLeft; box.style.setProperty('--tl', b.offsetLeft + 'px'); box.style.setProperty('--tr', box.clientWidth - b.offsetLeft - b.offsetWidth + 'px'); }
addEventListener('resize', () => D && slide());
let sw = 0;
function swap() { const g = $('#grid'); clearTimeout(sw); if (calm.matches) return grid(); g.style.minHeight = g.offsetHeight + 'px'; g.classList.add('bye'); sw = setTimeout(() => { g.classList.remove('bye'); $('#wbody').scrollTo({ top: 0 }); $('#os').classList.remove('still'); hold.clear(); burst = pressedWord(); burstEnd = performance.now() + 900; grid(); setTimeout(() => g.style.minHeight = '', 60); }, 220); }
let cols = [], cn = 0;
const count = () => innerWidth <= 860 ? 2 : innerWidth <= 1180 ? 3 : 4;
function grid(keep) { cn = count(); const g = $('#grid'); cols = Array.from({ length: cn }, () => ({ e: el('div', 'col'), h: 0 })); g.replaceChildren(...cols.map(c => c.e)); const n = keep ? shown : STEP(); shown = 0; add(n); }
function add(n) {
  const list = hit(), part = list.slice(shown, shown + n);
  part.forEach((p, i) => { const c = cols.reduce((a, b) => b.h < a.h - .01 ? b : a), r = RATIO[p.format] || RATIO.vertical, vr = r > 1 ? 4 / 3 : r; const k = card(p, i, vr); k.p = p; const cell = el('div', 'cell'); cell.append(k, ORD.acts(p)); c.e.append(cell); c.h += 1 / vr + .06; });
  shown += part.length; $('#more').hidden = shown >= list.length;
  seatCards();
}
/* genie: a picture is pulled out of a small opening, squeezed through a neck, then spreads into its place, the way a Mac window comes back from the Dock.
   The graphics card bends one sheet per picture; pictures it is not allowed to read are drawn in strips instead */
const DPR = () => Math.min(devicePixelRatio || 1, small() ? 1.75 : 2);
const makeGenie = () => {
  const cv = $('#genie'), jobs = new Set(), LEAD = bez(.5, 0, .2, 1), TAIL = bez(.55, 0, .12, 1), ss = v => v * v * (3 - 2 * v), gl = calm.matches ? null : cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); let id = 0, k = 1, VW = 0, VH = 0, on = !!gl, u, aniso, me_n = 0, cf = null, c = null;
  const ROWS = 72;
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, `in vec2 p; uniform vec4 S; uniform vec4 G; uniform vec2 T; uniform vec2 V; out vec2 uv; void main(){ float y = mix(G.x, G.y, p.y), q = clamp((y - G.z) / (G.w - G.z), 0., 1.); q = q * q * (3. - 2. * q); float l = mix(S.x - S.z * .5, T.x, q), r = mix(S.x + S.z * .5, T.y, q); uv = p; gl_Position = vec4(mix(l, r, p.x) / V.x * 2. - 1., 1. - y / V.y * 2., 0., 1.); }`));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `in vec2 uv; uniform sampler2D I; uniform float A, D; uniform vec4 P, R; out vec4 o;
      /* P: width, height, corner, glass left (0 to 1) of a page that grows out of its folder; R: width of its yellow rim */
      void main(){ if (P.x < .5) { vec2 m = min(uv, 1. - uv) / max(fwidth(uv), vec2(1e-5)) + .5; o = texture(I, uv) * A * clamp(min(m.x, m.y), 0., 1.); return; } vec2 q = (uv - .5) * P.xy, e = abs(q) - P.xy * .5 + P.z; float s = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - P.z, g = P.w, edge = clamp(.5 - s * D, 0., 1.);
        vec4 t = texture(I, uv); vec3 yel = vec3(.996, .871, .518), c = mix(yel * .5, t.rgb, 1.) + yel * .6 * (1. - t.a) * g; float a = mix(t.a, 1., g); c = mix(c, yel, .24 * g * a);
        float w = dot(uv, vec2(.62, .38)) * 1.; c = mix(c, vec3(a), g * (w < .27 ? mix(.42, .08, w / .27) : .08 * max(0., 1. - (w - .27) / .14))); float rim = clamp((s + R.x) * D + .5, 0., 1.) * .92 * min(1., g * 1.6); c = mix(c, vec3(.996, .894, .62), rim); a = mix(a, 1., rim); o = vec4(c, a) * edge * A; }`)); gl.linkProgram(p); on = gl.getProgramParameter(p, gl.LINK_STATUS);
    if (on) {
      gl.useProgram(p); u = Object.fromEntries(['S', 'G', 'T', 'V', 'A', 'P', 'R', 'D'].map(n => [n, gl.getUniformLocation(p, n)])); const v = [], C = 6; for (let r = 0; r < ROWS; r++) for (let n = 0; n < C; n++) { const a = n / C, b = (n + 1) / C, d = r / ROWS, e = (r + 1) / ROWS; v.push(a, d, b, d, b, e, a, d, b, e, a, e); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); const at = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); aniso = gl.getExtension('EXT_texture_filter_anisotropic'); me_n = v.length / 2;
    }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); on = false; jobs.forEach(j => j.tex = null); });
  }
  const flat = () => { if (!cf) { cf = el('canvas'); cf.className = 'genie'; cf.setAttribute('aria-hidden', true); cv.after(cf); c = cf.getContext('2d'); } };
  /* hands the picture to the graphics card ahead of time, so the first frame has nothing left to do */
  const load = j => { if (!on) return flat(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, j.bmp); } catch { gl.deleteTexture(t); return flat(); } gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); j.tex = t; };
  const drop = j => { jobs.delete(j); if (j.tex && on) gl.deleteTexture(j.tex); j.tex = null; };
  const size = () => { k = DPR(); VW = cv.clientWidth; VH = cv.clientHeight; const w = Math.round(VW * k), h = Math.round(VH * k); [cv, cf].forEach(e => { if (e && (e.width !== w || e.height !== h)) { e.width = w; e.height = h; } }); };
  /* a page on its way between its small card in the folder and the whole screen: it only grows, nothing bends, and the yellow glass leaves it on the way */
  const GROW = bez(.6, 0, .14, 1);
  function leaf(j, u1, a) {
    const A = j.card(), B = j.to(), e = GROW(u1), w = A.width * Math.pow(B.width / A.width, e), m = (w - A.width) / (B.width - A.width), h = lerp(A.height, B.height, m), x = lerp(A.left, B.left, m), y = lerp(A.top, B.top, m) - Math.sin(Math.PI * clamp(e * 1.15)) * A.height * .18, g = 1 - ss(clamp((u1 - .12) / .66)), un = A.width / j.unit(), r = lerp(un * .9, j.r, m), rim = un * .3 * (w / A.width) * (1 - m * .9), rest = u1 >= .999, px = v => Math.round(v * k) / k;
    if (j.tex && on) { gl.disable(gl.SCISSOR_TEST); gl.bindTexture(gl.TEXTURE_2D, j.tex); const X = rest ? px(B.left) : x, Y = rest ? px(B.top) : y, W = rest ? j.bmp.width / k : w, H = rest ? j.bmp.height / k : h; gl.uniform4f(u.S, X, Y, W, 0); gl.uniform4f(u.G, Y, Y + H, Y - 2, Y - 1); gl.uniform2f(u.T, X, X + W); gl.uniform2f(u.V, VW, VH); gl.uniform1f(u.A, a); gl.uniform1f(u.D, k); gl.uniform4f(u.P, rest ? 0 : W, H, r, g); gl.uniform4f(u.R, rim, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, me_n); gl.uniform4f(u.P, 0, 0, 0, 0); return; }
    c.save(); c.globalAlpha = a; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); c.drawImage(j.bmp, x, y, w, h); if (g > 0) { c.fillStyle = `rgba(254,222,132,${.3 * g})`; c.fillRect(x, y, w, h); c.strokeStyle = `rgba(254,228,158,${.9 * g})`; c.lineWidth = rim * 2; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); } c.restore();
  }
  function draw(j, u1, a) {
    if (j.card) return leaf(j, u1, a);
    /* up: pulled out through the open top of a folder, head first, then its foot leaves the folder and spreads. over: a window opens over its own source: its foot drops first, then its narrow top rises and widens */
    const S = j.from(), T = j.to(), up = j.up, over = !up && S.y > T.top + 40, bot = up ? lerp(S.y, T.bottom, TAIL(clamp((u1 - .26) / .74))) : lerp(S.y, T.bottom, LEAD(clamp(u1 / (over ? .6 : .72)))), top = up ? lerp(S.y, T.top, LEAD(clamp(u1 / .6))) : lerp(S.y, T.top, TAIL(clamp((u1 - .26) / .74))), open = Math.max(1, T.height * .8 * (1 - ss(clamp((u1 - .34) / .62)))), neck = up ? bot - open : over ? top + open : Math.max(S.y + 1, lerp(T.top + Math.min(T.height, VH * .55) * .6, T.top, ss(clamp((u1 - .3) / .6)))), H = bot - top, base = up ? bot : over ? top : S.y; if (H < 1) return;
    const al = clamp(u1 / .06) * a, q = j.clip && j.clip(), done = up || over ? open <= 1 : top >= neck - .5;
    if (j.tex && on) {
      if (q) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(q.left * k), Math.floor((VH - q.bottom) * k), Math.ceil(q.width * k), Math.ceil(q.height * k)); } else gl.disable(gl.SCISSOR_TEST);
      gl.bindTexture(gl.TEXTURE_2D, j.tex); gl.uniform4f(u.S, S.x, S.y, S.w, 0); const px = v => Math.round(v * k) / k, rest = done && u1 >= .999, x0 = rest ? px(T.left) : T.left, yt = rest ? px(top) : top; gl.uniform4f(u.G, yt, rest ? yt + j.bmp.height / k : bot, done ? top - 2 : base, done ? top - 1 : neck); gl.uniform2f(u.T, x0, rest ? x0 + j.bmp.width / k : T.right); gl.uniform2f(u.V, VW, VH); gl.uniform1f(u.A, al); gl.drawArrays(gl.TRIANGLES, 0, me_n); return;
    }
    const at = y => { const q = ss(clamp((y - base) / (neck - base))); return [lerp(S.x - S.w / 2, T.left, q), lerp(S.x + S.w / 2, T.right, q)]; }, y0 = Math.max(0, top), y1 = Math.min(VH, bot), step = small() ? 4 : 2.5; if (y1 <= y0) return;
    const L = [], R = []; for (let y = y0; ; y = Math.min(y1, y + 8)) { const e = at(y); L.push([e[0], y]); R.push([e[1], y]); if (y >= y1) break; }
    c.save(); if (q) { c.beginPath(); c.rect(q.left, q.top, q.width, q.height); c.clip(); } c.globalAlpha = al; c.beginPath(); L.forEach(p => c.lineTo(p[0], p[1])); R.reverse().forEach(p => c.lineTo(p[0], p[1])); c.clip();
    const bw = j.bmp.width, bh = j.bmp.height; if (done) c.drawImage(j.bmp, T.left, top, T.width, H);
    else for (let y = y0; y < y1; y += step) { const e = at(y + step / 2), sy = (y - top) / H * bh, d = Math.min(step + .7, bot - y); if (d <= 0) break; c.drawImage(j.bmp, 0, sy, bw, Math.min(bh - sy, d / H * bh), e[0] - 1, y, e[1] - e[0] + 2, d); }
    c.restore();
  }
  const run = n => {
    id = 0; size(); if (on) { gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } if (c) { c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, VW, VH); }
    jobs.forEach(j => { if (!j.t0) j.t0 = n; const wait = j.soft || 0, el0 = n - j.t0; if (el0 < wait) { if (j.live && !j.live()) return drop(j); return draw(j, j.card && !j.back ? 0 : 1, ss(el0 / wait)); } if (j.off) { j.off(); j.off = null; } if (j.park) { j.t0 = n - wait; return draw(j, 1, 1); } /* its picture melts over the real thing before it moves */ const u1 = Math.min(1, (el0 - wait) / j.ms); if (j.live && !j.live()) return drop(j); if (j.out) { const a = 1 - (n - j.out) / (j.back ? 240 : 280); if (a <= 0 || (j.back && !j.card)) return drop(j); draw(j, j.back ? 0 : 1, a * a * (3 - 2 * a)); return; } draw(j, j.back ? 1 - u1 : u1, 1); if (j.near && u1 > .7) { j.near(); j.near = null; } if (u1 >= 1) { j.out = n; j.done(); } });
    if (jobs.size) id = requestAnimationFrame(run); else { cv.style.display = 'none'; if (cf) cf.style.display = 'none'; }
  };
  const go = j => { if (!j.tex) go.ready(j); jobs.add(j); cv.style.display = ''; if (cf) cf.style.display = ''; if (!id) id = requestAnimationFrame(run); };
  go.ready = j => { load(j); return j; }; go.free = j => { if (!jobs.has(j)) drop(j); }; return go;
};
let lamp = null; const genie = j => (lamp ||= makeGenie())(j); genie.ready = j => (lamp ||= makeGenie()).ready(j);
let PK = 9; /* lets the small pages in the folders be drawn small */
const paper = (w, h) => { const k = Math.min(DPR(), PK), e = document.createElement('canvas'); e.width = Math.max(1, Math.round(w * k)); e.height = Math.max(1, Math.round(h * k)); const c = e.getContext('2d'); c.scale(k, k); return [e, c]; };
/* writes an element's text exactly where the browser put it, line by line */
function ink(c, root, ox, oy, col) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), g = document.createRange(); let n;
  while (n = w.nextNode()) {
    const p = n.parentElement, s = getComputedStyle(p); if (!n.data.trim() || s.display === 'none' || p.classList.contains('lit2')) continue; const box = p.offsetWidth ? p.getBoundingClientRect().width / p.offsetWidth : 1, lines = [];
    for (const m of n.data.matchAll(/\S+/g)) { g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const r = g.getBoundingClientRect(), l = lines.at(-1); if (l && Math.abs(l.y - r.top) < r.height * .5) { l.t += ' ' + m[0]; l.x = Math.min(l.x, r.left); } else lines.push({ t: m[0], x: r.left, y: r.top }); }
    c.font = `${s.fontWeight} ${parseFloat(s.fontSize) * box}px ${s.fontFamily}`; c.letterSpacing = s.letterSpacing === 'normal' ? '0px' : parseFloat(s.letterSpacing) * box + 'px'; c.direction = s.direction; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col || (s.color === 'rgba(0, 0, 0, 0)' ? '#fffdf6' : s.color);
    lines.forEach(l => c.fillText(l.t, l.x - ox, l.y - oy + c.measureText('M').fontBoundingBoxAscent));
  }
  c.letterSpacing = '0px';
}
/* the finished cover as one picture, title included, so nothing pops in after it lands */
function shot(b) {
  const q = b.getBoundingClientRect(), w = q.width, h = q.height, im = $('img', b), [e, c] = paper(w, h); c.beginPath(); c.roundRect(0, 0, w, h, parseFloat(getComputedStyle(b).borderRadius) || 28); c.clip(); c.fillStyle = '#123b45'; c.fillRect(0, 0, w, h);
  if (im && im.complete && im.naturalWidth) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), W = im.naturalWidth * s, H = im.naturalHeight * s; c.drawImage(im, (w - W) / 2, (h - H) / 2, W, H); }
  const g = c.createLinearGradient(0, h, 0, 0); [[0, '9,38,46,.97'], [.2, '12,46,55,.86'], [.42, '15,52,61,.5'], [.66, '15,52,61,.12'], [.82, '15,52,61,0']].forEach(([p, a]) => g.addColorStop(p, `rgba(${a})`)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const u = $('.cap u', b).getBoundingClientRect(); c.globalAlpha = .7; c.fillStyle = '#FEE08D'; c.fillRect(u.left - q.left, u.top - q.top, u.width, u.height); c.globalAlpha = 1; ink(c, $('.cap', b), q.left, q.top); const a = b.parentNode && $('.acts', b.parentNode); if (a) ORD.ink(c, a, q.left, q.top); return e;
}
const hold = new Set(); let ready = false, burst = null, burstEnd = 0;
const mouth = (e, w = .5, y = .55) => () => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * y, w: r.width * w }; };
/* the open top of a folder: just above its front panel, where the three videos peek out */
const slot = e => { const f = $('.fi', e); if (!f) return mouth(e, .45); return () => { const r = f.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .3, w: r.width * .84 }; }; };
const inView = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
const land = b => b.classList.remove('wait', 'off');
const flight = b => {
  const near = () => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - 90, w: r.width * .16 }; }, e = burst, tab = performance.now() < burstEnd && inView(e), out = mouth(e || b, .7, .94);
  return { bmp: shot(b), from: tab ? out : near, to: () => b.getBoundingClientRect(), clip: () => $('#wbody').getBoundingClientRect(), ms: tab ? 860 : 720, live: () => b.isConnected && !b.cut, done: () => land(b) };
};
/* Everything heavy about the videos that are about to come out (reading the picture, drawing the cover, handing it to the graphics card) is done here, while nothing moves. After that a flight is only a few numbers per frame */
let primed = [], primes = 0;
async function prime(cards) {
  const me = ++primes; primed.forEach(b => { if (b.job) { lamp?.free(b.job); b.job = null; } }); primed = cards; burst = pressedWord(); burstEnd = performance.now() + 4000;
  await Promise.race([Promise.all(cards.map(b => { const im = $('img', b); if (!im) return 0; im.loading = 'eager'; return im.decode().catch(() => 0); })), new Promise(r => setTimeout(r, 450))]);
  for (const b of cards) { if (me !== primes || !b.isConnected) return; const im = $('img', b); if (im && !(im.complete && im.naturalWidth)) continue; b.job = genie.ready(flight(b)); await new Promise(r => requestAnimationFrame(r)); }
}
const rows = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.top - q.top > 40 ? 1 : q.top - p.top > 40 ? -1 : p.left - q.left; }, GAP = 85;
function openUp(b) {
  if (!b.classList.contains('wait') || b.busy || !ready || !$('.win').matches('.up,.pre')) return; b.busy = true; b.classList.remove('off'); const im = $('img', b); if (im) im.loading = 'eager';
  const go = () => { if (!b.isConnected) return; const j = b.job || flight(b); b.job = null; genie(j); };
  if (!im || (im.complete && im.naturalWidth)) go(); else { let ok = 0; const once = () => { if (!ok) { ok = 1; go(); } }; im.addEventListener('load', once, { once: true }); setTimeout(once, 900); }
}
/* only what is on the screen when a word is pressed comes out of it. Everything further down is already in its place, with its picture loaded, so scrolling never meets an empty spot */
const eager = () => { const w = window.requestIdleCallback || (f => setTimeout(f, 50)), q = $$('#grid img').filter(i => i.loading !== 'eager'), next = () => { q.splice(0, 2).forEach(i => i.loading = 'eager'); if (q.length) w(next); }; w(next); };
async function seatCards() {
  if (!ready) return; const v = $('#wbody').getBoundingClientRect(), live = performance.now() < burstEnd, go = []; hold.forEach(b => { const r = b.getBoundingClientRect(); live && r.top < v.bottom && r.bottom > v.top ? go.push(b) : land(b); }); hold.clear(); if (!go.length) return eager(); const e = burst; go.sort(rows);
  await prime(go); if (!e) go.forEach(b => { if (b.job) b.job.from = () => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - 90, w: r.width * .16 }; }; }); go.forEach((b, i) => setTimeout(() => openUp(b), i * GAP)); setTimeout(eager, go.length * GAP + 1000);
}

/* the laptop is the way into the work: it turns around once, asks the visitor to pick a folder, then the camera goes through its screen */
{
  const scene = $('.lapscene'), lap = $('#lap'), spin = $('.spin', lap), scr = $('.scr', lap), ui = $('.desk', scene), os = $('#os'), win = $('.win', os), body = $('#wbody'), bar = $('#tabs'), folds = $$('.fold', ui), marks = $$('.mk', scr), lid = $('.lid', lap);
  const A = 'rotateX(-7deg) rotateY(-168deg)', B = 'rotateX(-11deg) rotateY(0deg)', PUSH = bez(.62, 0, .16, 1), wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  let turning = false, started = false, usable = false, vis = false, id = 0, last = 0, clock = 0, hx = 0, hy = 0, tx = 0, ty = 0, state = 'out', cam = null, from = null, pushed = false;
  const tell = () => $$('.clock').forEach(e => e.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })); tell(); setInterval(tell, 20000);
  /* The desktop is its own flat sheet, not a part of the 3D laptop: the same turns are written on it, so it lies exactly on the screen and the browser never has to rebuild it while the laptop moves */
  let LW = 1, LH = 1, LB = 0, K = 1, shut = 0; /* 1: the lid is down */ const rad = flat => ({ y: Math.sin(clock * 1.2) * 4 * (1 - flat) - LH * .2 * shut, rx: -hy * 2.5 * (1 - flat) + 7 * flat, ry: hx * 6 * (1 - flat), lid: lerp(-13 + 17 * flat, -90, shut), sx: -11, sy: 0, z: 1 });
  const lapT = v => `translateY(${v.y}px) rotateX(${v.rx}deg) rotateY(${v.ry}deg)`, hinge = v => `rotateX(${v.lid}deg)`, spinT = v => `rotateX(${v.sx}deg) rotateY(${v.sy}deg)`;
  const deskT = v => { const x = LW / 2, b = LB; return `translate(${x}px,${LH / 2}px) scale(${v.z}) ${lapT(v)} translate(0px,${LH * .1}px) ${spinT(v)} translate(0px,${LH * .4}px) ${hinge(v)} translate3d(${b - x}px,${b - LH}px,${LW * .017 * .32 + .05}px) scale(${K})`; };
  const wear = v => { lap.style.transform = lapT(v); ui.style.transform = deskT(v); }, pose = (flat = 0) => wear(rad(flat));
  const run = n => { id = 0; if (ui.classList.contains('moving')) { last = 0; id = requestAnimationFrame(run); return; } if (!vis || state !== 'out' || !fine || turning || !started) { last = 0; if (state === 'out' && started && !turning) pose(); return; } clock += last ? Math.min(.05, (n - last) / 1000) : 0; last = n; hx = lerp(hx, tx, .07); hy = lerp(hy, ty, .07); pose(); id = requestAnimationFrame(run); };
  const wake = () => { if (vis && !id && !calm.matches) id = requestAnimationFrame(run); };
  function play() {
    started = true; const T = 1500, N = 120, S1 = bez(.55, 0, .12, 1), S2 = bez(.32, 0, 0, 1), F = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = S1(clamp(t * T / 1350)); return { ...rad(0), y: 0, rx: 0, ry: 0, sx: lerp(-7, -11, a), sy: lerp(-168, 0, a), z: lerp(.86, 1, S2(t)) }; }); turning = true; clock = hx = hy = 0;
    const go = [spin.animate(F.map(v => ({ transform: spinT(v) })), T), lap.animate(F.map(v => ({ transform: lapT(v), scale: v.z })), T), ui.animate(F.map(v => ({ transform: deskT(v), opacity: v.sy < -84 ? 0 : 1 })), T)]; ui.style.opacity = 1; spin.style.transform = B; lap.style.scale = 1; pose(); Promise.all(go.map(a => a.finished)).then(() => { turning = false; wake(); });
    arrive(700);
    $('.dock', ui).animate([{ transform: 'translateY(35%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 700, easing: 'cubic-bezier(.32,0,0,1)', fill: 'backwards' });
    setTimeout(() => { usable = true; ui.classList.add('ask'); }, 1250);
  }
  /* the folders come in slowly: the big one first, then its two branches */
  const arrive = (d = 0) => { const o = { duration: 1400, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }; folds.forEach(f => f.animate([{ opacity: 0, scale: .9, transform: `translateY(${f.offsetWidth * .16}px)` }, { opacity: 1, offset: .6 }, { opacity: 1, scale: 1, transform: 'none' }], { ...o, delay: d + { best: 0, video: 260, motion: 400 }[f.dataset.go] })); $('.tree', ui).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1100, delay: d + 420, easing: 'ease-in-out', fill: 'backwards' }); setTimeout(() => ui.classList.add('set'), d + 1900); };
  const still = () => { started = usable = true; spin.style.transform = B; lap.style.scale = ui.style.opacity = 1; pose(); ui.classList.add('ask', 'set'); };

  /* There is one desktop only. It is built at full-screen size and shrunk into the laptop; opening a folder just brings the camera up to it, so there is never a second picture to swap in */
  let BW = 1, BH = 1, OX = 0, OY = 0;
  const fitDesk = b => {
    const r = scr.clientWidth / scr.clientHeight, w = innerWidth + 2, h = innerHeight + 2; BW = Math.max(w, h * r); BH = BW / r; OX = (BW - innerWidth) / 2; OY = (BH - innerHeight) / 2;
    if (BW > w * 1.4 && b?.classList.contains('fold')) { const f = $('.fi', b); OX = clamp(((b.offsetLeft - b.offsetWidth / 2 + f.offsetLeft + f.offsetWidth / 2) / ui.offsetWidth) * BW - w / 2, 1, BW - w); }
  };
  const build = () => {
    fitDesk(); const C = getComputedStyle(scr), sw = parseFloat(C.width) - 2 * scr.clientLeft, sh = parseFloat(C.height) - 2 * scr.clientTop, d = devicePixelRatio || 1; if (!sw) return; const W = Math.ceil(Math.max(sw, Math.min(BW * 1.004, sw * (d >= 2 ? 3.2 : 2), 4096 / d))), k = sw / W;
    ui.style.width = W + 'px'; ui.style.height = sh / k + 'px'; const L = getComputedStyle(lap); LW = parseFloat(L.width); LH = parseFloat(L.height); LB = scr.clientLeft; K = k; ui.style.setProperty('--u', LW / 100 / k + 'px'); if (started && !turning && state === 'out') pose();
  };
  build(); addEventListener('resize', build);

  /* the window sits on whole screen pixels, also when Windows is scaled to 125%, so nothing shifts when its moving picture is replaced by the real one */
  const seat = () => { const sh = $('.winsh', os), all = [win, sh].filter(Boolean), d = devicePixelRatio || 1, px = v => Math.round(v * d) / d; all.forEach(e => e.style.inset = ''); const s = getComputedStyle(win), W = os.clientWidth, H = os.clientHeight, l = px(parseFloat(s.left)), t = px(parseFloat(s.top)), r = px(W - parseFloat(s.right)), b = px(H - parseFloat(s.bottom)); all.forEach(e => e.style.inset = `${t}px ${W - r}px ${H - b}px ${l}px`); };
  /* The camera move is worked out once, before it starts; then every frame only puts the next ready position on. Nothing is measured, laid out or painted again while it runs, so it cannot shake or stutter */
  const corners = o => marks.map(m => { const r = m.getBoundingClientRect(); return [r.left - o.left, r.top - o.top]; });
  const center = q => { const X = q.map(p => p[0]), Y = q.map(p => p[1]); return { x: (Math.min(...X) + Math.max(...X)) / 2, y: (Math.min(...Y) + Math.max(...Y)) / 2, w: Math.max(...X) - Math.min(...X) }; };
  const aim = () => {
    fitDesk(from); const was = scene.style.transform; scene.style.transform = 'none'; const o = scene.getBoundingClientRect(), at = e => { const v = rad(e); wear(v); lid.style.transform = hinge(v); return center(corners(o)); }, a = at(0), b = at(1); scene.style.transform = was; return { o, a, b, S: BW / b.w };
  };
  const shot3 = u => {
    const e = PUSH(u), s = Math.pow(cam.S, e), k = (s - 1) / (cam.S - 1), lx = lerp(cam.a.x, cam.b.x, e), ly = lerp(cam.a.y, cam.b.y, e), x = lerp(cam.o.left + cam.a.x, BW / 2 - OX, k) - lx * s, y = lerp(cam.o.top + cam.a.y, BH / 2 - OY, k) - ly * s;
    return { x: x - cam.o.left, y: y - cam.o.top, s, scene: `translate(${x - cam.o.left}px,${y - cam.o.top}px) scale(${s})`, v: rad(e) }; /* the lid straightens on its hinge, so the screen faces the camera and the keyboard stays below it */
  };
  const hold3 = u => { const f = shot3(u); scene.style.transform = f.scene; wear(f.v); lid.style.transform = hinge(f.v); };
  const travel = (a, b, ms) => new Promise(ok => {
    const n = Math.round(ms / 4), F = Array.from({ length: n + 1 }, (_, i) => { const f = shot3(lerp(a, b, i / n)); return [f.scene, lapT(f.v), deskT(f.v), hinge(f.v)]; }), E = [scene, lap, ui, lid]; let t0 = 0;
    const step = t => { if (!t0) t0 = t; const k = Math.min(n, Math.round((t - t0) / ms * n)), f = F[k]; E.forEach((e, i) => e.style.transform = f[i]); k < n ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step);
  });

  /* a picture of the open window, for the genie */
  function winShot() {
    const o = win.getBoundingClientRect(), v = body.getBoundingClientRect(), [e, c] = paper(o.width, o.height), box = (r, fill, line) => { c.beginPath(); c.roundRect(r.left - o.left + (line ? .5 : 0), r.top - o.top + (line ? .5 : 0), r.width - (line ? 1 : 0), r.height - (line ? 1 : 0), 99); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.stroke(); } }, text = (b, col) => ink(c, b, o.left, o.top, col);
    c.beginPath(); c.roundRect(0, 0, o.width, o.height, parseFloat(getComputedStyle(win).borderRadius)); c.clip(); const g = c.createLinearGradient(0, 0, 0, o.height); g.addColorStop(0, '#174b57'); g.addColorStop(1, '#0f3843'); c.fillStyle = g; c.fillRect(0, 0, o.width, o.height); c.fillStyle = '#1c515d'; c.fillRect(0, 0, o.width, v.top - o.top);
    $$('.dots i', win).forEach(i => box(i.getBoundingClientRect(), getComputedStyle(i).backgroundColor)); { const t = $('.wt', win), r = t.getBoundingClientRect(); c.save(); c.beginPath(); c.rect(r.left - o.left, 0, r.width, 80); c.clip(); text(t); c.restore(); } box($('.leave', win).getBoundingClientRect(), '#FEE08D'); text($('.leave', win));
    c.save(); c.beginPath(); c.rect(0, v.top - o.top, o.width, v.height); c.clip(); box(bar.getBoundingClientRect(), 'rgba(255,255,255,.1)', 'rgba(255,247,224,.28)'); box($('.thumb', bar).getBoundingClientRect(), '#FEE7A3');
    const chips = $('#drawer').classList.contains('open') ? $$('#chips button') : []; chips.forEach(b => box(b.getBoundingClientRect(), b.getAttribute('aria-pressed') === 'true' ? '#FEE08D' : 'rgba(255,255,255,.1)', 'rgba(255,247,224,.2)')); [...$$('button', bar), ...chips].forEach(b => text(b, b.getAttribute('aria-pressed') === 'true' ? '#0F343D' : '#FFF7E0'));
    $$('.card:not(.wait)', body).forEach(b => { const r = b.getBoundingClientRect(); if (r.top < v.bottom && r.bottom > v.top) c.drawImage(shot(b), r.left - o.left, r.top - o.top, r.width, r.height); }); c.restore(); return e;
  }
  /* the front page of each folder is the folder's real page, drawn small while nobody is waiting for it. It is drawn again after a change in the dashboard or in the size of the window */
  const shape = () => { const a = win.offsetWidth / Math.max(1, win.offsetHeight), h = a >= 1 ? 12.2 / a : 10.6; ui.style.setProperty('--pw', (a >= 1 ? 12.2 : 10.6 * a).toFixed(3)); ui.style.setProperty('--ph', h.toFixed(3)); };
  let mini = 0; const calmly = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 500 }) : setTimeout(r, 60));
  const minis = async () => {
    const me = ++mini, ok = () => me === mini && state === 'out' && D; shape(); await calmly();
    for (const f of folds) {
      const k = f.dataset.go; if (!ok() || !win.offsetWidth || !win.offsetHeight) return; if (k === 'best' && !picks().length) continue; os.classList.add('snap', 'still'); fill(k); await calmly(); if (!ok()) return; PK = clamp(f.offsetWidth * 1.15 * DPR() / win.offsetWidth, .25, 1); let e; try { e = winShot(); } finally { PK = 9; } const c = $('canvas', f); c.width = e.width; c.height = e.height; c.getContext('2d').drawImage(e, 0, 0); $('.pg', f).classList.add('on'); await calmly();
    }
    if (ok()) os.classList.remove('snap', 'still');
  };
  let miniT = 0; const remini = ms => { clearTimeout(miniT); miniT = setTimeout(minis, ms); }; shape(); addEventListener('resize', () => { shape(); if (prepped) remini(500); }); addEventListener('pages', () => remini(60));
  const pageOf = f => $('.pg', f), leafOf = (f, o) => ({ ...o, card: () => pageOf(f).getBoundingClientRect(), unit: () => parseFloat(ui.style.getPropertyValue('--pw')), to: rectW, r: parseFloat(getComputedStyle(win).borderRadius) || 24 });
  const onScreen = () => { const v = body.getBoundingClientRect(); return $$('.card', body).filter(b => { const r = b.getBoundingClientRect(); return r.top < v.bottom && r.bottom > v.top; }); };
  const hush = on => { [...document.body.children].forEach(e => { if (e !== os && e !== $('#genie') && e !== cur && e !== ORD.tray && e.tagName !== 'DIALOG' && e.tagName !== 'SCRIPT') e.inert = on; }); os.inert = !on; };

  const fill = k => { sec = k; cat = 'all'; tapped = null; hold.clear(); filters(); grid(); body.scrollTop = 0; slide(); titled(); void os.offsetHeight; const see = new Set(onScreen()); hold.forEach(c => { if (!see.has(c)) land(c); }); hold.clear(); see.forEach(c => { const i = $('img', c); if (i) i.loading = 'eager'; }); };
  const pictures = async n => { for (let i = 0; i < n && onScreen().some(c => { const m = $('img', c); return m && !m.complete; }); i++) await wait(40); };
  /* the page opens empty, then its videos pour out of the name of the folder, one after the other */
  const pour = () => { ready = true; const all = $$('.card.wait', body); if (calm.matches) { all.forEach(land); return; } burst = pressedWord(); burstEnd = performance.now() + 1600; all.sort(rows).forEach((c, i) => setTimeout(() => openUp(c), i * GAP)); };
  let resting = 0; const settle = () => $$('.card.wait', body).forEach(c => { c.cut = true; land(c); });
  const show = () => { win.classList.remove('pre'); win.classList.add('up'); if (!ready) pour(); os.inert = false; setTimeout(() => { state = 'in'; if (backed) return leave(); rest(); }, 320); };
  /* the page behind is switched off, and the other pictures are fetched, only once the last video has landed */
  const rest = async () => { const me = ++resting; while ($('.card.wait', body)) { await wait(120); if (me !== resting || state !== 'in') return; } await wait(300); if (me !== resting || state !== 'in') return; os.classList.remove('snap'); hush(true); if (!os.contains(document.activeElement)) body.focus({ preventScroll: true }); eager(); };
  const rectW = () => win.getBoundingClientRect();
  async function enter(b) {
    if (!usable || state !== 'out' || !D || ui.classList.contains('moving')) return; menu(); prep(); state = 'busy'; backed = false; from = b; const k = b.dataset.go;
    os.classList.add('snap', 'on', 'still'); seat(); ready = false; fill(k);
    document.documentElement.classList.add('inos'); try { history.pushState({ os: 1 }, ''); pushed = true; } catch { pushed = false; }
    if (calm.matches) { cam = aim(); hold3(1); return show(); }
    b.classList.add('open'); ui.classList.add('hush'); const t0 = performance.now();
    win.classList.add('pre'); cam = aim(); hold3(0); await wait(30); await pictures(10);
    const sheet = genie.ready(leafOf(b, { bmp: winShot(), soft: 110, ms: 900, off: () => b.classList.add('away'), near: pour, done: show })); await prime(onScreen().sort(rows)); await frame(); const go = travel(0, 1, 1100); await wait(Math.max(160, 430 - (performance.now() - t0))); ui.classList.add('busy'); genie(sheet); await go;
  }
  /* from folder to folder: the window goes back into its folder, the camera glides across the desktop, and the next window comes out of its own folder. Everything heavy happens in the short moment when the picture of the old window covers the screen and nothing moves */
  const glideTo = (a, b, ms) => new Promise(ok => {
    const mid = e => { const r = $('.fi', e).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, A = mid(a), p = shot3(1), o = cam.o; from = b; cam = aim(); hold3(1); const B = mid(b), q = shot3(1); scene.style.transform = p.scene;
    const E = bez(.62, 0, .2, 1), n = Math.round(ms / 4), F = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = E(t), z = 1 + .085 * Math.sin(Math.PI * e), s = lerp(p.s, q.s, e), cx = lerp(A[0], B[0], e) - o.left, cy = lerp(A[1], B[1], e) - o.top; return `translate(${cx + (lerp(p.x, q.x, e) - cx) * z}px,${cy + (lerp(p.y, q.y, e) - cy) * z}px) scale(${s * z})`; }); let t0 = 0;
    const step = t => { if (!t0) t0 = t; const k = Math.min(n, Math.round((t - t0) / ms * n)); scene.style.transform = F[k]; k < n ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step);
  });
  hop = k => { const b = $(`.fold[data-go="${k}"]`, ui); if (state === 'busy') return true; if (state !== 'in' || calm.matches || !b || !from?.classList.contains('fold')) { if (b && state === 'in') { from = b; cam = aim(); hold3(1); } return false; } move(from, b, k); return true; };
  async function move(a, b, k) {
    state = 'busy'; backed = false; settle(); ready = false; $$('#tabs button').forEach(t => t.setAttribute('aria-pressed', t.dataset.k === k)); $('#tabs').classList.add('go'); slide(); await wait(325);
    const away = genie.ready(leafOf(a, { bmp: winShot(), back: true, soft: 120, park: true, ms: 620, done: () => a.classList.remove('away', 'open') })); a.classList.add('open', 'away'); genie(away); await wait(150);
    win.classList.remove('up'); win.classList.add('pre'); os.classList.add('snap', 'still'); fill(k); $('#tabs').classList.remove('go'); await pictures(6); const next = genie.ready(leafOf(b, { bmp: winShot(), soft: 110, ms: 900, off: () => b.classList.add('away'), near: pour, done: show })); await prime(onScreen().sort(rows)); await frame(); away.park = false;
    await wait(430); const go = glideTo(a, b, 700); await wait(200); b.classList.add('open'); await wait(250); genie(next); await go;
  }
  async function leave() {
    if (state !== 'in') return; state = 'busy'; settle(); os.classList.remove('snap'); ready = false; const end = () => { os.classList.remove('on'); ui.classList.remove('hush', 'busy'); scene.style.transform = lid.style.transform = ''; pose(); document.documentElement.classList.remove('inos'); hush(false); state = 'out'; from && from.classList.remove('open', 'away');  from && from.focus({ preventScroll: true }); wake(); };
    if (calm.matches) { win.classList.remove('up'); return end(); }
    const bmp = winShot(); cam = aim(); hold3(1); if (from) from.classList.add('open', 'away'); const sheet = genie.ready(from ? leafOf(from, { bmp, back: true, soft: 130, ms: 700, done: () => from.classList.remove('away', 'open') }) : { bmp, back: true, soft: 130, up: true, from: slot(ui), to: rectW, ms: 620, done: () => {} }); await frame(); genie(sheet); setTimeout(() => win.classList.remove('up'), 150);
    await wait(440); ui.classList.remove('busy'); await travel(1, 0, 1000); end();
  }
  /* ---------- File, Edit and View ---------- */
  const drop = $('.drop', ui), menus = $$('.mi', ui), done = $('.mdone', ui), em = $('.hello em', ui), tree = $('.tree', ui), wakeup = el('button', 'wakeup'); wakeup.type = 'button'; wakeup.hidden = true; scene.append(wakeup); folds.forEach(f => f.append(el('span', 'fc')));
  let P = {}; const spot = () => 'my-desk' + (small() ? '-s' : ''), saved = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
  function menu(b) {
    const again = !b || b.getAttribute('aria-expanded') === 'true', was = menus.some(m => m.getAttribute('aria-expanded') === 'true'); menus.forEach(m => m.setAttribute('aria-expanded', m === b && !again)); if (again) { drop.classList.remove('in'); drop.inert = true; return; }
    const list = ui.classList.contains('list'), item = (k, fn, on) => { const i = el('button', '', say('mn.' + k)); i.type = 'button'; i.setAttribute('role', on === undefined ? 'menuitem' : 'menuitemradio'); if (on !== undefined) i.setAttribute('aria-checked', on); i.addEventListener('click', () => { menu(); fn(); }); return i; };
    drop.replaceChildren(...{ file: () => [item('close', () => lids(1))], edit: () => [item('move', () => moving(true)), ...(Object.keys(P).length ? [item('reset', home)] : [])], view: () => [item('icons', () => look(false), !list), item('list', () => look(true), list)] }[b.dataset.m]());
    drop.inert = false; drop.style.left = b.offsetLeft + 'px'; if (!was) { drop.classList.remove('in'); void drop.offsetWidth; } drop.classList.add('in'); if (b.matches(':focus-visible')) $('button', drop).focus();
  }
  drop.inert = true; menus.forEach(b => { b.addEventListener('click', () => { if (usable && state === 'out') { if (ui.classList.contains('moving')) moving(false); menu(b); } }); b.addEventListener('pointerenter', () => { if (fine && drop.classList.contains('in') && b.getAttribute('aria-expanded') !== 'true') menu(b); }); });
  addEventListener('pointerdown', e => { if (drop.classList.contains('in') && !e.target.closest('.drop,.mi')) menu(); });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (drop.classList.contains('in')) { const b = menus.find(m => m.getAttribute('aria-expanded') === 'true'); menu(); b.focus(); } else if (ui.classList.contains('moving')) moving(false); });

  /* where a folder stands, counted in the small units of the desktop from its middle */
  const at = f => { const s = getComputedStyle(f), n = k => parseFloat(s.getPropertyValue(k)) || 0, k = n('--f'); return { bx: n('--bx'), by: n('--y'), x: n('--bx') + n('--dx'), y: n('--y') + n('--dy'), w: 18 * k, h: 13.5 * k }; };
  const branches = () => {
    $('.to', tree)?.remove(); const own = Object.keys(P).length > 0; tree.classList.toggle('own', own); if (!own) return; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), add = (t, o) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); Object.entries(o).forEach(a => e.setAttribute(...a)); g.append(e); }; g.setAttribute('class', 'to');
    const A = at(folds.find(f => f.dataset.go === 'best')), cy = A.y + A.h * .4;
    folds.filter(f => f.dataset.go !== 'best').forEach(f => { const B = at(f), s = B.x < A.x ? -1 : 1, x0 = A.x + s * (A.w / 2 + .7), far = (B.x - x0) * s, top = B.y + 1.5; let d;
      if (far > 3 && top - cy > 3) { const r = Math.min(6.5, far, top - cy); d = `M${x0} ${cy}H${B.x - s * r}Q${B.x} ${cy} ${B.x} ${cy + r}V${top}`; }
      else if (far > B.w / 2 + 1) { const x1 = B.x - s * (B.w / 2 + .5), y1 = B.y + B.h * .45, m = (x0 + x1) / 2; d = `M${x0} ${cy}C${m} ${cy} ${m} ${y1} ${x1} ${y1}`; }
      else if (B.y > A.y) { const x1 = B.x + s * (B.w / 2 + .5), y1 = B.y + B.h * .45, o = Math.max(x0 * s, x1 * s) + 5; d = `M${x0} ${cy}C${o * s} ${cy} ${o * s} ${y1} ${x1} ${y1}`; }
      else return; add('path', { d }); add('circle', { cx: x0 + s * (far > 5 ? 2.6 : 0), cy, r: small() ? .7 : .55 }); });
    tree.append(g);
  };
  const place = () => { P = saved(spot()) || {}; folds.forEach(f => { const p = P[f.dataset.go]; f.style.setProperty('--dx', p ? p[0] : 0); f.style.setProperty('--dy', p ? p[1] : 0); }); branches(); };
  const put = (f, dx, dy) => { const a = at(f), x = clamp(a.bx + dx, -48 + a.w / 2, 48 - a.w / 2), y = clamp(a.by + dy, small() ? 18.8 : 16.6, (small() ? 37.5 : 45.5) - a.h); P[f.dataset.go] = [+(x - a.bx).toFixed(2), +(y - a.by).toFixed(2)]; f.style.setProperty('--dx', P[f.dataset.go][0]); f.style.setProperty('--dy', P[f.dataset.go][1]); branches(); };
  const moving = on => { if (on && ui.classList.contains('list')) look(false); ui.classList.toggle('moving', on); done.hidden = !on; em.textContent = say(on ? 'mn.hint' : 'lap.p'); fitNames(); if (on) done.focus({ preventScroll: true }); else { save(spot(), P); wake(); } };
  const home = () => { ui.classList.add('homing'); P = {}; save(spot(), P); folds.forEach(f => { f.style.setProperty('--dx', 0); f.style.setProperty('--dy', 0); }); branches(); if (!calm.matches) tree.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], 1100); setTimeout(() => ui.classList.remove('homing'), 850); };
  done.addEventListener('click', () => moving(false));
  folds.forEach(f => {
    f.addEventListener('pointerdown', e => {
      if (!ui.classList.contains('moving') || e.button) return; e.preventDefault(); f.setPointerCapture(e.pointerId); f.classList.add('held'); const r = ui.getBoundingClientRect(), kx = ui.offsetWidth / parseFloat(getComputedStyle(ui).getPropertyValue('--u')) / r.width, ky = kx * (r.width / r.height) * (ui.offsetHeight / ui.offsetWidth), p = P[f.dataset.go] || [0, 0], x = e.clientX, y = e.clientY, c0 = $('.fi', f).getBoundingClientRect(); let q = 0, to = null;
      const mv = e => { to = [p[0] + (e.clientX - x) * kx, p[1] + (e.clientY - y) * ky]; if (!q) q = requestAnimationFrame(() => { q = 0; put(f, ...to); const c = $('.fi', f).getBoundingClientRect(); put(f, to[0] + (e.clientX - x + c0.left - c.left) * kx, to[1] + (e.clientY - y + c0.top - c.top) * ky); }); }, up = () => { f.classList.remove('held'); f.removeEventListener('pointermove', mv); ['pointerup', 'pointercancel'].forEach(k => f.removeEventListener(k, up)); save(spot(), P); }; f.addEventListener('pointermove', mv); ['pointerup', 'pointercancel'].forEach(k => f.addEventListener(k, up));
    });
    f.addEventListener('keydown', e => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!d || !ui.classList.contains('moving')) return; e.preventDefault(); const p = P[f.dataset.go] || [0, 0]; put(f, p[0] + d[0], p[1] + d[1]); });
  });
  /* folders or a list: one look melts away before the other comes in */
  const look = async list => {
    if (ui.classList.contains('list') === list) return; save('my-view', list); const all = [...folds, tree], flip = () => { ui.classList.toggle('list', list); fitNames(); }; if (calm.matches) return flip(); usable = false;
    await Promise.all(all.map(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished)); flip(); all.forEach(e => e.getAnimations().forEach(a => { if (a.effect.getTiming().fill === 'forwards') a.cancel(); }));
    const order = ['best', 'video', 'motion'], g = folds[0].offsetHeight * .22; folds.forEach(f => f.animate([{ opacity: 0, transform: `translateY(${g}px)` }, { opacity: 1, transform: 'none' }], { duration: 720, delay: order.indexOf(f.dataset.go) * 90, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' })); tree.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 200, fill: 'backwards' }); usable = true;
  };
  /* File, Close: the screen folds down onto the keyboard. One press on the laptop lifts it again */
  const lids = async to => {
    if (!usable && to) return; usable = false; const ms = calm.matches ? 1 : to ? 1150 : 1250, a = shut, E = bez(.5, 0, .2, 1), set = () => { lid.style.transform = hinge(rad(0)); ui.style.opacity = clamp((.78 - shut) / .3); pose(); };
    if (to) { ui.inert = true; wakeup.textContent = say('mn.open'); wakeup.setAttribute('aria-label', say('mn.open')); } else { wakeup.classList.remove('in'); ui.classList.remove('ask', 'set'); if (!calm.matches) arrive(520); }
    await new Promise(ok => { let t0 = 0; const step = t => { if (!t0) t0 = t; const k = Math.min(1, (t - t0) / ms); shut = lerp(a, to, E(k)); set(); k < 1 ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); });
    if (to) { wakeup.hidden = false; void wakeup.offsetWidth; wakeup.classList.add('in'); wakeup.focus({ preventScroll: true }); } else { shut = 0; lid.style.transform = ''; pose(); wakeup.hidden = true; ui.inert = false; ui.classList.add('ask'); if (calm.matches) ui.classList.add('set'); usable = true; menus[0].focus({ preventScroll: true }); wake(); }
  };
  wakeup.addEventListener('click', () => { if (shut === 1) lids(0); });
  place(); ui.classList.toggle('list', !!saved('my-view')); { let s = small(); addEventListener('resize', () => { if (s !== small()) { s = small(); place(); } }); }

  const ask = () => { if (state !== 'in') return; if (pushed) { pushed = false; history.back(); setTimeout(leave, 160); } else leave(); };
  let backed = false; /* back was pressed while the window was still opening */
  addEventListener('popstate', () => { pushed = false; if (state === 'busy') backed = true; else leave(); });
  $$('.dots,.leave', win).forEach(b => b.addEventListener('click', ask)); os.addEventListener('click', e => { if (e.target === os) ask(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && state === 'in' && !$('#player').open && !$('#order').open) ask(); });
  /* From the click on, the page behind is locked. A wheel that was already turning keeps belonging to the page for the browser, so its movement is handed to the videos here the moment they are on the screen; nobody has to stop and start again */
  let lastWheel = 0, carry = false, goal = 0, glide = 0; const slideTo = () => { const d = goal - body.scrollTop; if (Math.abs(d) < 1 || !win.classList.contains('up')) { glide = 0; return; } const was = body.scrollTop; body.scrollTop += Math.abs(d) < 4 ? Math.sign(d) * Math.ceil(Math.abs(d) / 2) : d * .2; glide = body.scrollTop === was ? 0 : requestAnimationFrame(slideTo); };
  addEventListener('wheel', e => {
    if (state === 'out' || e.ctrlKey || $('dialog[open]')) return; const now = e.timeStamp, fresh = now - lastWheel > 260, up = win.classList.contains('up'), inside = body.contains(e.target); lastWheel = now; if (!up) carry = true; else if (fresh) carry = false;
    if (up && inside && !carry) { cancelAnimationFrame(glide); glide = 0; return; } if (e.cancelable) e.preventDefault(); if (!up) return;
    if (!glide) goal = body.scrollTop; goal = clamp(goal + e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? body.clientHeight : 1), 0, body.scrollHeight - body.clientHeight); if (!glide) glide = requestAnimationFrame(slideTo);
  }, { passive: false, capture: true });
  addEventListener('keydown', e => { if (state === 'busy' && [' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) e.preventDefault(); });
  addEventListener('resize', () => { if (state !== 'out') seat(); if (state === 'in') { cam = aim(); hold3(1); } });
  $$('[data-go]', ui).forEach(b => b.addEventListener('click', () => b.dataset.go === 'about' ? $('#about').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }) : enter(b)));

  if (calm.matches) still();
  else {
    spin.style.transform = A; lap.style.scale = .86; const hid = () => { if (!started) { ui.style.transform = deskT({ ...rad(0), y: 0, rx: 0, ry: 0, sx: -7, sy: -168, z: .86 }); ui.style.opacity = 0; } }; hid(); addEventListener('resize', hid);
    const begin = () => { if (started) return; const r = scene.getBoundingClientRect(); if (r.bottom < 60) still(); else if (r.top + r.height * .45 < innerHeight) play(); };
    addEventListener('scroll', begin, { passive: true }); addEventListener('resize', begin); $('#work').addEventListener('gridready', begin);
    if (fine) $('#work').addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; wake(); }, { rootMargin: '-90px 0px 0px 0px' }).observe(scene);
  }
}

/* phones have no hover: a cover lights up while it is in the middle of the screen */
const mid = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' });
function card(p, i, r) {
  const b = el('button', 'card'); b.type = 'button'; b.style.setProperty('--r', r); b.setAttribute('aria-label', `Play ${p.title}`);
  if (!calm.matches && !still) b.classList.add('wait');
  const c = el('span', 'cap'), t = el('b'), txt = (p.cover || p.title).trim(), long = Math.max(...txt.split(/\s+/).map(w => w.length)), len = txt.length; if (/[\u0600-\u06ff]/.test(txt)) c.dir = 'rtl';
  t.style.setProperty('--fs', Math.min(128 / long, (len < 15 ? 12.4 : len < 26 ? 10.4 : 8.8) * (r > 1 ? .86 : 1)) + 'cqw');
  t.append(el('span', '', txt), el('span', 'lit2', txt)); t.lastChild.setAttribute('aria-hidden', true); c.append(el('u'), t, el('em', '', D.sections[sec] ? catName(p) : D.sections[p.section]?.label || ''));
  b.append(picture(p), el('i', 'veil'), c); if (!fine) mid.observe(b);
  b.addEventListener('click', () => open(p, 0, b));
  if (fine && !calm.matches) {
    b.addEventListener('pointermove', e => { const q = b.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height; b.style.setProperty('--gx', x * 100 + '%'); b.style.setProperty('--gy', y * 100 + '%'); });
  }
  if (calm.matches || still) return b; hold.add(b); return b;
}
$('#more').addEventListener('click', () => { burst = null; burstEnd = performance.now() + 900; add(STEP()); });
addEventListener('resize', () => { if (D && count() !== cn) { still = true; grid(true); still = false; } });

const dlg = $('#player');
const mmss = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
/* the card that was pressed grows into the player, and the player shrinks back into it. There is only ever one picture of the video on the screen */
let origin = null, flying = 0; const SWIFT = 'cubic-bezier(.45,0,.12,1)';
const inWin = c => { if (!c?.isConnected) return false; const r = c.getBoundingClientRect(), v = $('#wbody').getBoundingClientRect(); return r.bottom > v.top + 30 && r.top < v.bottom - 30 && $('.win').classList.contains('up'); };
/* the frames between the card and the player: the picture only gets bigger, and its edges open up to the shape of the video */
const morph = card => {
  const a = card.getBoundingClientRect(), v = $('.vid', dlg), b = v.getBoundingClientRect(), s = Math.max(a.width / b.width, a.height / b.height), ix = (b.width - a.width / s) / 2, iy = (b.height - a.height / s) / 2, w = $('#wbody').getBoundingClientRect(), up = Math.max(0, w.top - a.top) / s, low = Math.max(0, a.bottom - w.bottom) / s, R = parseFloat(getComputedStyle(card).borderRadius) || 28;
  return [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${s})`, clipPath: `inset(${iy + up}px ${ix}px ${iy + low}px ${ix}px round ${R / s}px)` }, { transform: 'none', clipPath: `inset(0px 0px 0px 0px round ${getComputedStyle(v).borderRadius})` }];
};
const veilOff = t => { const o = $('.poster', dlg); if (!o || o.dataset.off) return; o.dataset.off = 1; o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t, easing: 'ease-in-out', fill: 'forwards' }); setTimeout(() => { if (!o.isConnected) return; o.style.zIndex = 0; o.getAnimations().forEach(a => a.cancel()); }, t); };
function open(p, at = 0, card) {
  const was = dlg.open; if (was && dlg.classList.contains('bye')) return;
  const f = el('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(p.youtube)}?autoplay=1&rel=0&playsinline=1${at ? `&start=${at}` : ''}`; f.addEventListener('pointerenter', () => cur.style.opacity = 0); f.title = p.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  const im = card && $('img', card), ok = im?.complete && im.naturalWidth, poster = ok ? im.cloneNode() : picture(p); poster.className = 'poster'; poster.loading = 'eager'; if (ok) poster.decoding = 'sync';
  /* the picture stays over the player until YouTube has drawn itself, then melts away. It always leaves, also if YouTube never answers */
  const play = () => { if (!dlg.open || dlg.classList.contains('bye')) return; f.addEventListener('load', () => setTimeout(veilOff, 350, 450), { once: true }); $('.vid', dlg).prepend(f); setTimeout(veilOff, 2200, 450); };
  $('.pbox', dlg).style.setProperty('--r', RATIO[p.format] || RATIO.vertical); $('.vid', dlg).replaceChildren(poster); clearTimeout(dlg.t); if (window.PREVIEW) $('.vid', dlg).append(el('p', 'pvn glass', at ? `On the live website the video plays here from ${mmss(at)}.` : 'On the live website the video plays here, inside the page. This preview cannot play YouTube.'));
  const h = $('h3', dlg); h.textContent = p.title; h.dir = 'auto'; $('.pinfo p', dlg).textContent = p.description || ''; $('.pacts', dlg).replaceWith(ORD.acts(p, true)); const ai = $('.aipart', dlg), k = p.aiPart; ai.hidden = !k; if (k) { ai.textContent = `AI only here: ${k.what ? k.what + ', ' : ''}${mmss(k.from)} to ${mmss(k.to)}`; ai.onclick = () => open(p, Math.floor(k.from)); }
  if (was) { if (!window.PREVIEW) play(); return; }
  dlg.append(cur); dlg.showModal(); origin = null; const me = ++flying; if (calm.matches) { if (!window.PREVIEW) play(); return; }
  const v = $('.vid', dlg);
  if (ok && inWin(card)) {
    origin = card; v.animate(morph(card), { duration: 620, easing: SWIFT }); v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 110, easing: 'ease-out' }); const z = getComputedStyle(im).transform; if (z !== 'none') poster.animate([{ transform: z }, { transform: 'none' }], { duration: 620, easing: SWIFT });
    setTimeout(() => { if (me === flying && origin === card) card.parentNode.style.visibility = 'hidden'; }, 120);
  } else v.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,.8,.24,1)' });
  if (!window.PREVIEW) dlg.t = setTimeout(play, 660);
}
const free = () => { if (origin) { origin.parentNode.style.visibility = ''; origin = null; } };
const shut = () => {
  if (!dlg.open || dlg.classList.contains('bye')) return; clearTimeout(dlg.t); flying++; if (calm.matches) return dlg.close(); const v = $('.vid', dlg), card = origin, im = card && $('img', card), back = !!im && inWin(card); dlg.classList.add('bye');
  if (!back) { free(); v.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }); return void setTimeout(() => dlg.close(), 300); }
  let o = $('.poster', dlg); if (!o || o.dataset.off) { o?.remove(); o = im.cloneNode(); o.className = 'poster'; o.decoding = 'sync'; v.append(o); o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); } setTimeout(() => $('iframe', v)?.remove(), 170);
  v.animate(morph(card).reverse(), { duration: 520, easing: SWIFT, fill: 'forwards' }); setTimeout(() => { card.parentNode.style.visibility = ''; v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in-out', fill: 'forwards' }); }, 500); setTimeout(() => dlg.close(), 655);
};
dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
dlg.addEventListener('close', () => { clearTimeout(dlg.t); free(); dlg.classList.remove('bye'); $('.vid', dlg).getAnimations().forEach(a => a.cancel()); $('.vid', dlg).replaceChildren(); ($('#order').open ? $('#order') : document.body).append(cur); });
$('.x', dlg).addEventListener('click', shut);
dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });

/* the five pictures that open the website. The originals are ready-made files; any other choice is cut to the logo's shapes here */
const OPEN0 = 'vN5LNhzC-u0,Tu4_A2wopR4,dhMqki8jFhQ,cXQw1fm4q4k,KIhPuBRUa28'.split(','), shown5 = [...OPEN0]; let opened; const openingReady = new Promise(r => opened = r);
async function opening(ids) {
  const list = OPEN0.map((o, i) => D.projects.some(p => p.id === ids?.[i]) ? ids[i] : o); await Promise.all(list.map(async (id, i) => {
    if (shown5[i] === id) return; shown5[i] = id; const p = PCS[i], back = id === OPEN0[i], pr = D.projects.find(x => x.id === id), src = back ? null : pr?.thumb; if (!back && !src) return;
    const load = u => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = u; });
    try {
      if (back) { const [r, c] = await Promise.all([load(`assets/img/p${i}-r.webp`), load(`assets/img/p${i}-c.webp`)]); if (shown5[i] !== id) return; p.f.src = `assets/img/p${i}-f.webp`; p.r.src = r.src; p.c.src = c.src; SOLID?.swap(i, r, c); return; }
      const im = await load(src), fw = parseFloat(p.f.style.width) / 100, fh = parseFloat(p.f.style.height) / 100, w0 = p.e.offsetWidth || 100, h0 = p.e.offsetHeight || 100, W = 420, H = Math.round(W * (h0 * fh) / (w0 * fw)), box = (w, h) => { const e = el('canvas'); e.width = Math.round(w); e.height = Math.round(h); return e; };
      const full = box(W, H), x = full.getContext('2d'), k = Math.max(W / im.naturalWidth, H / im.naturalHeight); x.drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
      const raw = box(W, H), y = raw.getContext('2d'), d = x.getImageData(0, 0, W, H), a = d.data; for (let n = 0; n < a.length; n += 4) { const g = a[n] * .3 + a[n + 1] * .59 + a[n + 2] * .11; for (let c = 0; c < 3; c++) a[n + c] = 34 + (g + (a[n + c] - g) * .36) * .78; } y.putImageData(d, 0, 0);
      const q = new Path2D($$('#my path')[i].getAttribute('d')), R = [p.e.offsetLeft / U + 551, p.e.offsetTop / U + 213, w0 / U], cut = s => { const cw = W / fw, ch = H / fh, e = box(cw * 1.6, ch * 1.6), c = e.getContext('2d'); c.scale(1.6, 1.6); c.save(); c.scale(cw / R[2], cw / R[2]); c.translate(-R[0], -R[1]); c.clip(q); c.translate(R[0], R[1]); c.scale(R[2] / cw, R[2] / cw); c.drawImage(s, -(W - cw) / 2, -(H - ch) / 2); c.restore(); return e; };
      const r = cut(raw), c = cut(full); if (shown5[i] !== id) return; p.f.src = raw.toDataURL('image/jpeg', .85); p.r.src = r.toDataURL(); p.c.src = c.toDataURL(); SOLID?.swap(i, r, c);
    } catch { shown5[i] = ''; }
  })); opened(); tick();
}
/* a long name gets smaller, then takes a second line, and never pushes its folder or touches the next one */
const tight = (e, over, min, v = '--sq') => { e.style.removeProperty(v); for (let f = 1; f > min && over(e); f -= .04) e.style.setProperty(v, f.toFixed(2)); };
const fitNames = () => {
  const nav = $('.nav nav'); tight(nav, e => e.getBoundingClientRect().right > $('.nav').getBoundingClientRect().right - 5, .5);
  $$('.clip span, .saved b, .rw span').forEach(e => tight(e, e => e.scrollWidth > e.clientWidth + 1 || (e.tagName === 'B' && e.offsetWidth > e.parentNode.offsetWidth * .9), .55));
  const one = (e, line, min) => { e.style.removeProperty('--fit'); for (let f = 1; f > min && e.offsetHeight > line(e) * 1.5; f -= .05) e.style.setProperty('--fit', f.toFixed(2)); };
  $$('.fold .fl').forEach(e => { const line = e => parseFloat(getComputedStyle(e).fontSize) * 1.22; one(e, line, .86); const one1 = getComputedStyle(e).webkitLineClamp === '1'; if (one1) tight(e, e => e.scrollHeight > line(e) * 1.5, .58, '--fit'); });
  $$('.desk .hello > *').forEach(e => { e.style.removeProperty('--fit'); const w = e.clientWidth; if (e.scrollWidth > w + 1) e.style.setProperty('--fit', Math.max(.4, w / e.scrollWidth).toFixed(3)); });
};
addEventListener('resize', () => D && fitNames());
/* the blurred pictures inside the glass */
const frost = k => $$(`.fold[data-go="${k}"]`).forEach(f => $$('.pane b', f).forEach((b, i) => { const u = `url("${$$('.sl img', f)[[0, 1, 2][i]]?.getAttribute('src') || ''}")`; if (b.style.backgroundImage !== u) b.style.backgroundImage = u; }));
const heading = $$('.hello b').map(b => ({ b, text: '' }));
/* puts everything the dashboard can change on the page; runs again on every keystroke in its preview */
function paint(d) {
  D = d; Object.assign(WORDS, Object.fromEntries(Object.entries(d.text || {}).filter(([k, v]) => typeof v === 'string'))); const ar = v => /[\u0600-\u06ff]/.test(v);
  $$('[data-t]').forEach(e => { const v = d.text?.[e.dataset.t]; if (typeof v !== 'string' || e.textContent === v) return; e.textContent = v; ar(v) ? e.dir = 'rtl' : e.removeAttribute('dir'); });
  heading.forEach(h => { const v = say('lap.h'); if (h.text === v) return; h.text = v; h.b.dir = ar(v) ? 'rtl' : 'ltr'; h.b.replaceChildren(...v.split(/\s+/).filter(Boolean).flatMap((w, n) => { const a = el('span'), i = el('i', '', w); i.style.setProperty('--i', n); a.append(i); return n ? [' ', a] : [a]; })); });
  ['edit', 'motion'].forEach(k => { const v = say('word.' + k), b = $(`.word[data-w=${k}]`); if (W[k].map(x => x.textContent).join('') === v) return; W[k] = (ar(v) ? [v] : [...v]).map(x => el('b', '', x)); b.replaceChildren(...W[k]); });
  if (!W.edit.length) W.edit = [$('.word[data-w=edit]').appendChild(el('b'))]; if (!W.motion.length) W.motion = [$('.word[data-w=motion]').appendChild(el('b'))];
  Object.entries(d.sections).forEach(([k, s]) => $$(`.fold[data-go="${k}"] .fl`).forEach(e => e.textContent = s.label)); $$('.fold[data-go=best] .fl').forEach(e => e.textContent = say('win.best')); $('.desk').classList.toggle('two', !picks().length);
  [...Object.keys(d.sections), 'best'].forEach(k => { const all = k === 'best' ? picks() : pub().filter(p => p.section === k), side = (d.folders?.[k] || []).map(id => pub().find(p => p.id === id)).filter(Boolean), put = [side[0] || all[1], all[0], side[1] || all[2]]; $$(`.fold[data-go="${k}"] .fi img`).forEach((im, i) => { const p = put[i] || all[0]; if (!p) return; const u = p.thumb || `https://i.ytimg.com/vi/${encodeURIComponent(p.youtube)}/mqdefault.jpg`; if (im.getAttribute('src') !== u) im.src = u; }); frost(k); });
  $$('.fold').forEach(f => { const k = f.dataset.go, n = k === 'best' ? picks().length : pub().filter(p => p.section === k).length, c = $('.fc', f); if (c) c.textContent = `${n} ${say(n === 1 ? 'win.one' : 'win.many')}`; });
  fitNames(); if (prepped) dispatchEvent(new Event('pages'));
  opening(d.opening);
  ['skills', 'about'].forEach(k => { const off = (d.hide || []).includes(k); $('#' + k).hidden = off; $(`.nav nav a[href="#${k}"]`).hidden = off; });
  $('#abt').textContent = d.about.title; $('#abp').textContent = d.about.text; $$('#abt,#abp').forEach(e => ar(e.textContent) ? e.dir = 'rtl' : e.removeAttribute('dir'));
  { const [y, m] = String(d.about.since || '2023-04').split('-').map(Number), n = new Date(), k = (n.getFullYear() - y) * 12 + n.getMonth() + 1 - m, f = Math.floor(k / 12); $('#yrs').textContent = k % 12 >= 8 ? say('ab.near', f + 1) : say('ab.years', f); } $('#cnt').textContent = say('ab.count', pub().length);
  const c = d.contacts, wa = String(c.whatsapp || '').replace(/\D/g, ''); $('#wa').href = `https://wa.me/${wa}`; $('#em').href = `mailto:${c.email}`; $('#wa').style.display = wa ? '' : 'none'; $('#em').style.display = c.email ? '' : 'none';
  $$('.dock a').forEach(a => { const k = a.dataset.c, v = c[k]; a.style.display = v ? '' : 'none'; if (!v) return; a.href = k === 'whatsapp' ? $('#wa').href : k === 'email' ? $('#em').href : safeUrl(v); if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener'; } });
  const out = (l, u) => { const a = el('a', '', l); a.href = safeUrl(u); a.target = '_blank'; a.rel = 'noopener'; return a; };
  $('#soc').replaceChildren(...[['instagram', 'Instagram'], ['youtube', 'YouTube'], ['behance', 'Behance'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook']].filter(([k]) => c[k]).map(([k, l]) => out(l, c[k])), ...(c.more || []).filter(m => m.label && m.url).map(m => out(m.label, m.url)));
  const cl = (d.clients || []).filter(k => k.name || k.logo); $('#clients').hidden = !cl.length; $('#clientlist').replaceChildren(...cl.map(k => { const li = el('li', 'glass'); if (k.logo) { const i = el('img'); i.src = k.logo; i.alt = k.name || ''; li.append(i); } else li.textContent = k.name; return li; }));
  dispatchEvent(new Event('words')); size(); draw(); if (say('nav.home')) mark($('.nav nav .on')); document.documentElement.classList.add('ready');
}
setTimeout(() => document.documentElement.classList.add('ready'), 1500);
/* the videos are built after the opening animation, or as soon as the visitor scrolls, so nothing competes with it */
let prepped = false; const prep = () => { if (prepped || !D) return; prepped = true; filters(); grid(); if (!calm.matches) lamp ||= makeGenie(); dispatchEvent(new Event('pages')); };
addEventListener('scroll', () => { if (scrollY > innerHeight * .3) prep(); }, { passive: true });
const ORD = window.Order({ $, $$, el, say, clamp, open, shot, genie, cursor: cur, data: () => D, cat: catName, calm: () => calm.matches });
fetch(`data/site.json?v=${Math.floor(Date.now() / 6e4)}`).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => { paint(d); $('#work').dispatchEvent(new Event('gridready')); ORD.arrive(); if (scrollY > innerHeight * .3 || calm.matches) prep(); else setTimeout(prep, 14000); document.fonts && document.fonts.ready.then(() => { size(); draw(); fitNames(); }); })
  .catch(() => { opened(); document.documentElement.classList.add('ready'); const m = $('#msg'); m.hidden = false; m.textContent = 'The projects could not load. Refresh the page to try again.'; });
window.SITE = { paint: d => { paint(d); const k = $('#chips'); delete k.dataset.k; $('#tabs').replaceChildren(); filters(); }, at: t => { held = true; setPlay(false); T = t; tick(); }, show: id => { const e = $('#' + id); if (!e || e.hidden) return; document.documentElement.style.scrollBehavior = 'auto'; e.scrollIntoView(); held = true; if (id === 'home') { setPlay(false); T = LEN; tick(); } } };

/* used by the dashboard's preview and for testing */
window.heroAt = t => { setPlay(false); T = t; draw(); };
})();
