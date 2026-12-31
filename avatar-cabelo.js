/* BONECO 3D, parte 4: cabelo, barba, nariz, orelha e brinco.
   Cada cabelo é uma mistura destas técnicas: degradê (lado raspado), capa (touca de cabelo), tufos (mechinhas curtas),
   longo (mechas que caem), franja, cachos, crespo, dread, trança e puxado (preso). Todas seguem o formato da cabeça. */
(function () {
  'use strict';
  const B = window.AV3, { T, PI, G, mix, lim, suave, acaso, rgb, mistura, tom, V, F, de, v, cor } = B, { sin, cos, abs, min, max, pow, hypot, atan2, asin, sqrt, exp } = Math;
  const dir = (az, el) => [sin(az * G) * cos(el * G), sin(el * G), cos(az * G) * cos(el * G)];   // graus
  const giraAte = (a, b, t) => { const c = lim(V.dot(a, b), -1, 1), w = Math.acos(c); if (w < 1e-3) return b; const s = sin(w); return V.soma(a.map(x => x * sin((1 - t) * w) / s), b, sin(t * w) / s); };
  // linha do cabelo: altura (graus) onde ele termina na testa, na lateral e na nuca
  const linha = (f = 36, lado = 6, nuca = -26) => az => { const a = abs(((az + 180) % 360 + 360) % 360 - 180); return mix(mix(f, lado, suave(38, 70, a)), nuca, suave(96, 128, a)); };
  const ARCO = [0, .09, .16, .36, .55, .68, .8, .92].map((h, i) => ['#e5383b', '#f2812e', '#f5cf18', '#2fa866', '#22b8cf', '#3b6cf6', '#8b5cf6', '#ec5fa3'][i]);

  function tintaDe(l) {
    const c = rgb(cor('corCabelo', l)), m = rgb(cor('corMecha', l)), n = de('mecha', l).n;
    return (t, p, i = 0) => {   // t: 0 na raiz, 1 na ponta; i: número da mecha
      let q = n === 'pontas' ? mistura(c, m, suave(.4, .85, t)) : n === 'raiz' ? mistura(m, c, suave(.12, .5, t)) : n === 'metade' ? (p && p[0] > 0 ? m : c) : n === 'mechas' ? (i % 3 === 1 ? m : c) : n === 'arco-íris' ? rgb(ARCO[((i % 8) + 8) % 8]) : c;
      return tom(q, .82 + .2 * suave(0, .55, t) + (acaso(i * 7.3) - .5) * .1);
    };
  }

  // ---------- técnicas ---------- H = { C: cabeça, tinta, vol: régua de volume, pele, l }
  // touca lisa ou com sulcos. vol: quanto sai da cabeça
  function capa(m, H, o) {
    const b = o.borda || linha(), vol = o.vol || .12, S = o.sulco, topo = o.topo || 90, fim = o.fim || .93;
    m.sup((u, v) => {
      const az = u * 360, t = v / fim, el = mix(topo, b(az), min(1, t)), k = t < 1 ? sqrt(max(0, 1 - pow(t, 7))) : 0, w = (typeof vol === 'function' ? vol(az, el) : vol) * H.vol;
      return H.C.D(dir(az, el), (S ? w * (1 + S.a * cos(u * 2 * PI * S.n + sin(v * 5) * (S.s || 0)) * suave(0, .35, t)) : w) * k - (t >= 1 ? .03 : 0));
    }, o.nu || (S ? S.n * 6 : 40), o.nv || 16, (u, v, p) => { const S1 = S ? Math.round(u * S.n) : 0; return tom(H.tinta(min(1, v * (o.ponta || 1)), p, S1), S ? .9 + .1 * cos(u * 2 * PI * S.n) : 1); }, { mat: 'p' });
  }
  /* cabelo modelado fora (avatar-pecas.js), vestido na cabeça: cada ponto vira direção + altura e é recolocado em cima do crânio
     da pessoa, então serve em qualquer formato de rosto. borda: até onde desce; h: volume */
  function peruca(m, H, nome, o) {
    const b0 = linha(-14, -27, -20), b = az => o.borda(az) - H.cres * mix(9, 30, suave(35, 80, abs(((az + 180) % 360 + 360) % 360 - 180))), k = o.h * H.vol, teto = m.filtro ? .1 : 9;   // com chapéu o cabelo assenta
    m.sup((u, v) => { const az = u * 360; return H.C.D(dir(az, mix(90, b(az) + 9, v)), .012); }, 40, 14, (u, v, p) => tom(H.tinta(.3, p, 0), .7), { mat: 'p' });
    m.peca(nome, [(p, s) => H.tinta(suave(90, 185, s), p, 0)], ['p'], { forma: p => {
      const x = p[0], y = p[1] + .2, z = p[2], L = hypot(x, y, z), az = Math.atan2(x, z) / G, e = Math.asin(y / L) / G, a = b0(az), t = (90 - e) / (90 - a);
      return H.C.D(dir(az, mix(90, b(az), t)), min(teto, max(.035, (L - .7) * k)));
    } });
  }
  // lateral raspada: some aos poucos na pele
  function degrade(m, H, o = {}) {
    const b = o.borda || linha(o.f || 38, 2, o.nuca || -22), alto = o.alto || 46, c = H.tinta(.6, null, 0), forca = o.forca == null ? .96 : o.forca, ini = o.ini || .1;
    m.sup((u, v) => { const az = u * 360, e = b(az); return H.C.D(dir(az, mix(max(e + 2, alto), e, v)), .014 * (1 - v) + .008); }, 72, 14, (u, v) => { const az = u * 360, e = b(az), el = mix(max(e + 2, alto), e, v), a = abs(((az + 180) % 360 + 360) % 360 - 180), r = o.risca && abs(az - 62 - (el - 20) * .55) < 3 && el > 12 ? 0 : 1; return mistura(H.pele, tom(c, .85), r * forca * (a < 60 && !o.tudo ? suave(0, .22, 1 - v) : suave(0, 1, (el - e) / (max(e + 2, alto) - e) * (o.nitido || 1.25) + ini))); }, { mat: 'f' });
  }
  /* mechinhas espalhadas. dentro(az, el): onde nascem; fluxo(d): para onde deitam; comp: comprimento em graus; sobe: quanto a ponta levanta */
  function tufos(m, H, o) {
    const N = o.n || 90, r = o.r || .09, base = o.base == null ? .06 : o.base, nv = o.nv || 7;
    for (let i = 0, k = 0; i < N; i++) {
      const y = 1 - (i + .5) / N * (o.ate || 1.35), a = i * 2.39996 + (o.gira || 0), h = sqrt(max(0, 1 - y * y)), d0 = [sin(a) * h, y, cos(a) * h], [az, el] = H.C.ang(...d0).map(x => x / G); if (!o.dentro(az, el, d0)) continue;
      const s1 = acaso(i * 3 + 1) - .5, s2 = acaso(i * 5 + 2) - .5, s3 = acaso(i * 7 + 3); let f = o.fluxo(d0, az, el, i); f = V.soma(f, V.cruz(d0, f), s1 * (o.solto == null ? .5 : o.solto)); f = V.norm(V.soma(f, d0, -V.dot(f, d0)));
      const comp = (o.comp || 24) * G * (.85 + s3 * .35) * (1 + .3 * H.cres), sobe = ((o.sobe || 0) + max(0, H.cres) * .16) * (.75 + s3 * .5) * (1 + .7 * H.cres), W = o.onda || 0, lat = V.cruz(d0, f), ps = [];
      for (let j = 0; j <= 5; j++) { const t = j / 5, w = comp * (t - .18); let d = V.soma(d0.map(x => x * cos(w)), f, sin(w)); if (W) d = V.soma(d, lat, sin(t * 6.5 + s1 * 6) * W); ps.push(H.C.D(V.norm(d), (base + (o.pe ? sobe * pow(t, .9) : sobe * sin(min(1, t * 1.15) * PI * .62)) + s2 * .02) * H.vol)); }
      const id = k++; m.tubo(ps, t => r * (.9 + s3 * .25) * (t < .3 ? .72 + t : 1.02 - pow((t - .3) / .7, o.fino || 1.8) * (o.ponta || .82)), (t, u, p) => H.tinta(o.t0 ? mix(o.t0, 1, t) : t, p, id), { mat: 'p', nu: 7, nv, ach: o.ach || .7, fora: q => H.C.N(...q) });
    }
  }
  /* cabelo que passa da cabeça. y: altura da ponta; de: a partir de que ângulo (0 = rosto); parte: posição da risca; onda, abre, dentro (ponta virada) */
  function fio(H, o, az, t, sai) {
    const a = ((az + 180) % 360 + 360) % 360 - 180, r = o.parte || 0, lado = o.preso ? 0 : a >= 0 ? 1 : -1, d1 = dir(az, o.solta == null ? -4 : o.solta), z = cos(az * G), y = typeof o.y === 'function' ? o.y(abs(a)) : o.y;
    const d0 = V.norm([r + lado * .05, 1, lim(z * .75, -.55, .62)]), nc = H.C.D(d1, sai), queda = (nc[1] - y) * H.comp, k = lim(1.5 / (1.5 + max(0, queda)), .3, .97);
    if (t <= k) return H.C.D(V.norm(giraAte(d0, d1, t / k)), sai * (.55 + .45 * suave(0, .5, t / k)));
    const f = (t - k) / (1 - k), ab = 1 + (o.abre || 0) * f, aperta = o.fecha ? 1 - o.fecha * suave(.35, 1, f) : 1, tr = z < 0 ? 1 - .16 * suave(0, .7, f) : 1;
    return [nc[0] * ab * aperta, nc[1] - queda * f, (nc[2] * ab * tr + (z > -.1 && z < .5 ? (o.frente || 0) * f : 0)) * (o.fecha ? 1 - o.fecha * .6 * suave(.35, 1, f) : 1)];
  }
  /* mecha esculpida: fita grossa com vincos de fio que correm até a ponta. id muda o desenho dos vincos */
  function mecha(m, H, ps, r, id, o = {}) {
    const k = o.k || 3, f1 = acaso(id * 2.7 + 1) * 3, f2 = acaso(id * 4.1 + 2) - .5, vinco = (a, t) => { const x = 1 - abs(sin(a * k / 2 + f1 + f2 * 1.6 * t)); return x * x * x * suave(.02, .2, t) * (.35 + .65 * suave(-.2, .5, cos(a))); }, T1 = o.tinta || H.tinta;
    return m.tubo(ps, r, (t, u, p) => tom(T1(t, p, id), 1.04 - .34 * vinco(u * 2 * PI, t)), { mat: 'p', nu: 20, nv: 16, ach: .55, fora: q => H.C.N(...q), ...o, fios: (a, t) => 1.03 - (o.fundoVinco || .2) * vinco(a, t) });
  }
  function longo(m, H, o) {
    const de0 = o.de || 58, n = o.n || 26, esq = o.so, vol = (o.vol || .13) * H.vol, r = o.r || .135, fora = (p, t) => V.norm([p[0], t < .4 ? p[1] : 0, p[2]]); o = { ...o, vol };
    const az0 = esq ? esq[0] : de0, az1 = esq ? esq[1] : 360 - de0, C = o.cacho, cam = o.camadas == null ? .3 : o.camadas; let id = 0;
    const linhaDe = (az, sai, corta, s, q) => {
      const ps = [], W = o.onda || 0, tg = [cos(az * G), 0, -sin(az * G)], ot = [sin(az * G), 0, cos(az * G)], fr = o.freq || 12, on = az * .035;   // vizinhas ondulam juntas
      for (let j = 0; j <= q; j++) {
        const t = j / q * corta; let p = fio(H, o, az, t, sai); const w = suave(.2, .5, t);
        p = V.soma(p, tg, sin(t * 5 + on * 2 + s * 2) * .025 * w); if (W) p = V.soma(V.soma(p, tg, sin(t * fr + on + s * .5) * W * w), ot, cos(t * fr + on + s * .5) * W * .7 * w);
        if (C) { const g = t * C.v * 2 * PI + s * 6; p = V.soma(V.soma(p, tg, sin(g) * C.a * w), ot, cos(g) * C.a * w); }
        ps.push(p);
      } return ps;
    };
    // forro: o cabelo de dentro, que se vê pela frente atrás do pescoço. É feito de mechas também, com pontas soltas, nunca um pano reto
    if (o.fundo !== false) {
      const nf = Math.round(n * (C ? .8 : .62)), ate = C ? .5 : .98, onde = u => { const x = u * nf, i = min(nf - 1, Math.floor(x)); return [i, x - i, acaso(i * 9 + 5)]; };
      m.sup((u, w) => { const [, x, s] = onde(u), az = mix(az0, az1, u), pt = pow(abs(x * 2 - 1), 1.7), t = w * (ate - s * .07 - pt * (C ? .06 : .13)), k = suave(.3, .6, t), on = az * .035; let p = fio(H, o, az, t, vol * mix(.4, .62 - .4 * pt, k)); if (o.onda) p = V.soma(p, [cos(az * G), 0, -sin(az * G)], sin(t * (o.freq || 12) + on) * o.onda * k); return p; },
        nf * 6, 18, (u, w, p) => { const [i, x] = onde(u); return tom(H.tinta(w * ate, p, i), .74 - .2 * pow(abs(x * 2 - 1), 2)); }, { mat: 'p' });
      if (C) for (let i = 0; i < nf; i++) { const s = acaso(i + 71); m.tubo(linhaDe(mix(az0 + 4, az1 - 4, (i + .5) / nf), vol * .3, .97 - s * .1, s, 32), t => r * .95 * (1 - pow(t, 5) * .6), (t, u, p) => tom(H.tinta(t, p, i + 3), .74), { mat: 'p', nu: 6, nv: 44, fora }); }
    }
    if (C) { for (let i = 0; i < n; i++) { const s = acaso(i + 4), s2 = acaso(i * 3 + 8); m.tubo(linhaDe(mix(az0, az1, (i + .5) / n), vol + (s2 - .5) * .05, 1 - s * (o.pontas == null ? .05 : o.pontas), s, 40), t => r * (1 - pow(t, 5) * (o.bico == null ? .6 : o.bico)) * (.9 + s * .2), (t, u, p) => tom(H.tinta(t, p, i), .9 + .14 * cos(u * 2 * PI)), { mat: 'p', nu: 7, nv: 60, fora }); } return; }
    // duas camadas de mechas de larguras diferentes: a de baixo chega na ponta, a de cima para antes, cada uma num lugar
    for (const [c, qtd, lg] of [[0, .5, 1.75], [1, .46, 1.45]]) {
      const N = max(3, Math.round(n * qtd)), larg = Array.from({ length: N }, (_, i) => .7 + acaso(i * 5 + c * 31 + 3) * .75), tot = larg.reduce((a, b) => a + b); let soma = 0;
      for (let i = 0; i < N; i++) {
        const u = (soma + larg[i] / 2) / tot, s = acaso(i + 4 + c * 17), L = r * lg * larg[i] * (N ? 1 : 1), bei = min(u, 1 - u) * N; soma += larg[i]; id++;
        const corta = c ? 1 - cam * (.25 + s * .75) : 1 - s * (o.pontas == null ? .07 : o.pontas * 1.3), fino = o.bico == null ? .9 : max(.55, o.bico * 1.5);
        mecha(m, H, linhaDe(mix(az0, az1, u), vol * (c ? 1.02 : .72) + (acaso(i * 3 + c) - .5) * .03, corta, s, 11), t => L * (.5 + .5 * suave(0, .25, t)) * (1 - pow(t, c ? 2.6 : 3.4) * fino), id, { nv: 20, fora, ach: .42, k: larg[i] > 1 ? 4 : 3, tinta: (t, p, i) => tom(H.tinta(t * corta, p, i), c ? 1 : .93) });
      }
    }
  }
  // mechas na testa. fim(az): altura onde param; varre: inclinação para o lado
  function franja(m, H, o = {}) {
    const n0 = o.n || 11, a0 = o.de == null ? -60 : o.de, a1 = o.ate == null ? 60 : o.ate, r = o.r || .135, vol = (o.vol || .11) * H.vol, n = r < .09 ? n0 : max(2, Math.round(n0 * .8)), larg = Array.from({ length: n }, (_, i) => .75 + acaso(i * 7 + n) * .6), tot = larg.reduce((a, b) => a + b, 0); let soma = 0;
    for (let i = 0; i < n; i++) {
      const u = (soma + larg[i] / 2) / tot, az = mix(a0 - 4, a1 + 4, u), s = acaso(i + 31), e = (typeof o.fim === 'function' ? o.fim(az, u) : o.fim == null ? 17 : o.fim) + (s - .5) * (o.solto == null ? 5 : o.solto), d0 = V.norm([(o.parte || 0) + sin(az * G) * .3, 1, .22]), ps = [], L = r * 1.18 * larg[i], cv = (s - .5) * 7 + (o.varre || 0) * .3; soma += larg[i];
      for (let j = 0; j <= 8; j++) { const t = j / 8, d1 = dir(az + (o.varre || 0) + cv * t * t, e); ps.push(H.C.D(V.norm(giraAte(d0, d1, t)), vol * (.5 + .75 * sin(min(1, t * 1.1) * PI * .72)) + (i % 2) * .022)); }
      mecha(m, H, ps, t => L * (.6 + .4 * suave(0, .3, t)) * (1 - pow(t, 3) * min(.95, (o.bico == null ? .55 : o.bico) * 1.35)), i + 40, { nv: 13, ach: .5, tinta: (t, p, i) => H.tinta(t * .85, p, i) });
    }
  }
  function mola(m, H, c, d, r, t, id, voltas = 1.7) {   // cachinho: uma mola pequena em pé na cabeça
    const n = V.norm(d), a = V.norm(V.cruz(n, abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), b = V.cruz(n, a), g = acaso(id) * 6, ps = []; for (let j = 0; j <= 14; j++) { const k = j / 14, w = g + k * voltas * 2 * PI, R = r * (.72 + .28 * sin(k * PI)); ps.push(V.soma(V.soma(V.soma(c, a, sin(w) * R), b, cos(w) * R), n, (k - .5) * r * 1.5)); }
    m.tubo(ps, k => t * (1 - .45 * pow(abs(k - .5) * 2, 3)), (k, u, p) => tom(H.tinta(.35 + k * .6, p, id), .8 + .26 * k), { mat: 'p', nu: 7, nv: 15 });
  }
  const espalha = (N, ate, fn) => { for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * ate, a = i * 2.39996, h = sqrt(max(0, 1 - y * y)), d = [sin(a) * h, y, cos(a) * h]; fn(d, i, atan2(d[0], d[2]) / G, asin(y) / G); } };
  function cachos(m, H, o) { const b = o.borda; capa(m, H, { borda: b, vol: (o.vol || .14) * .75 }); espalha(o.n || 110, o.ate || 1.4, (d, i, az, el) => { if (el < b(az) + (o.margem || 3)) return; mola(m, H, H.C.D(d, (o.vol || .14) * H.vol * (1 + .6 * H.cres) * (.85 + acaso(i) * .35)), d, (o.r || .1) * (.85 + acaso(i + 9) * .35), o.t || .05, i); }); }
  // crespo: superfície fofa com gominhos irregulares de dois tamanhos (0 = fundo do vinco, 1 = topo do gominho)
  const H3 = (x, y, z, k) => { const n = sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3) * 43758.5453; return n - Math.floor(n); };
  function gomos(x, y, z) {
    const a = Math.floor(x - .5), b = Math.floor(y - .5), c = Math.floor(z - .5); let m1 = 9, m2 = 9;
    for (let i = a; i <= a + 1; i++) for (let j = b; j <= b + 1; j++) for (let k = c; k <= c + 1; k++) { const X = i + .5 + (H3(i, j, k, 1) - .5) * .7 - x, Y = j + .5 + (H3(i, j, k, 2) - .5) * .7 - y, Z = k + .5 + (H3(i, j, k, 3) - .5) * .7 - z, d = X * X + Y * Y + Z * Z; if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; }
    const w = lim((sqrt(m2) - sqrt(m1)) * 2.2, 0, 1); return w * (2 - w);
  }
  const fofo = (p, g) => .62 * gomos(p[0] / g, p[1] / g, p[2] / g) + .38 * gomos(p[0] / g * 2.1 + 7, p[1] / g * 2.1, p[2] / g * 2.1);
  function crespo(m, H, o) {
    const b = o.borda, f0 = typeof o.vol === 'function' ? o.vol : () => o.vol, g = (o.r || .085) * 2.5, alt = g * .42; let ult = 0;
    m.sup((u, w) => {
      const az = u * 360, t = min(1, w / .96), e = mix(90, b(az), t), d = dir(az, e), q = H.C.D(d, f0(az, e) * (1 + .45 * H.cres) * H.vol * sqrt(max(0, 1 - pow(t, 6)))); if (w > .97) { ult = 0; return H.C.D(d, -.03); }
      ult = fofo(q, g); return V.soma(q, d, (ult - .75) * alt * (.35 + .65 * suave(1, .8, t)));
    }, o.nu || 170, o.nv || 66, (u, w, p) => tom(H.tinta(.35 + ult * .55, p, 0), .62 + .46 * ult), { mat: 'p' });
  }
  function dread(m, H, ps, r, i) { m.tubo(ps, t => r * (.92 + .1 * cos(t * 60)) * (1 - pow(t, 8) * .5), (t, u, p) => tom(H.tinta(t, p, i), .9 + .14 * cos(t * 60)), { mat: 'p', nu: 7, nv: 26 }); }
  // trança: dois fios de gominhos cruzados
  function tranca(m, H, ps, r, i0 = 0, prende) { const n = Math.max(5, Math.round(ps.reduce((s, p, i) => i ? s + hypot(...V.sub(p, ps[i - 1])) : 0, 0) / (r * .95))); for (let i = 0; i < n; i++) { const t = i / n, p = B.curva(ps, t), q = B.curva(ps, min(1, t + .02)), d = V.norm(V.sub(q, p)), l = V.norm(V.cruz(d, V.norm([p[0] * .2, .1, p[2] || 1]))), s = i % 2 ? 1 : -1, k = r * (1 - .35 * t), c = V.soma(p, l, s * k * .42); m.tubo([V.soma(V.soma(c, d, -k * .8), l, s * k * .35), c, V.soma(V.soma(c, d, k * .8), l, -s * k * .45)], w => k * (.45 + .35 * sin(w * PI)), (w, u, z) => H.tinta(t, z, i0 + i % 2), { mat: 'p', nu: 7, nv: 6 }); } const f = ps[ps.length - 1], a = ps[ps.length - 2], d = V.norm(V.sub(f, a)); m.bola(...f, r * .62, r * .5, r * .62, prende || '#ec5fa3', 'b'); m.tubo([f, V.soma(f, d, r * 1.1), V.soma(f, d, r * 2)], w => r * .55 * (1 - w * .75), (w, u, p) => H.tinta(1, p, i0), { mat: 'p' }); }
  // cabelo preso: mechas da linha do cabelo até um ponto. risca = repartido no meio
  function puxado(m, H, alvo, o = {}) {
    const b = o.borda || linha(37, 4, -28), n = o.n || 30, vol = o.vol || .055, d1 = V.norm(alvo); capa(m, H, { borda: b, vol, ponta: .5, fim: .96 });
    for (let i = 0; i < n; i++) { const az = i / n * 360 + 4, d0 = dir(az, b(az) + 1), ps = [], A = o.dois ? V.norm([(d0[0] >= 0 ? 1 : -1) * abs(alvo[0]), alvo[1], alvo[2]]) : d1; for (let j = 0; j <= 7; j++) ps.push(H.C.D(V.norm(giraAte(d0, A, j / 7)), vol * H.vol * (.55 + .5 * suave(0, .3, j / 7)))); m.tubo(ps, t => .1 * (.55 + .45 * suave(0, .25, t)) * (1 - .45 * t), (t, u, p) => H.tinta(t * .5, p, i), { mat: 'p', nu: 7, nv: 9, ach: .42, fora: q => H.C.N(...q) }); }
    if (o.dois) m.tubo([0, 1, 2, 3, 4, 5].map(j => H.C.D(dir(0, 38 + j * 28), vol * H.vol * .95)), .012, tom(H.pele, .8), { nu: 6 });
  }
  function coque(m, H, p, r, i = 0) { m.em({ x: p[0], y: p[1], z: p[2], rx: 24 }, () => { m.sup((u, w) => { const a = u * 2 * PI, b = w * PI, s = 1 + .07 * cos(a * 7 + w * 7); return [r * s * sin(b) * sin(a), r * .86 * cos(b), r * s * sin(b) * cos(a)]; }, 44, 16, (u, w, q) => tom(H.tinta(.3 + w * .5, q, i), .88 + .14 * cos(u * 2 * PI * 7 + w * 7)), { mat: 'p' }); m.anel(0, -r * .72, 0, r * .58, r * .16, H.tinta(.2, null, i), 'p', { gx: 90 }); }); }
  const frente = () => [0, 0, 1], doRedemoinho = d => V.soma(d, V.norm([0, .82, -.55]), -1.1), topo = b => (az, el) => el > b(az), LISO = { borda: linha(35, 0, -30), vol: .11 };

  // ---------- os cabelos ----------
  const CAB = {
    curto: (m, H) => { degrade(m, H); capa(m, H, { borda: linha(37, 31, 24), vol: .1 }); tufos(m, H, { n: 215, ate: .92, dentro: topo(linha(33, 27, 21)), fluxo: frente, comp: 21, r: .088, sobe: .1, base: .06, solto: .7 }); },
    'curto arredondado': (m, H) => { const b = linha(38, 5, -24); capa(m, H, { borda: b, vol: .13 }); tufos(m, H, { n: 190, ate: 1.4, dentro: topo(linha(43, 12, -18)), fluxo: doRedemoinho, comp: 30, r: .115, sobe: .05, base: .085, ach: .6, solto: .25 }); },
    'ondulado curto': (m, H) => { const b = linha(38, 7, -22); capa(m, H, { borda: b, vol: .13 }); tufos(m, H, { n: 135, ate: 1.4, dentro: topo(linha(46, 16, -16)), fluxo: doRedemoinho, comp: 38, r: .135, sobe: .1, base: .1, onda: .085, solto: .5 }); },
    'cachinhos curtos': (m, H) => { degrade(m, H); cachos(m, H, { borda: linha(35, 28, 20), vol: .15, n: 125, ate: .95, r: .085, t: .07 }); },
    raspado: (m, H) => degrade(m, H, { alto: 89, forca: .82, nitido: 3.2, tudo: 1, ini: .02 }),
    'raspado com risca': (m, H) => degrade(m, H, { alto: 89, forca: .82, nitido: 3.2, tudo: 1, ini: .02, risca: 1 }),
    topete: (m, H) => { degrade(m, H); capa(m, H, { borda: linha(38, 30, 22), vol: .12 }); const A = 1 + .65 * H.cres; for (let i = 0; i < 17; i++) { const u = i / 16, a = mix(-52, 52, u), s = acaso(i), k = cos(a * G * 1.2), ps = [H.C.D(dir(a, 35), .02), H.C.D(dir(a * .96, 45), .2 * k * A + .07), H.C.D(dir(a * .9, 62), (.42 * k * A + .08) * H.vol), H.C.D(V.norm([sin(a * G) * .62, 1, -.12]), (.4 * k * A + .07) * H.vol), H.C.D(V.norm([sin(a * G) * .62, .85, -.62]), .2 * k + .08), H.C.D(V.norm([sin(a * G) * .6, .6, -.95]), .05)]; mecha(m, H, ps, t => .14 * (.55 + .5 * sin(min(1, t * 1.4) * PI * .8)) * (.9 + s * .3), i, { nv: 18, ach: .6 }); } },
    'bagunçado': (m, H) => peruca(m, H, 'cabelo', { borda: linha(17, -8, -30), h: 1.15 }),
    mullet: (m, H) => { longo(m, H, { de: 116, y: -1.42, n: 15, vol: .1, onda: .035, abre: .04, preso: 1 }); capa(m, H, { borda: linha(37, 12, -18), vol: .12 }); tufos(m, H, { n: 165, ate: 1.25, dentro: topo(linha(43, 18, -8)), fluxo: doRedemoinho, comp: 27, r: .11, sobe: .15, base: .08, solto: .6 }); },
    'crespo curto': (m, H) => { degrade(m, H); crespo(m, H, { borda: linha(37, 26, 16), vol: .12, r: .072, n: 420 }); },
    arrepiado: (m, H) => { degrade(m, H, { alto: 40 }); capa(m, H, { borda: linha(37, 26, 14), vol: .1 }); tufos(m, H, { n: 120, ate: .95, dentro: topo(linha(33, 24, 12)), fluxo: d => [d[0] * .4, .9, d[2] * .3 + .35], comp: 16, r: .115, sobe: .4, base: .04, pe: 1, solto: .4, ponta: .97, fino: 1.3 }); },
    'careca com lados': (m, H) => { const b = linha(20, 2, -28); m.sup((u, w) => { const az = mix(66, 294, u), e = mix(24 - 8 * cos((u - .5) * 2 * PI), b(az), w), k = sqrt(max(0, 1 - pow(abs(w * 2 - 1), 5))) * suave(0, .05, min(u, 1 - u)); return H.C.D(dir(az, e), .11 * H.vol * k - .01); }, 60, 12, (u, w, p) => H.tinta(w, p, Math.floor(u * 20)), { mat: 'p' }); tufos(m, H, { n: 240, ate: 1.45, dentro: (a, e) => abs(a) > 68 && e < 17 && e > b(a) + 2, fluxo: () => [0, -1, 0], comp: 20, r: .085, sobe: .06, base: .07, solto: .5 }); },
    chanel: (m, H) => { longo(m, H, { de: 50, y: a => -.72 - .1 * suave(60, 120, a), parte: -.28, vol: .15, fecha: .1, pontas: .02, bico: .45 }); franja(m, H, { de: -56, ate: 60, parte: -.28, n: 11, varre: 6, fim: a => 20 + abs(a + 16) * .06 - (a > 10 ? (a - 10) * .5 : (a < -40 ? 14 : 0)) + 14 * suave(-10, -40, a) }); },
    'chanel com franja': (m, H) => { longo(m, H, { de: 54, y: a => -.72 - .1 * suave(60, 120, a), vol: .15, fecha: .1, pontas: .02, bico: .45 }); franja(m, H, { fim: 17, solto: 2 }); },
    'médio': (m, H) => { longo(m, H, { de: 52, y: -1.18, parte: -.25, vol: .14, onda: .025, pontas: .08 }); franja(m, H, { de: -34, ate: 62, parte: -.25, n: 9, varre: 8, fim: a => 34 - (a + 34) * .5 }); franja(m, H, { de: -64, ate: -36, parte: -.25, n: 4, fim: a => 8 + (a + 64) * .8 }); },
    'liso com franja': (m, H) => { longo(m, H, { de: 56, y: -2.05, n: 28, abre: .03 }); franja(m, H, { fim: 17, solto: 2.5, n: 12 }); },
    'liso longo': (m, H) => { longo(m, H, { de: 50, y: -2.05, n: 29, parte: -.25, abre: .03 }); franja(m, H, { de: -30, ate: 62, parte: -.25, n: 9, varre: 8, fim: a => 36 - (a + 30) * .52 }); franja(m, H, { de: -64, ate: -34, parte: -.25, n: 4, fim: a => 6 + (a + 64) * .9 }); },
    'liso longo repartido': (m, H) => { longo(m, H, { de: 46, y: -2.05, n: 29, abre: .03 }); for (const s of [-1, 1]) franja(m, H, { de: s * 14, ate: s * 64, n: 6, fim: a => 44 - abs(a) * .62 }); },
    'ondulado longo': (m, H) => { longo(m, H, { de: 50, y: -2.0, n: 27, parte: -.25, onda: .075, vol: .16, abre: .06, r: .145 }); franja(m, H, { de: -30, ate: 62, parte: -.25, n: 9, varre: 8, vol: .13, fim: a => 36 - (a + 30) * .52 }); franja(m, H, { de: -64, ate: -34, parte: -.25, n: 4, vol: .13, fim: a => 6 + (a + 64) * .9 }); },
    'cacheado longo': (m, H) => { longo(m, H, { de: 52, y: -1.9, vol: .2, cacho: { v: 6, a: .07 }, n: 21, r: .108, abre: .08 }); capa(m, H, { borda: linha(36, 8, -10), vol: .15 }); tufos(m, H, { n: 90, ate: 1.1, dentro: topo(linha(52, 28, 12)), fluxo: doRedemoinho, comp: 40, r: .115, onda: .11, sobe: .12, base: .13 }); },
    cacheado: (m, H) => { longo(m, H, { de: 54, y: -.95, n: 19, vol: .22, cacho: { v: 3.6, a: .08 }, r: .11, abre: .1 }); cachos(m, H, { borda: linha(32, 10, -14), vol: .22, n: 120, ate: 1.25, r: .115, t: .092 }); },
    'black power': (m, H) => crespo(m, H, { borda: linha(36, -4, -28), vol: (a, e) => .5 + .14 * sin(max(0, e) * G), r: .1, n: 560 }),
    'black com faixa': (m, H) => { crespo(m, H, { borda: linha(46, 12, -24), vol: (a, e) => .5 * suave(0, 30, e - linha(46, 12, -24)(a)) + .06, r: .1, n: 540 }); const c = cor('corAcessorio', H.l); m.sup((u, w) => H.C.D(dir(u * 360, linha(42, 10, -26)(u * 360) + (w - .5) * 15), .07 * sqrt(max(0, 1 - pow(abs(w * 2 - 1), 4))) + .005), 50, 8, c); m.em({ y: 1.0, z: 1.02, rx: 20, s: 1.25 }, () => { for (const s of [-1, 1]) m.bola(s * .15, .05, 0, .16, .1, .07, c, 'f', { gz: s * 25 }); m.bola(0, .03, .03, .07, .07, .07, c); }); },
    'dreads longos': (m, H) => { capa(m, H, { borda: linha(37, 6, -20), vol: .1 }); const o = { y: -1.65, vol: .14, solta: 2 }; let k = 0; for (const [n, d0, s, y] of [[23, 56, .15, -1.7], [17, 66, .23, -1.45]]) for (let i = 0; i < n; i++) { const az = mix(d0, 360 - d0, i / (n - 1)), q = { ...o, y: y - acaso(k) * .25, abre: .06 + acaso(k + 5) * .06 }, ps = []; for (let j = 0; j <= 9; j++) ps.push(fio(H, q, az, j / 9, s * H.vol)); dread(m, H, ps, .078, k++); } for (let i = 0; i < 7; i++) { const az = mix(-52, 52, i / 6), ps = []; for (let j = 0; j <= 6; j++) ps.push(H.C.D(V.norm(giraAte([0, 1, .1], dir(az * 1.25, 28 - abs(az) * .55 + acaso(i) * 6), j / 6)), .17 * H.vol)); dread(m, H, ps, .078, k++); } },
    'lateral raspada': (m, H) => { degrade(m, H, { alto: 50 }); capa(m, H, { borda: az => ((az + 180) % 360 + 360) % 360 - 180 > 0 ? linha(37, 6, -10)(az) : linha(40, 38, 30)(az), vol: .11 }); longo(m, H, { so: [40, 168], y: a => -.95 - .2 * suave(60, 120, a), parte: -.42, n: 16, vol: .16, onda: .02 }); franja(m, H, { de: -26, ate: 62, parte: -.42, n: 9, varre: 12, vol: .14, fim: a => 34 - (a + 26) * .5 }); },
    coque: (m, H) => { puxado(m, H, [0, .93, -.4]); coque(m, H, H.C.D(V.norm([0, .93, -.4]), .3), .37); },
    'frida com flores': (m, H) => { puxado(m, H, [0, .7, -.75], { dois: 0 }); const ps = []; for (let j = 0; j <= 10; j++) { const a = mix(-96, 96, j / 10); ps.push(H.C.D(V.norm([sin(a * G), cos(a * G) * .95, .18]), .1)); } tranca(m, H, ps, .15); [['#e5383b', -42, .2], ['#ffcf3f', -20, .17], ['#ec5fa3', 2, .21], ['#f2812e', 24, .17], ['#e5383b', 45, .19]].forEach(([c, a, r]) => { const p = H.C.D(V.norm([sin(a * G), cos(a * G) * .9, .34]), .16); m.em({ x: p[0], y: p[1], z: p[2], rx: 20, rz: -a * .8 }, () => B.flor(m, r, c)); }); },
    careca: () => {},
    moicano: (m, H) => { degrade(m, H, { alto: 60, forca: .7 }); for (let i = 0; i < 15; i++) { const w = mix(34, 206, i / 14), s = acaso(i), al = (.42 + .2 * sin(i / 14 * PI)) * H.vol * (1 + .6 * H.cres); for (const x of [-.09, .09]) { const d = V.norm([x, sin(w * G), cos(w * G)]), a = H.C.D(d, -.02), n = V.norm([d[0] * .3, d[1], d[2]]), f = [0, -cos(w * G) * -.2, -.12]; m.tubo([a, V.soma(a, n, al * .5), V.soma(V.soma(a, n, al * (.95 + s * .18)), f, .9)], t => .125 * (1 - pow(t, 2.2) * .85), (t, u, p) => H.tinta(t, p, i), { mat: 'p', nu: 8, nv: 9, ach: .8 }); } } },
    'dois coques': (m, H) => { puxado(m, H, [.62, .84, -.1], { dois: 1 }); for (const s of [-1, 1]) coque(m, H, H.C.D(V.norm([s * .62, .84, -.1]), .2), .29, s > 0 ? 0 : 1); },
    'rabo de cavalo': (m, H) => { puxado(m, H, [0, .62, -.85]); const p = H.C.D(V.norm([0, .62, -.85]), .12); m.em({ x: p[0], y: p[1], z: p[2], rx: -48 }, () => m.anel(0, 0, 0, .13, .055, cor('corAcessorio', H.l), 'b', { gx: 90 })); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = i ? .1 : 0, x = sin(a) * r, y = cos(a) * r, s = acaso(i); mecha(m, H, [V.soma(p, [x * .6, y * .6, .02]), V.soma(p, [x * 1.5, .1 + y, -.3]), V.soma(p, [x * 2, -.35 * H.comp + y, -.5 - s * .08]), V.soma(p, [x * 2.1 + (s - .5) * .1, -1.0 * H.comp, -.42]), V.soma(p, [x * 1.1, (-1.62 - s * .15) * H.comp, -.26])], t => .125 * (.6 + .5 * sin(min(1, t * 1.5) * PI * .7)) * (1 - pow(t, 4) * .8), i, { ach: 1, nv: 18, tinta: (t, q, i) => H.tinta(.2 + t * .8, q, i) }); } },
    'marias-chiquinhas': (m, H) => { puxado(m, H, [.93, .2, -.32], { dois: 1 }); franja(m, H, { fim: 20, n: 9, de: -44, ate: 44, vol: .09 }); for (const s of [-1, 1]) { const p = H.C.D(V.norm([s * .93, .2, -.32]), .1); m.bola(p[0], p[1], p[2], .11, .11, .11, cor('corAcessorio', H.l), 'b'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .1 : 0, x = sin(a) * r, z = cos(a) * r, k = acaso(i + 3); mecha(m, H, [p, V.soma(p, [s * (.22 + x), .06, z]), V.soma(p, [s * (.36 + x * 1.6), -.45 * H.comp, z * 1.7]), V.soma(p, [s * (.3 + x * 1.6), -1.0 * H.comp, z * 1.6 + .05]), V.soma(p, [s * (.2 + x * .7), (-1.5 - k * .12) * H.comp, z + .1])], t => .125 * (.55 + .55 * sin(min(1, t * 1.6) * PI * .68)) * (1 - pow(t, 4) * .8), i, { ach: 1, tinta: (t, q, i) => H.tinta(.2 + t * .8, q, i) }); } } },
    'tranças': (m, H) => { puxado(m, H, [.8, -.12, -.5], { dois: 1 }); for (const s of [-1, 1]) { const p = H.C.D(V.norm([s * .8, -.12, -.5]), .06); tranca(m, H, [p, V.soma(p, [s * .16, -.32 * H.comp, .06]), V.soma(p, [s * .2, -.85 * H.comp, .2]), V.soma(p, [s * .14, -1.5 * H.comp, .32])], .17, 0, cor('corAcessorio', H.l)); } },
    'dois puffs crespos': (m, H) => { puxado(m, H, [.72, .74, -.1], { dois: 1 }); for (const s of [-1, 1]) { const c = H.C.D(V.norm([s * .72, .74, -.1]), .3 * H.vol); let q = 0; m.sup((u, w) => { const d = dir(u * 360, 90 - w * 180), a = V.soma(c, d, .38); q = fofo(a, .19); return V.soma(a, d, (q - .6) * .08); }, 70, 38, (u, w, p) => tom(H.tinta(.35 + q * .55, p, 0), .62 + .46 * q), { mat: 'p' }); m.anel(...H.C.D(V.norm([s * .72, .74, -.1]), .03), .2, .045, cor('corAcessorio', H.l), 'b', { gx: 62, gy: s * 12 }); } },
    'espetado de anime': (m, H) => { capa(m, H, { borda: linha(38, 2, -26), vol: .13 }); tufos(m, H, { n: 74, ate: 1.4, dentro: topo(linha(40, 8, -18)), fluxo: d => [d[0] * .7, .55, d[2] * .4 - .5], comp: 26, r: .21, sobe: .62, base: .02, pe: 1, solto: .5, ponta: .985, fino: 1.15, ach: .75 }); franja(m, H, { n: 7, de: -50, ate: 50, r: .17, fim: (a, u) => 22 - (Math.round(u * 6) % 2) * 12, vol: .15, bico: .96, solto: 3 }); },
    chamas: (m, H) => { const f0 = H.tinta; const T2 = (t, p, i) => mistura(mistura(f0(t, p, i), '#ffd23f', suave(.35, .75, t) * .75), '#fff6cf', suave(.85, 1, t) * .5); capa(m, H, { borda: linha(38, 4, -24), vol: .14 }); const H2 = { ...H, tinta: T2 }; tufos(m, H2, { n: 82, ate: 1.35, dentro: topo(linha(36, 8, -16)), fluxo: d => [-d[0] * .25, 1, -d[2] * .2 - .12], comp: 30, r: .19, sobe: .6, base: .04, pe: 1, solto: .35, ponta: .985, fino: 1.2, onda: .09 }); }
  };

  // ---------- cabelos do dia a dia (31/12) ----------
  // risca: arcos que saem de uma linha da cabeça. liga(d0, d1): mecha deitada no crânio, com altura h(t)
  const liga = (m, H, d0, d1, r, h, id, o = {}) => { const ps = [], n = o.q || 8; for (let j = 0; j <= n; j++) { const t = j / n; ps.push(H.C.D(V.norm(giraAte(V.norm(d0), V.norm(d1), t)), h(t) * H.vol)); } mecha(m, H, ps, t => r * (.55 + .5 * suave(0, .22, t)) * (1 - pow(t, o.p || 3) * (o.fino == null ? .8 : o.fino)), id, { nv: 14, ach: .5, ...o.mecha, tinta: o.t0 == null ? undefined : (t, p, i) => H.tinta(mix(o.t0, 1, t), p, i) }); };
  // mechas do redemoinho até a borda, em volta da cabeça toda
  const leque = (m, H, o) => { const b = o.borda, n = o.n || 30, a0 = o.de || 0, a1 = 360 - a0; for (const c of [0, 1]) for (let i = 0; i < n; i++) { const s = acaso(i * 3 + c * 50), az = mix(a0, a1, (i + (c ? .5 : 0)) / n) + (s - .5) * 5, e = b(az) + (c ? 12 + s * 14 : (s - .5) * (o.solto == null ? 5 : o.solto)); liga(m, H, [o.parte || 0, 1, o.coroa == null ? -.12 : o.coroa], dir(az, e), (o.r || .15) * (.85 + s * .35), t => (o.vol || .13) * (.6 + .55 * sin(min(1, t * 1.08) * PI * .75)) + c * .02, i + c * 60, { fino: o.fino == null ? .72 : o.fino, p: 3.4 }); } };
  // para trás, saindo da testa. sobe: altura do volume na frente
  const paraTras = (m, H, o = {}) => { const A = 1 + .8 * H.cres, ate = o.ate || 62, n = o.n || 17; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = mix(-ate, ate, u), s = acaso(i + 3), k = cos(a * G * .9); liga(m, H, dir(a, mix(37, o.lado == null ? 22 : o.lado, suave(38, 70, abs(a)))), [sin(a * G) * (o.larg || .62), o.fim == null ? .12 : o.fim, -1], .15 * (.9 + s * .3), t => .05 + (o.sobe || .14) * k * A * sin(min(1, t * 1.7) * PI * .72) * (1 - .45 * t) + (s - .5) * .015, i, { q: 10, fino: .6, mecha: { nv: 20 } }); } };
  const sob = (m, p) => !!(m.filtro && m.filtro(...p));   // está embaixo do chapéu?
  // rabo de cavalo em qualquer lugar. cai: caminho a partir do elástico
  const rabo = (m, H, alvo, cai, o = {}) => {
    const d = V.norm(alvo), p = H.C.D(d, o.sai || .12), n = o.n || 13; if (!sob(m, p)) m.em({ x: p[0], y: p[1], z: p[2], ry: atan2(d[0], d[2]) / G, rx: -asin(d[1]) / G }, () => m.anel(0, 0, 0, .13, .055, cor('corAcessorio', H.l), 'b'));
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? .1 : 0, x = sin(a) * r, y = cos(a) * r, s = acaso(i), C = o.cacho, ps = [V.soma(p, [x * .5, y * .5, 0])], q = C ? 34 : 7; for (let j = 1; j <= q; j++) { const t = j / q, c = B.curva([[0, 0, 0], ...cai], t), ab = (o.abre || 2) * sin(min(1, t * 1.35) * PI * .72), g = t * (C ? C.v : 0) * 2 * PI + s * 6; ps.push(V.soma(p, [c[0] + x * ab + (C ? sin(g) * C.a : (s - .5) * .1 * t), (c[1] - (s * .16) * t) * (c[1] < 0 ? H.comp : 1), c[2] + y * ab + (C ? cos(g) * C.a : 0)])); }
      if (C) m.tubo(ps, t => .1 * (o.r || 1) * (1 - pow(t, 5) * .6), (t, u, w) => tom(H.tinta(.2 + t * .8, w, i), .9 + .14 * cos(u * 2 * PI)), { mat: 'p', nu: 7, nv: 48 }); else mecha(m, H, ps, t => .125 * (o.r || 1) * (.6 + .5 * sin(min(1, t * 1.5) * PI * .7)) * (1 - pow(t, 4) * .8), i, { ach: 1, nv: 18, tinta: (t, w, i) => H.tinta(.2 + t * .8, w, i) }); }
  };
  const cortina = (m, H, fim, o = {}) => { for (const s of [-1, 1]) franja(m, H, { de: s * 8, ate: s * 66, n: 6, varre: s * 4, vol: .13, fim: a => fim - abs(a) * (o.cai || .55), solto: 3, ...o }); };
  const fininhas = (m, H, ps, r, i) => m.tubo(ps, t => r * (.8 + .26 * abs(sin(t * 58))) * (1 - pow(t, 10) * .5), (t, u, p) => tom(H.tinta(t, p, i), .74 + .34 * abs(sin(t * 58 + (u > .5 ? .5 : 0)))), { mat: 'p', nu: 6, nv: 62 });
  Object.assign(CAB, {
    'social com risca': (m, H) => {
      degrade(m, H, { alto: 52, nitido: 1.9 }); capa(m, H, { borda: linha(37, 20, 4), vol: .1 }); const A = 1 + .6 * H.cres;
      for (let i = 0; i < 15; i++) { const w = mix(40, 172, i / 14), s = acaso(i), f = suave(75, 40, w); liga(m, H, [-.5, sin(w * G), cos(w * G)], [.95, mix(.32, .06, i / 14) + (s - .5) * .08, cos(w * G) * (f ? .72 : .9) + f * .12], .15 * (.9 + s * .3), t => .07 + (.09 + .16 * f) * A * sin(min(1, t * 1.25) * PI * .8), i, { fino: .55, q: 10 }); }
      for (let i = 0; i < 9; i++) { const w = mix(42, 168, i / 8), s = acaso(i + 20); liga(m, H, [-.52, sin(w * G), cos(w * G)], [-1, mix(.34, .1, i / 8) + (s - .5) * .06, cos(w * G) * .95], .13, t => .06 + .06 * sin(t * PI), i + 20, { fino: .6 }); }
    },
    'penteado para trás': (m, H) => { degrade(m, H, { alto: 52, nitido: 1.9 }); capa(m, H, { borda: linha(37, 22, 0), vol: .09 }); paraTras(m, H, { sobe: .2, ate: 66, lado: 24, fim: .0 }); },
    'degradê baixo': (m, H) => { degrade(m, H, { alto: 40, nitido: 2.2 }); capa(m, H, { borda: linha(37, 16, 0), vol: .085 }); tufos(m, H, { n: 260, ate: 1.2, gira: 1.3, dentro: topo(linha(37, 15, 0)), fluxo: d => [d[0] * .25, 0, 1], comp: 17, r: .085, sobe: .05, base: .055, solto: .35 }); },
    'degradê alto': (m, H) => { degrade(m, H, { alto: 70, nitido: 1.9 }); capa(m, H, { borda: linha(38, 50, 52), vol: .13 }); tufos(m, H, { n: 215, ate: .62, dentro: topo(linha(37, 50, 50)), fluxo: d => [d[0] * .3, .35, .9], comp: 17, r: .085, sobe: .13, base: .07, solto: .6 }); },
    'franjinha curta': (m, H) => { degrade(m, H, { alto: 56, nitido: 1.9 }); capa(m, H, { borda: linha(36, 24, 12), vol: .11 }); tufos(m, H, { n: 200, ate: .95, dentro: topo(linha(38, 24, 12)), fluxo: frente, comp: 24, r: .09, sobe: .07, base: .07, solto: .55 }); franja(m, H, { de: -50, ate: 50, n: 16, r: .085, fim: a => 28 - abs(a) * .06, solto: 4, bico: .5, vol: .1 }); },
    tigelinha: (m, H) => { const b = linha(17, 3, -6); capa(m, H, { borda: az => b(az) + 3, vol: .12 }); leque(m, H, { borda: b, n: 32, r: .15, vol: .15, solto: 2, fino: .62 }); },
    'repartido no meio': (m, H) => { capa(m, H, { borda: linha(40, 6, -20), vol: .12 }); leque(m, H, { borda: linha(20, 4, -18), de: 58, n: 19, r: .15, vol: .13 }); cortina(m, H, 34, { cai: .36, r: .15, n: 6, vol: .17 }); },
    'curto jogado': (m, H) => { capa(m, H, { borda: linha(38, 8, -20), vol: .12 }); leque(m, H, { borda: linha(26, 8, -18), de: 62, n: 18, r: .14, vol: .13, solto: 9 }); franja(m, H, { de: -58, ate: 44, n: 11, varre: 24, fim: a => 27 - (a + 58) * .12, parte: -.35, r: .15, bico: .8, vol: .17, solto: 7 }); },
    'cacheado com degradê': (m, H) => { degrade(m, H, { alto: 60, nitido: 1.9 }); cachos(m, H, { borda: linha(27, 38, 34), vol: .22, n: 135, ate: .85, r: .1, t: .08, margem: 1 }); },
    surfista: (m, H) => { longo(m, H, { de: 62, y: -.86, n: 24, onda: .06, freq: 11, vol: .16, abre: .1, pontas: .16, parte: -.12 }); capa(m, H, { borda: linha(38, 8, -10), vol: .13 }); cortina(m, H, 36, { cai: .5, vol: .18, solto: 6, r: .15 }); },
    'comprido para trás': (m, H) => { longo(m, H, { de: 80, y: -1.25, n: 24, vol: .12, onda: .03, pontas: .1, preso: 1 }); capa(m, H, { borda: linha(37, 8, -10), vol: .1 }); paraTras(m, H, { sobe: .16, ate: 80, n: 21, lado: 10, fim: -.2, larg: .95 }); },
    samurai: (m, H) => { degrade(m, H, { alto: 62, nitido: 1.9 }); puxado(m, H, [0, .9, -.5], { borda: linha(37, 38, 26), n: 24, vol: .06 }); coque(m, H, H.C.D(V.norm([0, .9, -.5]), .2), .25); },
    'dreads curtos': (m, H) => { const b = linha(35, 22, 8); degrade(m, H, { alto: 52, nitido: 1.9 }); capa(m, H, { borda: b, vol: .09 }); espalha(150, 1.1, (d, i, az, el) => { if (el < b(az)) return; const s = acaso(i), c = .3 * (1 + .6 * H.cres) * (.85 + s * .4), p = H.C.D(d, .06); if (sob(m, p)) return; const f = V.norm([d[0] + (acaso(i + 60) - .5) * .7, -.55, d[2] + .12 + (acaso(i + 90) - .5) * .7]), fora = V.soma(f, d, max(0, .25 - V.dot(f, d))); dread(m, H, [p, V.soma(V.soma(p, d, c * .32), fora, c * .15), V.soma(V.soma(p, d, c * .4), fora, c * .55), V.soma(V.soma(p, d, c * .22), fora, c * 1.05)], .068, i); }); },
    'trancinhas nagô': (m, H) => { degrade(m, H, { alto: 89, forca: .5, tudo: 1, nitido: 3, ini: .1 }); const N = 11; for (let i = 0; i < N; i++) { const x = mix(-.93, .93, i / (N - 1)), h = sqrt(1 - x * x), ini = mix(37, 26, pow(abs(x), 3)), ps = []; for (let j = 0; j <= 14; j++) { const w = mix(ini, 196, j / 14) * G; ps.push(H.C.D(V.norm([x * (1 - .35 * suave(.5, 1, j / 14)), sin(w) * h + (abs(x) > .8 ? .1 : 0), cos(w) * h]), .035)); } const f = ps[ps.length - 1]; for (let j = 1; j <= 4; j++) ps.push(V.soma(f, [0, -.13 * j * H.comp, -.02])); tranca(m, H, ps, .082, i, cor('corAcessorio', H.l)); } },
    pixie: (m, H) => { capa(m, H, { borda: linha(38, 8, -20), vol: .11 }); leque(m, H, { borda: linha(24, 0, -24), de: 66, n: 20, r: .12, vol: .12, solto: 9, fino: .85 }); franja(m, H, { de: -52, ate: 66, parte: -.45, n: 12, varre: 14, vol: .15, fim: a => 32 - (a + 52) * .2, r: .13, bico: .8 }); for (const s of [-1, 1]) liga(m, H, dir(s * 74, 40), dir(s * 66, -16), .09, t => .09, 90 + s, { fino: .95 }); },
    'chanel repartido no meio': (m, H) => { longo(m, H, { de: 48, y: a => -.76 - .08 * suave(60, 120, a), vol: .14, fecha: .1, pontas: .02, bico: .45 }); for (const s of [-1, 1]) franja(m, H, { de: s * 10, ate: s * 64, n: 6, fim: a => 42 - abs(a) * .7, solto: 2 }); },
    'chanel ondulado': (m, H) => { longo(m, H, { de: 50, y: -.8, parte: -.28, vol: .18, onda: .075, freq: 13, abre: .06, pontas: .07, bico: .5 }); franja(m, H, { de: -36, ate: 62, parte: -.28, n: 9, varre: 8, vol: .15, fim: a => 34 - (a + 36) * .5 }); franja(m, H, { de: -66, ate: -36, parte: -.28, n: 4, vol: .15, fim: a => 6 + (a + 66) * .8 }); },
    'médio repartido no meio': (m, H) => { longo(m, H, { de: 47, y: -1.22, vol: .13, pontas: .05, bico: .5 }); for (const s of [-1, 1]) franja(m, H, { de: s * 10, ate: s * 64, n: 6, fim: a => 43 - abs(a) * .7, solto: 2 }); },
    'médio em camadas': (m, H) => { longo(m, H, { de: 54, y: a => -1.02 - .3 * suave(50, 110, a), vol: .16, onda: .02, camadas: .6, abre: .05, pontas: .14, frente: .06 }); cortina(m, H, 34, { cai: .5, vol: .17, r: .145 }); },
    'ondulado médio': (m, H) => { longo(m, H, { de: 48, y: -1.2, vol: .17, onda: .075, freq: 12, abre: .07, r: .145, pontas: .08 }); for (const s of [-1, 1]) franja(m, H, { de: s * 10, ate: s * 64, n: 6, fim: a => 42 - abs(a) * .66, vol: .14 }); },
    'cacheado médio': (m, H) => { longo(m, H, { de: 50, y: -1.2, vol: .22, cacho: { v: 4.4, a: .075 }, n: 21, r: .11, abre: .1 }); capa(m, H, { borda: linha(38, 8, -10), vol: .16 }); tufos(m, H, { n: 95, ate: 1.15, dentro: topo(linha(46, 24, 10)), fluxo: doRedemoinho, comp: 38, r: .12, onda: .11, sobe: .13, base: .13 }); },
    'longo em camadas': (m, H) => { longo(m, H, { de: 52, y: a => -1.65 - .45 * suave(50, 115, a), n: 28, vol: .16, onda: .03, camadas: .62, abre: .05, pontas: .15 }); cortina(m, H, 34, { cai: .52, vol: .17, r: .145 }); },
    'longuíssimo': (m, H) => { longo(m, H, { de: 47, y: -2.75, n: 29, vol: .13, abre: .02, pontas: .06, bico: .5 }); for (const s of [-1, 1]) franja(m, H, { de: s * 10, ate: s * 64, n: 6, fim: a => 43 - abs(a) * .68, solto: 2 }); },
    'ondulado com franja': (m, H) => { longo(m, H, { de: 54, y: -1.95, n: 27, onda: .075, vol: .17, abre: .07, r: .145 }); franja(m, H, { fim: 18, solto: 4, n: 12, vol: .13 }); },
    'cacheado com franja': (m, H) => { longo(m, H, { de: 56, y: -1.45, vol: .22, cacho: { v: 5, a: .075 }, n: 21, r: .11, abre: .1 }); cachos(m, H, { borda: az => abs(((az + 180) % 360 + 360) % 360 - 180) < 60 ? 27 : linha(32, 8, -8)(az), vol: .2, n: 135, ate: 1.2, r: .11, t: .088, margem: -6 }); },
    'meio preso': (m, H) => { longo(m, H, { de: 60, y: -1.85, n: 27, vol: .11, onda: .035, preso: 1, pontas: .08 }); capa(m, H, { borda: linha(37, 8, -10), vol: .09 }); for (let i = 0; i < 19; i++) { const a = mix(-82, 82, i / 18); liga(m, H, dir(a, mix(37, 6, suave(38, 78, abs(a)))), [sin(a * G) * .1, .5, -.88], .125, t => .06 + .08 * sin(t * PI * .9), i, { fino: .3, q: 9 }); } rabo(m, H, [0, .5, -.88], [[0, -.2, -.16], [0, -.75, -.2], [0, -1.35, -.06]], { n: 9, abre: 1.8, sai: .14 }); },
    'rabo de cavalo alto': (m, H) => { puxado(m, H, [0, .93, -.42]); rabo(m, H, [0, .93, -.42], [[0, .22, -.12], [0, .16, -.5], [0, -.5, -.82], [0, -1.35, -.78], [0, -2.0, -.6]], { abre: 2.2, sai: .16 }); },
    'rabo de cavalo baixo': (m, H) => { puxado(m, H, [0, -.12, -1]); rabo(m, H, [0, -.12, -1], [[0, -.12, -.12], [0, -.55, -.12], [0, -1.15, .02], [0, -1.6, .08]], { abre: 1.7, sai: .1 }); },
    'rabo com franja': (m, H) => { puxado(m, H, [0, .7, -.8]); rabo(m, H, [0, .7, -.8], [[0, .08, -.24], [0, -.35, -.42], [0, -1.0, -.4], [0, -1.65, -.22]], { abre: 2.2 }); franja(m, H, { fim: 18, n: 11, de: -50, ate: 50, vol: .12, solto: 3 }); for (const s of [-1, 1]) liga(m, H, dir(s * 58, 38), dir(s * 60, -20), .085, t => .1, 90 + s, { fino: .95 }); },
    'rabo cacheado': (m, H) => { puxado(m, H, [0, .8, -.65]); rabo(m, H, [0, .8, -.65], [[0, .16, -.22], [0, -.2, -.5], [0, -.85, -.55], [0, -1.4, -.4]], { n: 24, abre: 3.6, r: .8, cacho: { v: 4.2, a: .07 }, sai: .14 }); },
    'coque baixo': (m, H) => { puxado(m, H, [0, -.08, -1]); coque(m, H, H.C.D(V.norm([0, -.08, -1]), .2), .33); for (const s of [-1, 1]) liga(m, H, dir(s * 40, 42), dir(s * 66, -24), .075, t => .1 + .03 * sin(t * PI), 90 + s, { fino: .95 }); },
    'trança única': (m, H) => { puxado(m, H, [0, .1, -1]); const p = H.C.D(V.norm([0, .1, -1]), .07); tranca(m, H, [p, V.soma(p, [0, -.3 * H.comp, -.1]), V.soma(p, [0, -.95 * H.comp, .0]), V.soma(p, [0, -1.7 * H.comp, .08])], .2, 0, cor('corAcessorio', H.l)); },
    'trança de lado': (m, H) => { puxado(m, H, [.4, -.2, -1]); franja(m, H, { de: -44, ate: 60, parte: -.4, n: 9, varre: 9, vol: .11, fim: a => 34 - (a + 44) * .32 }); const p = H.C.D(V.norm([.4, -.2, -1]), .06), W = H.C.W || 1; tranca(m, H, [p, [.86 * W, -.62, -.72], [1.0 * W, -1.02, -.08], [.72 * W, -1.3, .5], [.56, -1.3 - .42 * H.comp, .66], [.5, -1.3 - .85 * H.comp, .66]], .17, 0, cor('corAcessorio', H.l)); },
    'trancinhas longas': (m, H) => { capa(m, H, { borda: linha(47, 6, -32), vol: .09 }); let k = 0; for (const [n, d0, s, y] of [[31, 50, .1, -2.15], [27, 56, .18, -1.95]]) for (let i = 0; i < n; i++) { const az = mix(d0, 360 - d0, i / (n - 1)), q = { y: y - acaso(k) * .2, vol: .13, solta: 0, abre: .02 + acaso(k + 5) * .05 }, ps = []; for (let j = 0; j <= 11; j++) ps.push(fio(H, q, az, j / 11, s * H.vol)); fininhas(m, H, ps, .07, k++); } for (let i = 0; i < 9; i++) { const az = mix(-50, 50, i / 8), sg = az < 0 ? -1 : 1, ps = []; for (let j = 0; j <= 6; j++) ps.push(H.C.D(V.norm(giraAte([sg * .06, 1, .1], dir(sg * (56 + abs(az) * .3), 34 - (1 - abs(az) / 50) * 14), j / 6)), .16 * H.vol)); fininhas(m, H, ps, .07, k++); } },
    'puff alto': (m, H) => { const D = V.norm([0, .96, -.3]); puxado(m, H, D); const c = H.C.D(D, .4 * H.vol); let q = 0; m.sup((u, w) => { const d = dir(u * 360, 90 - w * 180), a = V.soma(c, [d[0] * 1.12, d[1] * .86, d[2]], .56 * (1 + .3 * H.cres)); q = fofo(a, .21); return V.soma(a, d, (q - .6) * .09); }, 90, 48, (u, w, p) => tom(H.tinta(.35 + q * .55, p, 0), .62 + .46 * q), { mat: 'p' }); if (!sob(m, c)) m.anel(...H.C.D(D, .05), .28, .055, cor('corAcessorio', H.l), 'b', { gx: 74 }); }
  });

  // franjas soltas: vão por cima de qualquer cabelo. As do próprio penteado ficam no desenho dele
  const FRA = {
    reta: (m, H) => franja(m, H, { fim: 17, solto: 2, n: 12 }), 'de lado': (m, H) => deLado(m, H, 1), 'para o outro lado': (m, H) => deLado(m, H, -1),
    cortina: (m, H) => { for (const s of [-1, 1]) franja(m, H, { de: s * 12, ate: s * 62, n: 6, varre: s * 5, vol: .13, fim: a => 40 - abs(a) * .62, solto: 2 }); },
    'bagunçada': (m, H) => { franja(m, H, { n: 13, r: .115, solto: 15, fim: 21, bico: .85, vol: .13 }); franja(m, H, { n: 6, de: -44, ate: 40, varre: 12, r: .1, solto: 14, fim: 23, bico: .9, vol: .19 }); },
    curtinha: (m, H) => franja(m, H, { fim: 29, solto: 3, n: 13, r: .115, bico: .3 }), rala: (m, H) => franja(m, H, { fim: 19, solto: 6, n: 7, r: .062, bico: .8, de: -46, ate: 46 })
  };
  const deLado = (m, H, s) => { franja(m, H, { de: s * -34, ate: s * 62, parte: s * -.32, n: 11, varre: s * 11, vol: .14, fim: a => 38 - (a * s + 34) * .36, solto: 3 }); franja(m, H, { de: s * -64, ate: s * -38, parte: s * -.32, n: 4, fim: a => 12 + (a * s + 64) * .8 }); };

  // ---------- barba ----------
  const boca3d = (H, l) => -.4 - (H.C.queixo || 0) * .35 - v('altBoca', l) * .1;   // altura da boca no rosto (y para cima)
  function bigode(m, H, l, o = {}) {
    const y = boca3d(H, l) + .12, c = H.tb, w = o.w || .25, r = o.r || .058;
    m.dois(() => { for (let k = 0; k < 3; k++) { const f = k - 1, ps = [[.015, y + .015 + f * .02], [w * .5, y + .02 + f * .022], [w, y - .055 + f * .02 + (o.sobe || 0) * .45], ...(o.sobe ? [[w * 1.2, y + o.sobe * .9]] : []), ...(o.desce ? [[w * 1.08, y - o.desce]] : [])].map(([a, b]) => H.C.naFrente(a, b, .035)); m.tubo(ps, t => r * (.65 + .5 * sin(min(1, t * 1.25) * PI * .75)) * (1 - pow(t, 3) * .75), (t, u, p) => c(t, p, k), { mat: 'p', nu: 8, nv: 12, ach: .8, fora: q => H.C.N(...q) }); } });
  }
  // casca da barba: da costeleta, por baixo da boca, até o queixo. cheio = quanto sai do rosto, desce = comprimento no queixo
  function cascaBarba(m, H, l, o) {
    const yb = boca3d(H, l), eb = asin(lim(yb - .1, -.95, 0)) / G, A = o.ate || 96;
    const cima = az => { const a = abs(az); return mix(eb + (o.sobeMeio || 0), o.lado == null ? 4 : o.lado, suave(20, 78, a)); }, S = o.n || 19;
    m.sup((u, w) => { const az = mix(-A, A, u) * (o.redondo ? mix(.35, 1, sqrt(1 - (1 - min(1, w * 2.4)) ** 2)) : 1), a = abs(az), e = mix(cima(az), -88, w), k = pow(max(0, sin(min(1, w * 1.08 + .02) * PI)), .42) * suave(0, .1, min(u, 1 - u)), p = H.C.D(dir(az, e), o.cheio * H.pelo * k * (1 + .14 * cos(u * 2 * PI * S)) + .004); const q = suave(.18, .75, w) * (1 - suave(20, 66, a)) * (o.desce * H.pelo + max(0, H.pelo - 1) * .42) * (1 + .1 * cos(u * 2 * PI * S)); p[1] -= q; p[2] += q * .12; return p; }, S * 6, 18, (u, w, p) => tom(H.tb(.3 + w * .6, p, Math.floor(u * S)), .9 + .12 * cos(u * 2 * PI * S)), { mat: 'p' });
  }
  const BAR = {
    'barba cheia': (m, H, l) => { cascaBarba(m, H, l, { cheio: .09, desce: .08 }); bigode(m, H, l, { w: .24, desce: .12 }); }, 'barbão': (m, H, l) => { cascaBarba(m, H, l, { cheio: .15, desce: .62 }); bigode(m, H, l, { w: .27, r: .072, desce: .14 }); },
    bigode: (m, H, l) => bigode(m, H, l, { w: .26, r: .066 }), 'bigode chique': (m, H, l) => bigode(m, H, l, { w: .27, r: .052, sobe: .2 }), bigodinho: (m, H, l) => bigode(m, H, l, { w: .18, r: .03 }),
    cavanhaque: (m, H, l) => { bigode(m, H, l, { w: .23, r: .045, desce: .3 }); cascaBarba(m, H, l, { cheio: .055, desce: .0, ate: 25, n: 6, lado: -40, sobeMeio: -5, redondo: true }); }, mosquinha: (m, H, l) => { const y = boca3d(H, l) - .16, p = H.C.naFrente(0, y, .02); m.bola(...p, .06, .085, .04, H.tb(.5, p, 0), 'p'); },
    costeletas: (m, H) => m.dois(() => { for (let k = 0; k < 4; k++) m.tubo([dir(80 - k * 5, 12), dir(74 - k * 6, -12), dir(64 - k * 7, -30)].map(d => H.C.D(d, .03)), t => .075 * (1 - t * .3), (t, u, p) => H.tb(t, p, k), { mat: 'p', nu: 7, ach: .6, fora: q => H.C.N(...q) }); }),
    'viking com trança': (m, H, l) => { cascaBarba(m, H, l, { cheio: .14, desce: .32 }); bigode(m, H, l, { w: .3, r: .075, desce: .3 }); const p = H.C.P(0, -78 * G, .1); p[1] -= .22; p[2] += .1; tranca(m, { ...H, tinta: H.tb }, [p, V.soma(p, [0, -.25, .06]), V.soma(p, [0, -.55, .02])], .13, 0, '#e0a526'); }
  };
  // barba curtinha é pintada no rosto
  B.pintaBarba = (g, l, yb, t) => {
    const n = de('barba', l).n, c = rgb(cor('corBarba', l)); if (n === 'sem barba' || n === 'costeletas') return;
    const area = s => { g.save(); g.beginPath(); g.moveTo(-1.1, -.05); g.bezierCurveTo(-.72, .1, -.66, .3, -.44, .3); g.bezierCurveTo(-.3, yb - .17, -.12, yb - .14, 0, yb - .12); g.bezierCurveTo(.12, yb - .14, .3, yb - .17, .44, .3); g.bezierCurveTo(.66, .3, .72, .1, 1.1, -.05); g.lineTo(1.1, 1.2); g.lineTo(-1.1, 1.2); g.closePath(); g.moveTo(-.19, yb); g.bezierCurveTo(-.19, yb + .16, .19, yb + .16, .19, yb); g.bezierCurveTo(.19, yb - .1, -.19, yb - .1, -.19, yb); g.closePath(); s(); g.restore(); };
    if (n === 'barba rala' || n === 'por fazer') area(() => { g.shadowColor = t.alfa(c, 1); g.shadowBlur = 40; g.fillStyle = t.alfa(c, n === 'barba rala' ? .46 : .2); g.fill('evenodd'); g.clip('evenodd'); for (let i = 0; i < 900; i++) { g.fillStyle = t.alfa(tom(c, .7), .5); g.fillRect((acaso(i) - .5) * 2, acaso(i + 999) * 1.1 - .05, .008, .016); } });
    else if (n === 'barba cheia' || n === 'barbão' || n === 'viking com trança') area(() => { g.shadowColor = t.alfa(c, 1); g.shadowBlur = 14; g.fillStyle = t.alfa(tom(c, .8), .85); g.fill('evenodd'); });
  };

  // ---------- nariz, orelha, brinco ----------
  /* o nariz nasce do rosto: a lista diz onde ficam a ponta, as abas e a ponte, e a cabeça é esticada até lá sem emenda.
     [x, y, z, largura, altura, fundo]; x diferente de zero vale para os dois lados. ponte = [altura, grossura, quanto sai] */
  const NAR = {
    normal: { p: [[0, 0, .035, .08, .07, .09], [.066, -.022, .0, .045, .04, .055]], ponte: [.2, .042, .012] }, 'botãozinho': { p: [[0, 0, .03, .062, .056, .07]] }, redondo: { p: [[0, 0, .05, .105, .098, .11]] }, fino: { p: [[0, -.01, .05, .05, .055, .085], [.045, -.03, .01, .03, .03, .045]], ponte: [.24, .034, .03] },
    largo: { p: [[0, 0, .035, .1, .075, .09], [.108, -.022, -.005, .062, .055, .065]], ponte: [.17, .055, .0], furos: [.06, -.06, .05, .022] }, arrebitado: { p: [[0, .02, .07, .066, .058, .08], [.052, -.012, .015, .038, .036, .05]], ponte: [.17, .036, .0], furos: [.028, -.03, .1, .014] },
    pontudo: { p: [[0, -.01, .08, .05, .05, .15], [.05, -.02, .0, .035, .033, .04]], ponte: [.18, .034, .02] }, 'com ossinho': { p: [[0, -.02, .05, .062, .058, .085], [.055, -.045, .005, .038, .034, .045], [0, .1, .035, .04, .06, .05]], ponte: [.24, .042, .025] }, batata: { p: [[0, -.01, .06, .122, .108, .12], [.115, -.03, .01, .058, .053, .065]], ponte: [.16, .055, .0] },
    comprido: { p: [[0, -.09, .07, .062, .062, .09], [.052, -.1, .03, .038, .037, .05], [0, .0, .035, .045, .1, .06]], ponte: [.24, .042, .03] }, 'com piercing': { p: [[0, 0, .035, .08, .07, .09], [.066, -.022, .0, .045, .04, .055]], ponte: [.2, .042, .012] }
  };
  const centroNariz = (C, l) => C.naFrente(0, -.13 - v('altNariz', l) * .1), escNariz = l => { const s = 1 + .45 * v('tamNariz', l); return [s * (1 + .45 * v('largNariz', l)), s, s]; };
  // devolve quanto o ponto p do rosto (na direção d) precisa sair para formar o nariz e o relevo da face
  B.relevo = (C, l) => {
    const N = NAR[de('nariz', l).n], c = centroNariz(C, l), e = escNariz(l), F = [], dx = (.365 + v('distOlhos', l) * .1) * min(1.1, C.W), yo = -(.02 + v('altOlhos', l) * .13), yb = -.4 - (C.queixo || 0) * .35 - v('altBoca', l) * .1, g = (x, y, a, b) => exp(-((x / a) ** 2) - (y / b) ** 2);
    if (N) { for (const [x, y, z, a, b, k] of N.p) for (const s of x ? [-1, 1] : [1]) F.push(B.D.bola(c[0] + s * x * e[0], c[1] + y * e[1], c[2] + z * e[2], a * e[0], b * e[1], k * e[2])); if (N.ponte) { const [h, r, o] = N.ponte, q = C.naFrente(0, c[1] + h * e[1]); F.push(B.D.tubo([[0, c[1] + h * e[1], q[2] - r * .75], [0, c[1] + h * .5 * e[1], (q[2] + c[2]) / 2 + o * e[2] - r * .2], [0, c[1], c[2] + .03 * e[2]]], r * e[0], { n: 4 })); } }
    const alc = .3 * max(...e), K = .055;
    return p => {
      const x = abs(p[0]), y = p[1]; let t = -.03 * g(x - dx, y - yo - .02, .2, .15) + .022 * g(x - dx * 1.35, y - yo + .27, .2, .15) + .02 * g(x, y - yb - .02, .24, .13) - .012 * g(x, y - yb + .13, .16, .045) + .012 * g(x - dx, y - yo - .26, .24, .06); if (p[2] < .1) t *= suave(0, .1, p[2]);
      if (!F.length || x > alc || y > c[1] + .4 * e[1] || y < c[1] - .25 * e[1]) return t;
      const d = V.norm(p), f = q => { const X = p[0] + d[0] * q, Y = p[1] + d[1] * q, Z = p[2] + d[2] * q; let m = 1e9; for (const w of F) { const a = w(X, Y, Z), k = max(.02 - abs(m - a), 0) / .02; m = min(m, a) - k * k * .005; } const h = q - t, k = max(K - abs(h - m), 0) / K; return min(h, m) - k * k * K * .25; };
      let a = t - .01, q = .32 * e[2]; while (q > a && f(q) > 0) q -= .02; if (q <= a) return t; let lo = q, hi = q + .02; for (let i = 0; i < 5; i++) { const z = (lo + hi) / 2; if (f(z) > 0) hi = z; else lo = z; } return lo;
    };
  };
  function nariz(m, H, l) {   // só o que não é do rosto: narinas, piercing e os narizes de brincadeira
    const n = de('nariz', l).n; if (n === 'sem nariz') return; const N = NAR[n], p = centroNariz(H.C, l), [sx, sy, sz] = escNariz(l), e = tom(H.pele, .45), furos = (x, y, z, r) => m.dois(() => m.bola(x, y, z, r, r * .7, r * .5, e, 'f', { nu: 10, nv: 7 }));
    m.em({ x: p[0], y: p[1], z: p[2], sx, sy, sz }, () => { if (N) { if (N.furos) furos(...N.furos); if (n === 'com piercing') m.anel(.075, -.045, .055, .036, .009, '#e9edf5', 'm', { gy: 60 }); return; }
      ({ 'só dois furinhos': () => furos(.032, 0, .004, .017), 'de palhaço': () => m.bola(0, 0, .1, .15, .15, .15, '#ee2f36', 'b'), 'de porquinho': () => { m.bola(0, 0, .03, .15, .115, .09, '#ff9db5', 'f', { ex: .7 }); m.dois(() => m.bola(.05, 0, .115, .026, .042, .012, '#c4506e')); }, 'de gatinho': () => { m.em({ z: .03, y: -.01 }, () => m.placa(F.suave([[-.07, .045], [0, .05], [.07, .045], [0, -.05]]), .05, '#ff8fae', 'b')); } })[n]();
    });
  }
  function orelha(m, H, l) {
    const n = de('orelha', l).n, s = (1 + .45 * v('tamOrelha', l)) * (n === 'pequena' ? .72 : 1), p = H.C.D(dir(92, -4), -.03), c = mistura(H.pele, '#ff5a4a', .04), e = mistura(tom(H.pele, .72), '#c8424a', .18), X = m.orelhaX = { x: p[0] + .06 * s, y: p[1] - .2 * s, z: p[2] + .02, s };
    if (n === 'escondida') return; const alto = { 'de elfo': 1, comprida: 1.35 }[n] || 1.1, D = B.D, elfo = n === 'de elfo', y = alto - 1;
    // concha: a borda dá a volta, por dentro é funda, embaixo tem o lóbulo
    const borda = elfo ? [[-.02, .1, .05], [.1, .2, .02], [.33, .43, -.12], [.19, .16, -.07], [.06, -.1, -.04]] : [[-.01, .04, .075], [.05, .15 + y * .16, .06], [.12, .16 + y * .2, -.0], [.13, .03, -.045], [.075, -.12 - y * .1, -.01]];
    const formas = [{ d: D.tubo(borda, t => .034 + .01 * sin(t * PI), { n: 9 }) }, { d: D.bola(.045, elfo ? .04 : .02, -.015, .075, elfo ? .16 : .15 * alto, .05) }, { d: D.bola(.055, -.135 - y * .12, .02, .045, .05, .035) }, { d: D.tubo([[.0, .02, .03], [.055, .01, .05], [.075, -.06, .035]], .024, { n: 3 }), une: .03 }], fundo = elfo ? D.tubo([[.07, .02, .04], [.17, .2, -.0]], .04, { n: 2 }) : D.bola(.082, .035, .035, .042, .075 * alto, .042);
    m.dois(() => m.em({ x: p[0], y: p[1], z: p[2], ry: n === 'de abano' ? -44 : -16, rz: n === 'de abano' ? -8 : -6, s }, () => m.argila(formas, { passo: .021, une: .04, caixa: [[-.1, -.25 - y * .14, -.2], [elfo ? .42 : .22, elfo ? .52 : .26 + y * .3, .17]], corta: (x, y, z, d) => { const f = -fundo(x, y, z), k = max(.025 - abs(d - f), 0) / .025; return max(d, f) + k * k * .0063; }, cor: q => mistura(c, e, suave(.02, -.012, fundo(q[0], q[1], q[2]) - .004)) })));
  }
  const BRI = {
    pontinho: (m, c) => m.bola(0, 0, .02, .034, .034, .034, c, 'm'), argola: (m, c) => m.anel(0, -.08, 0, .075, .016, c, 'm', { gy: 65 }), 'argola grande': (m, c) => m.anel(0, -.15, 0, .15, .02, c, 'm', { gy: 65 }), gota: (m, c) => { m.bola(0, 0, .02, .02, .02, .02, '#f4d27a', 'm'); m.torno([[0, 0], [.02, -.04], [.055, -.12], [.045, -.17], [0, -.19]], c, { mat: 'b', nu: 10 }); },
    'coração': (m, c) => m.em({ y: -.08, z: .02 }, () => m.placa(F.coracao(.075), .04, c, 'b')), estrela: (m, c) => m.em({ y: -.08, z: .02 }, () => m.placa(F.estrela(.09), .035, c, 'b')), cruz: (m, c) => { m.caixa(0, -.1, .02, .03, .17, .03, .012, c, 'm'); m.caixa(0, -.075, .02, .1, .03, .03, .012, c, 'm'); }, alargador: (m, c) => { m.anel(0, .02, .03, .05, .02, c, 'b', { gy: 0 }); m.bola(0, .02, .02, .04, .04, .012, '#15131a'); },
    pena: (m, c) => { m.anel(0, -.03, .02, .03, .01, '#f4d27a', 'm'); m.tubo([[0, -.06, .02], [.02, -.18, .03], [0, -.34, .02]], t => .05 * sin(.25 + t * 2.7), c, { ach: .3 }); }
  };
  function brinco(m, H, l) { const f = BRI[de('brinco', l).n], c = cor('corBrinco', l); if (f) m.dois(() => m.em({ x: m.orelhaX.x, y: m.orelhaX.y + .02, z: m.orelhaX.z }, () => f(m, c))); }

  B.flor = (m, r, c, meio = '#ffd23f') => { for (let k = 0; k < 5; k++) { const a = k * 1.2566; m.bola(sin(a) * r * .55, cos(a) * r * .55, 0, r * .46, r * .46, r * .2, c, 'f', { nu: 10, nv: 7 }); } m.bola(0, 0, r * .1, r * .28, r * .28, r * .2, meio, 'f', { nu: 9, nv: 7 }); };
  /* tudo que é cabelo e pelo. esconde: o chapéu tapa tudo; aperta(x, y, z): verdadeiro onde o chapéu amassa o cabelo */
  B.cabelo = (m, H, l, tampa) => {
    H.tinta = tintaDe(l); H.tb = (() => { const c = rgb(cor('corBarba', l)); return (t, p, i = 0) => tom(c, .85 + .18 * t + (acaso(i * 3.1) - .5) * .1); })(); H.vol = 1 + .45 * v('volume', l); H.cres = v('compCabelo', l); H.comp = 1 + (H.cres > 0 ? .5 : .55) * H.cres; H.pelo = 1 + (l.compBarba > 10 ? 1 : .6) * v('compBarba', l); H.pele = rgb(cor('pele', l));
    if (tampa !== 'tudo') { if (tampa) m.filtro = (x, y, z) => { if (!tampa(x, y, z)) return null; const [a, e] = H.C.ang(x, y, z), p = H.C.P(a, e, .02); return hypot(x, y, z) > hypot(...p) ? p : null; }; CAB[de('cabelo', l).n](m, H); const f = FRA[de('franja', l).n]; if (f) f(m, H); m.filtro = null; }
    const b = BAR[de('barba', l).n]; if (b) b(m, H, l);
  };
  Object.assign(B, { nariz, orelha, brinco, dir, linha, giraAte, espalha, CAB, BAR, BRI, FRA });
})();
