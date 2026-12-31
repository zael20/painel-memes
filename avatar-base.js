/* BONECO 3D, parte 1: ferramentas de modelar (bola, tubo, torno, placa...) e o formato da cabeça.
   Ordem dos scripts: vendor/three-avatar.min.js, avatar-base.js, avatar-opcoes.js, avatar-rosto.js, avatar-cabelo.js, avatar-roupa.js, avatar-coisas.js, avatar.js.
   Medidas: y para cima, z para a frente do boneco. Quadril em y = 0, ombros em 1,2, centro da cabeça em 2,2, cabeça com raio 1. */
(function () {
  'use strict';
  const T = window.THREE, B = window.AV3 = {};
  const { PI, sin, cos, min, max, abs, pow, hypot, sign, atan2, asin, floor, exp } = Math;
  const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const sp = (x, e) => sign(x) * pow(abs(x), e), sino = (x, c, l) => exp(-(((x - c) / l) ** 2)), G = PI / 180;
  // sorteio fixo: o mesmo número sempre dá o mesmo resultado
  const acaso = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };

  // ---------- cores (sempre em luz linear) ----------
  const guardadas = new Map(), tc = new T.Color();
  const rgb = c => { if (typeof c !== 'string') return c; let v = guardadas.get(c); if (!v) { tc.set(c); guardadas.set(c, v = [tc.r, tc.g, tc.b]); } return v; };
  const mistura = (a, b, t) => { a = rgb(a); b = rgb(b); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const tom = (c, f) => { c = rgb(c); return f <= 1 ? c.map(v => v * f) : c.map(v => v + (1 - v) * (f - 1)); };   // <1 escurece, >1 clareia
  const claro = c => { const [r, g, b] = rgb(c); return .2126 * r + .7152 * g + .0722 * b > .32; };
  const css = c => { if (typeof c === 'string') return c; const f = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * pow(v, 1 / 2.4) - .055)); return `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`; };

  // ---------- contas de vetor ----------
  const V = { soma: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] };
  // curva suave que passa por todos os pontos
  function curva(ps, t) { const n = ps.length - 1, k = min(floor(t * n), n - 1), f = t * n - k, p = i => ps[lim(i, 0, n)], a = p(k - 1), b = p(k), c = p(k + 1), d = p(k + 2), r = []; for (let i = 0; i < b.length; i++) r[i] = .5 * (2 * b[i] + (c[i] - a[i]) * f + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * f * f + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * f * f * f); return r; }

  // ---------- malha: junta tudo que tem o mesmo material num desenho só ----------
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3();
  // abre uma peça guardada no avatar-pecas.js (uma vez só): p = pontos, f = triângulos, z = zona de cor, s = sombra dos vãos
  const lidas = {}, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const lePeca = nome => { if (lidas[nome]) return lidas[nome]; const P = B.PECAS[nome], q = new Uint16Array(bytes(P.v).buffer), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = P.lo[i % 3] + q[i] / 65535 * (P.hi[i % 3] - P.lo[i % 3]); return lidas[nome] = { p, f: new Uint16Array(bytes(P.f).buffer), z: bytes(P.z), s: bytes(P.s) }; };
  class Malha {
    constructor() { this.b = {}; this.p = [new T.Matrix4()]; this.filtro = null; }
    grupo(mat) { return this.b[mat] = this.b[mat] || { p: [], n: [], c: [], u: [], i: [] }; }
    // tudo que for criado dentro de fn sai movido/girado/esticado. rx, ry, rz em graus
    em(o, fn) {
      const q = this.p[this.p.length - 1], n = new T.Matrix4(), s = o.s == null ? 1 : o.s;
      q4.setFromEuler(eu.set((o.rx || 0) * G, (o.ry || 0) * G, (o.rz || 0) * G, o.ordem || 'YXZ'));
      n.compose(v3.set(o.x || 0, o.y || 0, o.z || 0), q4, s3.set(s * (o.sx == null ? 1 : o.sx), s * (o.sy == null ? 1 : o.sy), s * (o.sz == null ? 1 : o.sz))); n.premultiply(q);
      this.p.push(n); fn(this); this.p.pop(); return this;
    }
    dois(fn) { fn(1); this.em({ sx: -1 }, () => fn(-1)); return this; }   // desenha e repete espelhado do outro lado
    // superfície: f(u, v) devolve [x, y, z]. cor: uma cor ou uma função (u, v, ponto)
    sup(f, nu, nv, cor, o = {}) {
      const g = this.grupo(o.mat || 'f'), e = this.p[this.p.length - 1].elements, w = nu + 1, base = g.p.length / 3, P = new Float32Array(w * (nv + 1) * 3), N = new Float32Array(P.length), fc = typeof cor === 'function' ? cor : null, c0 = fc ? null : rgb(cor);
      let mx = 0, my = 0, mz = 0;
      for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) {
        const u = i / nu, v = j / nv, q = f(u, v), x = e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + e[12], y = e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13], z = e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + e[14];
        P[k] = x; P[k + 1] = y; P[k + 2] = z;
        if (this.filtro) { const t = this.filtro(x, y, z); if (t) { P[k] = t[0]; P[k + 1] = t[1]; P[k + 2] = t[2]; } }
        mx += P[k]; my += P[k + 1]; mz += P[k + 2]; const c = fc ? fc(u, v, q) : c0; g.c.push(c[0], c[1], c[2]); const uv = o.uv ? o.uv(u, v, q) : [u, v]; g.u.push(uv[0], uv[1]);
      }
      const n = P.length / 3; mx /= n; my /= n; mz /= n; let vira = 0; const tri = [];
      const face = (a, b, c) => {
        a *= 3; b *= 3; c *= 3; const x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
        if (nx * nx + ny * ny + nz * nz < 1e-18) return;
        for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } tri.push(a / 3, b / 3, c / 3); vira += nx * (P[a] - mx) + ny * (P[a + 1] - my) + nz * (P[a + 2] - mz);
      };
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; face(a, c, b); face(b, c, d); }
      const junta = (a, b) => { a *= 3; b *= 3; for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = N[a + k] + N[b + k]; }, perto = (a, b) => abs(P[a * 3] - P[b * 3]) + abs(P[a * 3 + 1] - P[b * 3 + 1]) + abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-4;
      for (let j = 0; j <= nv; j++) if (perto(j * w, j * w + nu)) junta(j * w, j * w + nu);
      if (o.voltaV) for (let i = 0; i <= nu; i++) junta(i, nv * w + i);
      for (const j of [0, nv]) if (perto(j * w, j * w + (nu >> 1)) && perto(j * w, j * w + (nu >> 2))) { let s = [0, 0, 0]; for (let i = 0; i <= nu; i++) for (let k = 0; k < 3; k++) s[k] += N[(j * w + i) * 3 + k]; for (let i = 0; i <= nu; i++) for (let k = 0; k < 3; k++) N[(j * w + i) * 3 + k] = s[k]; }
      const inv = o.fora === false ? vira > 0 : vira < 0, S = inv ? -1 : 1;
      for (let k = 0; k < N.length; k += 3) { const l = (hypot(N[k], N[k + 1], N[k + 2]) || 1) * S; g.p.push(P[k], P[k + 1], P[k + 2]); g.n.push(N[k] / l, N[k + 1] / l, N[k + 2] / l); }
      for (let k = 0; k < tri.length; k += 3) inv ? g.i.push(base + tri[k], base + tri[k + 2], base + tri[k + 1]) : g.i.push(base + tri[k], base + tri[k + 1], base + tri[k + 2]);
      return this;
    }
    /* peça modelada fora daqui (avatar-pecas.js). cores e mats: um por zona; cor pode ser função (ponto, sombra);
       o.forma(p): entorta a peça para caber no corpo, já no espaço dela */
    peca(nome, cores, mats, o = {}) {
      const P = lePeca(nome), M = this.p[this.p.length - 1], e = M.elements, n = P.z.length, X = new Float32Array(n * 3), N = new Float32Array(n * 3), f = P.f, neg = M.determinant() < 0, C = cores.map(c => typeof c === 'function' ? c : (c => () => c)(rgb(c)));
      for (let i = 0; i < n; i++) {
        let p = [P.p[i * 3], P.p[i * 3 + 1], P.p[i * 3 + 2]]; if (o.forma) p = o.forma(p); const [x, y, z] = p;
        let q = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; if (this.filtro) q = this.filtro(q[0], q[1], q[2]) || q; X.set(q, i * 3);
      }
      for (let i = 0; i < f.length; i += 3) {
        const a = f[i] * 3, b = f[i + (neg ? 2 : 1)] * 3, c = f[i + (neg ? 1 : 2)] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], k = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        for (const j of [a, b, c]) for (let t = 0; t < 3; t++) N[j + t] += k[t];
      }
      const feito = new Map(), pega = (g, mat, i) => {
        const ch = mat + i; let r = feito.get(ch); if (r != null) return r; r = g.p.length / 3; feito.set(ch, r); const j = i * 3, s = P.s[i], luz = s < 160 ? .66 + .34 * suave(70, 160, s) : 1 + .07 * (s - 160) / 30, c = C[P.z[i]]([P.p[j], P.p[j + 1], P.p[j + 2]], s);
        g.p.push(X[j], X[j + 1], X[j + 2]); g.n.push(...V.norm([N[j], N[j + 1], N[j + 2]])); g.c.push(min(1, c[0] * luz), min(1, c[1] * luz), min(1, c[2] * luz)); g.u.push(0, 0); return r;
      };
      for (let i = 0; i < f.length; i += 3) { const mat = mats[min(P.z[f[i]], P.z[f[i + 1]], P.z[f[i + 2]])] || 'f', g = this.grupo(mat); g.i.push(pega(g, mat, f[i]), pega(g, mat, f[i + (neg ? 2 : 1)]), pega(g, mat, f[i + (neg ? 1 : 2)])); }
      return this;
    }
    // peça pronta do three.js
    geo(geo, cor, mat = 'f') {
      const g = this.grupo(mat), M = this.p[this.p.length - 1], base = g.p.length / 3, a = geo.attributes, n = a.position.count, c = rgb(cor), nm = m4.copy(M).invert().transpose().elements.slice(), e = M.elements, neg = M.determinant() < 0;
      for (let i = 0; i < n; i++) {
        const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i), p = a.normal.getX(i), q = a.normal.getY(i), r = a.normal.getZ(i);
        g.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const l = V.norm([nm[0] * p + nm[4] * q + nm[8] * r, nm[1] * p + nm[5] * q + nm[9] * r, nm[2] * p + nm[6] * q + nm[10] * r]); g.n.push(l[0], l[1], l[2]); g.c.push(c[0], c[1], c[2]); g.u.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0);
      }
      const ix = geo.index ? geo.index.array : Array.from({ length: n }, (_, i) => i);
      for (let k = 0; k < ix.length; k += 3) neg ? g.i.push(base + ix[k], base + ix[k + 2], base + ix[k + 1]) : g.i.push(base + ix[k], base + ix[k + 1], base + ix[k + 2]);
      return this;
    }
    bola(x, y, z, rx, ry, rz, cor, mat, o = {}) {   // elipsoide. ex: expoente (menor que 1 = mais quadrada)
      if (ry == null) ry = rx; if (rz == null) rz = rx; const q = o.ex || 1, f = (u, v) => { const a = u * 2 * PI, b = v * PI, s = sp(sin(b), q); return [rx * s * sp(sin(a), q), ry * sp(cos(b), q), rz * s * sp(cos(a), q)]; };
      return this.em({ x, y, z, rx: o.gx, ry: o.gy, rz: o.gz }, () => this.sup(f, o.nu || (max(rx, ry, rz) > .3 ? 22 : 12), o.nv || (max(rx, ry, rz) > .3 ? 15 : 9), cor, { mat }));
    }
    /* tubo por uma lista de pontos. raio: número ou função(t de 0 a 1). o.fora(ponto) = para onde aponta o lado de cima, o.ach = achatado nessa direção,
       o.nu/o.nv = divisões, o.pontas = false deixa aberto, o.sulco = {n, a} riscos em volta, o.torce = voltas */
    tubo(ps, raio, cor, o = {}) {
      const R = typeof raio === 'function' ? raio : () => raio, nv = o.nv || max(6, (ps.length - 1) * 5), nu = o.nu || 9, cap = o.pontas === false ? 0 : 3, linhas = [];
      const pt = o.reto ? t => { const n = ps.length - 1, k = min(floor(t * n), n - 1); return V.mix(ps[k], ps[k + 1], t * n - k); } : t => curva(ps, t); let ant = null;
      for (let j = 0; j <= nv; j++) {
        const t = j / nv, p = pt(t), d = V.norm(V.sub(pt(min(1, t + .01)), pt(max(0, t - .01)))); let n = o.fora ? o.fora(p, t) : ant || (abs(d[1]) < .9 ? [0, 1, 0] : [0, 0, 1]);
        n = V.norm(V.soma(n, d, -V.dot(n, d))); ant = n; linhas.push([p, d, n, V.cruz(d, n), R(t), t]);
      }
      const L = []; for (let k = 0; k < cap; k++) { const a = k / cap * PI / 2, l = linhas[0]; L.push([V.soma(l[0], l[1], -cos(a) * l[4] * (o.bico || 1)), l[1], l[2], l[3], sin(a) * l[4], 0]); }
      L.push(...linhas); for (let k = cap - 1; k >= 0; k--) { const a = k / cap * PI / 2, l = linhas[nv]; L.push([V.soma(l[0], l[1], cos(a) * l[4] * (o.bico || 1)), l[1], l[2], l[3], sin(a) * l[4], 1]); }
      const ach = o.ach || 1, su = o.sulco, fi = o.fios, n = L.length - 1, fc = typeof cor === 'function' ? (u, v, q) => cor(L[Math.round(v * n)][5], u, q) : cor;
      return this.sup((u, v) => { const l = L[Math.round(v * n)], a = u * 2 * PI + (o.torce || 0) * 2 * PI * l[5], r = l[4] * (fi ? fi(a, l[5]) : su ? 1 + su.a * cos((su.v ? l[5] * su.v * 2 * PI : a * su.n)) : 1); return V.soma(V.soma(l[0], l[3], sin(a) * r), l[2], cos(a) * r * ach); }, nu, n, fc, { mat: o.mat, uv: o.uv ? (u, v) => o.uv(u, L[Math.round(v * n)][5]) : null });
    }
    // peça de torno: perfil [[raio, altura], ...] girado em volta do eixo y
    torno(perfil, cor, o = {}) { const n = o.reto ? perfil.length - 1 : (o.nv || (perfil.length - 1) * 4), fc = typeof cor === 'function' ? cor : cor, f = o.reto ? v => perfil[Math.round(v * n)] : v => curva(perfil, v); return this.sup((u, v) => { const [r, y] = f(v), a = u * 2 * PI, q = max(0, r) * (o.onda ? 1 + o.onda.a * cos(a * o.onda.n) : 1); return [q * sin(a) * (o.ex || 1), y, q * cos(a) * (o.ez || 1)]; }, o.nu || 22, n, fc, { mat: o.mat }); }
    caixa(x, y, z, w, h, d, r, cor, mat, o = {}) { return this.em({ x, y, z, rx: o.gx, ry: o.gy, rz: o.gz }, () => this.geo(new T.RoundedBoxGeometry(w, h, d, 3, min(r, w / 2, h / 2, d / 2) * .999), cor, mat)); }
    anel(x, y, z, R, r, cor, mat, o = {}) { return this.em({ x, y, z, rx: o.gx, ry: o.gy, rz: o.gz, sx: o.sx, sy: o.sy }, () => this.geo(new T.TorusGeometry(R, r, o.nr || 8, o.n || 26, o.arco || PI * 2), cor, mat)); }
    // placa recortada: forma = THREE.Shape ou lista de pontos; grossura prof, com a borda arredondada
    placa(forma, prof, cor, mat, o = {}) { let s = forma; if (Array.isArray(forma)) { s = new T.Shape(); forma.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); } const b = o.borda == null ? min(.04, prof * .45) : o.borda; const g = new T.ExtrudeGeometry(s, { depth: max(.001, prof - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * .8, bevelOffset: -b * .4, bevelSegments: 2, curveSegments: o.n || 8 }); return this.em({ z: -prof / 2 + b }, () => this.geo(g, cor, mat)); }
  }
  /* ---------- argila ----------
     Junta várias formas simples numa peça só, sem emenda, como massa de modelar. formas = lista de { d(x, y, z): distância até a forma (negativo = dentro), cor, mat }.
     o.passo = tamanho do quadradinho, o.caixa = [[x, y, z] menor, maior], o.une = quanto uma forma se funde na outra, o.corta(x, y, z, d) = muda a distância no fim (vinco, furo, corte reto),
     o.cor(p, n, i) = cor do ponto (i = forma mais perto), o.uv(p, n) = lugar na tela da estampa (só para material 'r'; a volta da tela é emendada sozinha) */
  const raiz = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);   // bem mais rápido que Math.hypot
  // com this.adiar = lista, o trabalho não é feito na hora: fica guardado para quem vai fazendo aos poucos (a live não pode engasgar)
  Malha.prototype.argila = function (formas, o) { const g = this.passosArgila(formas, o, this.p[this.p.length - 1]); if (this.adiar) this.adiar.push(g); else for (const _ of g); return this; };
  Malha.prototype.passosArgila = function* (formas, o, mt) {
    const h = o.passo || .045, [A, Z] = o.caixa, nx = Math.ceil((Z[0] - A[0]) / h) + 1, ny = Math.ceil((Z[1] - A[1]) / h) + 1, nz = Math.ceil((Z[2] - A[2]) / h) + 1, N = formas.length, K = o.une == null ? .08 : o.une, corta = o.corta;
    // união macia: longe uma da outra é a mais perto; perto, uma escorre para dentro da outra
    const campo = (x, y, z) => { let d = formas[0].d(x, y, z); for (let i = 1; i < N; i++) { const f = formas[i], e = f.d(x, y, z), k = f.une == null ? K : typeof f.une === 'function' ? f.une(x, y, z) : f.une, q = max(k - abs(d - e), 0) / k; d = min(d, e) - q * q * k * .25; } return corta ? corta(x, y, z, d) : d; };
    const F = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i, BL = 5, perto = h * BL * .5 * 1.7321 * 1.45, blocos = [];
    // primeiro olha bloco a bloco: longe da superfície não precisa de conta (é o que deixa rápido)
    for (let c = 0; c < nz; c += BL) for (let b = 0; b < ny; b += BL) for (let a = 0; a < nx; a += BL) { const m = (BL - 1) / 2, d = campo(A[0] + (a + m) * h, A[1] + (b + m) * h, A[2] + (c + m) * h), longe = abs(d) > perto; if (!longe) blocos.push([a, b, c]); const i1 = min(nx, a + BL), j1 = min(ny, b + BL), k1 = min(nz, c + BL); for (let k = c; k < k1; k++) for (let j = b; j < j1; j++) for (let i = a, q = at(a, j, k); i < i1; i++, q++) F[q] = longe ? d : campo(A[0] + i * h, A[1] + j * h, A[2] + k * h); if (!longe && blocos.length % 12 === 0) yield; }
    const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], Nn = [], qual = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cv = new Float32Array(8), e = h * .35;
    const fim = (a, n) => min(n - 1, a + BL), ini = a => max(0, a - 1); let conta = 0;
    for (const [ba, bb, bc] of blocos) { if (++conta % 12 === 0) yield; for (let k = ini(bc); k < fim(bc, nz); k++) for (let j = ini(bb); j < fim(bb, ny); j++) for (let i = ini(ba); i < fim(ba, nx); i++) {
      if (vi[at(i, j, k)] >= 0) continue; let mk = 0; for (let c = 0; c < 8; c++) { const f = cv[c] = F[at(i + C[c][0], j + C[c][1], k + C[c][2])]; if (f < 0) mk |= 1 << c; } if (!mk || mk === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { const p = cv[a], q = cv[b]; if ((p < 0) === (q < 0)) continue; const t = p / (p - q); x += mix(C[a][0], C[b][0], t); y += mix(C[a][1], C[b][1], t); z += mix(C[a][2], C[b][2], t); n++; }
      x = A[0] + (i + x / n) * h; y = A[1] + (j + y / n) * h; z = A[2] + (k + z / n) * h; const f0 = campo(x, y, z), gx = campo(x + e, y, z) - f0, gy = campo(x, y + e, z) - f0, gz = campo(x, y, z + e) - f0, gl = raiz(gx, gy, gz) || 1e-9, g = gl > 1e-7 ? [gx / gl, gy / gl, gz / gl] : [0, 0, 1], s = lim(f0 * e / gl, -h * .5, h * .5); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s;   // puxa o ponto para cima da superfície
      let m = 1e9, w = 0; for (let f = 0; f < N; f++) { const d = formas[f].d(x, y, z); if (d < m) { m = d; w = f; } }
      vi[at(i, j, k)] = P.length; P.push([x, y, z]); Nn.push(g); qual.push(w);
    } }
    yield;
    // cada ponto entra uma vez em cada material que usa
    const me = mt.elements, neg = mt.determinant() < 0, nm = m4.copy(mt).invert().transpose().elements.slice(), feito = new Map(), poe = (i, mat, volta) => {
      const ch = i + mat + volta; let r = feito.get(ch); if (r != null) return r; const g = this.grupo(mat), p = P[i], n = Nn[i], f = formas[qual[i]]; r = g.p.length / 3; feito.set(ch, r);
      g.p.push(me[0] * p[0] + me[4] * p[1] + me[8] * p[2] + me[12], me[1] * p[0] + me[5] * p[1] + me[9] * p[2] + me[13], me[2] * p[0] + me[6] * p[1] + me[10] * p[2] + me[14]); const l = V.norm([nm[0] * n[0] + nm[4] * n[1] + nm[8] * n[2], nm[1] * n[0] + nm[5] * n[1] + nm[9] * n[2], nm[2] * n[0] + nm[6] * n[1] + nm[10] * n[2]]); g.n.push(...l);
      const c = rgb(mat[0] === 'r' && !o.corR ? '#ffffff' : o.cor ? o.cor(p, n, qual[i]) : f.cor); g.c.push(c[0], c[1], c[2]); const u = o.uv && mat[0] === 'r' ? o.uv(p, n, qual[i]) : [0, 0]; g.u.push(u[0] + volta, u[1]); return r;
    };
    const tri = (a, b, c) => { const ms = [a, b, c].map(i => formas[qual[i]].mat || o.mat || 'f'), mat = ms[0] === ms[1] ? ms[0] : ms[2]; let v = [0, 0, 0]; if (mat[0] === 'r' && o.uv) { const u = [a, b, c].map(i => o.uv(P[i], Nn[i], qual[i])[0]), M = max(...u); v = u.map(x => M - x > .5 ? 1 : 0); } const g = this.grupo(mat), t = [poe(a, mat, v[0]), poe(b, mat, v[1]), poe(c, mat, v[2])]; if (neg) t.reverse(); g.i.push(...t); };
    const S = [1, nx, nx * ny], D = [[1, 2], [2, 0], [0, 1]];
    for (const [ba, bb, bc] of blocos) for (let k = max(1, bc); k < fim(bc, nz); k++) for (let j = max(1, bb); j < fim(bb, ny); j++) for (let i = max(1, ba); i < fim(ba, nx); i++) { const q = at(i, j, k), f = F[q] < 0; for (let a = 0; a < 3; a++) { if ((F[q + S[a]] < 0) === f) continue; const u = S[D[a][0]], w = S[D[a][1]], v0 = vi[q - u - w], v1 = vi[q - w], v2 = vi[q], v3 = vi[q - u]; if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) continue; if (f) { tri(v0, v1, v2); tri(v0, v2, v3); } else { tri(v0, v2, v1); tri(v0, v3, v2); } } }
    yield;
  };
  // distâncias prontas para a argila
  const D = {
    bola: (cx, cy, cz, rx, ry = rx, rz = rx) => (x, y, z) => { x = (x - cx) / rx; y = (y - cy) / ry; z = (z - cz) / rz; const a = raiz(x, y, z), b = raiz(x / rx, y / ry, z / rz); return b < 1e-6 ? -min(rx, ry, rz) : a * (a - 1) / b; },
    // tubo por uma curva; raio pode mudar no caminho (t de 0 a 1). ini/fim = corte reto na ponta em vez de arredondado
    tubo: (ps, raio, o = {}) => { const n = o.n || 8, R = typeof raio === 'function' ? raio : () => raio, L = Array.from({ length: n + 1 }, (_, i) => { const q = i / n, t = mix(o.de || 0, o.ate == null ? 1 : o.ate, q); return [...curva(ps, t), R(q)]; }), S = L.slice(1).map((b, i) => { const a = L[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return [a, d, 1 / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1), b[3] - a[3]]; });
      const plano = (p, q) => { const d = V.norm(V.sub(p, q)); return [p, d]; }, F1 = o.fim ? plano(L[n], L[n - 1]) : null, F0 = o.ini ? plano(L[0], L[1]) : null, bx = (j, s) => s * max(...L.map(a => s * a[j] + a[3])), x0 = bx(0, -1), x1 = bx(0, 1), y0 = bx(1, -1), y1 = bx(1, 1), z0 = bx(2, -1), z1 = bx(2, 1);
      return (x, y, z) => { const fx = max(x0 - x, 0, x - x1), fy = max(y0 - y, 0, y - y1), fz = max(z0 - z, 0, z - z1); if (fx + fy + fz > .3) return raiz(fx, fy, fz) + .02; let m = 1e9; for (const [a, d, k, r] of S) { const px = x - a[0], py = y - a[1], pz = z - a[2], t = lim((px * d[0] + py * d[1] + pz * d[2]) * k), q = raiz(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - a[3] - r * t; if (q < m) m = q; }
        for (const P of [F0, F1]) if (P) { const q = (x - P[0][0]) * P[1][0] + (y - P[0][1]) * P[1][1] + (z - P[0][2]) * P[1][2], k = .035, e = max(k - abs(m - q), 0) / k; m = max(m, q) + e * e * k * .25; } return m; }; }
  };
  // formas prontas para placa()
  const F = {
    coracao(s) { const h = new T.Shape(); h.moveTo(0, -s * .9); h.bezierCurveTo(-s * .35, -s * .55, -s, -s * .1, -s, s * .35); h.bezierCurveTo(-s, s * .95, -s * .2, s * .95, 0, s * .4); h.bezierCurveTo(s * .2, s * .95, s, s * .95, s, s * .35); h.bezierCurveTo(s, -s * .1, s * .35, -s * .55, 0, -s * .9); return h; },
    estrela(s, n = 5, k = .5) { return Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n, r = i % 2 ? s * k : s; return [sin(a) * r, cos(a) * r]; }); },
    raio(s) { return [[.1, 1], [-.55, -.1], [-.08, -.1], [-.25, -1], [.55, .22], [.1, .22], [.4, 1]].map(([x, y]) => [x * s, y * s]); },
    circulo(r) { const h = new T.Shape(); h.absarc(0, 0, r, 0, PI * 2); return h; },
    suave(ps, n = 6) { const q = [...ps]; return Array.from({ length: ps.length * n }, (_, i) => { const t = i / n, k = floor(t), f = t - k, m = q.length, p = j => q[(j + m) % m], a = p(k - 1), b = p(k), c = p(k + 1), d = p(k + 2); return [0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3)); }); }
  };

  /* ---------- cabeça ----------
     P(az, el, sai): ponto da cabeça. az = volta (0 = nariz, PI/2 = orelha direita da tela, PI = nuca), el = altura (-PI/2 queixo, PI/2 topo), sai = distância para fora da pele.
     Quem usa: rosto, cabelo, chapéu, óculos. Assim tudo encaixa em qualquer formato de rosto. */
  function cabeca(l, forma) {
    const v = c => (l[c] - 10) / 10, W = 1.02 * (1 + .19 * v('larguraRosto')), H = .93, D = .93;
    const boch = forma.b + .1 * v('bochecha'), mand = forma.m + .16 * v('mandibula'), testa = forma.t + .1 * v('testa'), queixo = forma.q + .17 * v('queixo'), alto = (forma.a || 0) + .06 * v('testa');
    const N = (x, y, z) => V.norm([x / (W * W), y / (H * H), z / (D * D)]);
    function P(az, el, sai = 0) {
      const s = sin(el), c = max(0, cos(el)), ca = cos(az), w = 1 + boch * sino(s, -.38, .46) + mand * sino(s, -.8, .36) + testa * sino(s, .5, .42), r = pow(c, s < 0 ? .72 : .8), sz = sp(ca, .93);
      let x = W * r * w * sp(sin(az), .93), y = H * sp(s, .93), z = D * r * (1 + (w - 1) * .4) * sz * (ca > 0 ? .97 : 1);
      if (y < 0) y -= queixo * suave(.45, 1, -s) * (.3 + .7 * max(0, ca) ** .6); else y *= 1 + alto;
      if (sai) { const n = N(x, y, z); x += n[0] * sai; y += n[1] * sai; z += n[2] * sai; }
      return [x, y, z];
    }
    // direção (x, y, z) para (az, el)
    const ang = (x, y, z) => { const h = hypot(x, y, z) || 1; return [atan2(x, z), asin(lim(y / h, -1, 1))]; };
    const D3 = (d, sai) => { const [a, e] = ang(d[0], d[1], d[2]); return P(a, e, sai); };
    // ponto do rosto na altura/largura x, y (visto de frente)
    function naFrente(x, y, sai = 0) { let a = 0, e = 0; for (let k = 0; k < 14; k++) { const p = P(a, e); a += (x - p[0]) * .9; e += (y - p[1]) * .9; a = lim(a, -1.5, 1.5); e = lim(e, -1.5, 1.5); } return P(a, e, sai); }
    return { P, D: D3, N, ang, naFrente, W, H, Prof: D, queixo, topo: P(0, PI / 2)[1], fundo: P(0, -PI / 2)[1] };
  }

  Object.assign(B, { T, PI, G, lim, mix, suave, sp, sino, acaso, rgb, mistura, tom, claro, css, V, curva, Malha, F, D, cabeca });
})();
