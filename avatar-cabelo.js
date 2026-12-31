/* BONECO 3D, parte 4: cabelo, barba, nariz, orelha e brinco.
   Cada cabelo é uma mistura destas técnicas: degradê (lado raspado), capa (touca de cabelo), tufos (mechinhas curtas),
   longo (mechas que caem), franja, cachos, crespo, dread, trança e puxado (preso). Todas seguem o formato da cabeça. */
(function () {
  'use strict';
  const B = window.AV3, { T, PI, G, mix, lim, suave, acaso, rgb, mistura, tom, V, F, de, v, cor } = B, { sin, cos, abs, min, max, pow, hypot, atan2, asin, sqrt } = Math;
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
  // lateral raspada: some aos poucos na pele
  function degrade(m, H, o = {}) {
    const b = o.borda || linha(o.f || 38, 2, o.nuca || -22), alto = o.alto || 46, c = H.tinta(.6, null, 0), forca = o.forca == null ? .96 : o.forca, ini = o.ini || .1;
    m.sup((u, v) => { const az = u * 360, e = b(az); return H.C.D(dir(az, mix(max(e + 2, alto), e, v)), .014 * (1 - v)); }, 72, 14, (u, v) => { const az = u * 360, e = b(az), el = mix(max(e + 2, alto), e, v), a = abs(((az + 180) % 360 + 360) % 360 - 180), r = o.risca && abs(az - 62 - (el - 20) * .55) < 3 && el > 12 ? 0 : 1; return mistura(H.pele, tom(c, .85), r * forca * (a < 60 && !o.tudo ? suave(0, .22, 1 - v) : suave(0, 1, (el - e) / (max(e + 2, alto) - e) * (o.nitido || 1.25) + ini))); }, { mat: 'f' });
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
  function longo(m, H, o) {
    const de0 = o.de || 58, n = o.n || 26, esq = o.so, vol = (o.vol || .13) * H.vol, r = o.r || .135, fim = o.nv || 18; o = { ...o, vol };
    if (o.fundo !== false) m.sup((u, v) => fio(H, o, esq ? mix(esq[0], esq[1], u) : mix(de0, 360 - de0, u), v * .97, vol * .55), 44, 20, (u, v, p) => tom(H.tinta(v, p, Math.floor(u * n)), .72), { mat: 'p' });
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, az = esq ? mix(esq[0], esq[1], u) : mix(de0, 360 - de0, u), s = acaso(i + 4), s2 = acaso(i * 3 + 8), ps = [], W = o.onda || 0, tg = [cos(az * G), 0, -sin(az * G)], ot = [sin(az * G), 0, cos(az * G)], C = o.cacho, q = C ? 40 : 11, corta = 1 - s * (o.pontas == null ? .05 : o.pontas);
      for (let j = 0; j <= q; j++) {
        const t = j / q * corta; let p = fio(H, o, az, t, vol + (s2 - .5) * .05); const w = suave(.22, .5, t);
        if (W) p = V.soma(V.soma(p, tg, sin(t * (o.freq || 13) + s * 1.2 + (i % 2) * .7) * W * w), ot, cos(t * (o.freq || 13) + s * 1.2) * W * .5 * w);
        if (C) { const g = t * C.v * 2 * PI + s * 6; p = V.soma(V.soma(p, tg, sin(g) * C.a * w), ot, cos(g) * C.a * w); }
        ps.push(p);
      }
      m.tubo(ps, t => r * (C ? 1 : (.55 + .45 * suave(0, .22, t))) * (1 - pow(t, 5) * (o.bico == null ? .6 : o.bico)) * (.9 + s * .2), (t, u, p) => H.tinta(t, p, i), { mat: 'p', nu: C ? 6 : 8, nv: C ? 60 : fim, ach: C ? 1 : .55, fora: (p, t) => V.norm([p[0], t < .4 ? p[1] : 0, p[2]]) });
    }
  }
  // mechas na testa. fim(az): altura onde param; varre: inclinação para o lado
  function franja(m, H, o = {}) {
    const n = o.n || 11, a0 = o.de == null ? -60 : o.de, a1 = o.ate == null ? 60 : o.ate, r = o.r || .135, vol = (o.vol || .11) * H.vol;
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : .5, az = mix(a0, a1, u), s = acaso(i + 31), e = (typeof o.fim === 'function' ? o.fim(az, u) : o.fim == null ? 17 : o.fim) + (s - .5) * (o.solto == null ? 5 : o.solto), d0 = V.norm([(o.parte || 0) + sin(az * G) * .3, 1, .22]), d1 = dir(az + (o.varre || 0), e), ps = [];
      for (let j = 0; j <= 8; j++) { const t = j / 8; ps.push(H.C.D(V.norm(giraAte(d0, d1, t)), vol * (.5 + .75 * sin(min(1, t * 1.1) * PI * .72)) + (i % 2) * .012)); }
      m.tubo(ps, t => r * (.6 + .4 * suave(0, .3, t)) * (1 - pow(t, 4) * (o.bico == null ? .55 : o.bico)), (t, w, p) => H.tinta(t * .85, p, i + 40), { mat: 'p', nu: 8, nv: 12, ach: .55, fora: q => H.C.N(...q) });
    }
  }
  function mola(m, H, c, d, r, t, id, voltas = 1.7) {   // cachinho: uma mola pequena em pé na cabeça
    const n = V.norm(d), a = V.norm(V.cruz(n, abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), b = V.cruz(n, a), g = acaso(id) * 6, ps = []; for (let j = 0; j <= 14; j++) { const k = j / 14, w = g + k * voltas * 2 * PI, R = r * (.72 + .28 * sin(k * PI)); ps.push(V.soma(V.soma(V.soma(c, a, sin(w) * R), b, cos(w) * R), n, (k - .5) * r * 1.5)); }
    m.tubo(ps, k => t * (1 - .45 * pow(abs(k - .5) * 2, 3)), (k, u, p) => H.tinta(.35 + k * .6, p, id), { mat: 'p', nu: 6, nv: 15 });
  }
  const espalha = (N, ate, fn) => { for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * ate, a = i * 2.39996, h = sqrt(max(0, 1 - y * y)), d = [sin(a) * h, y, cos(a) * h]; fn(d, i, atan2(d[0], d[2]) / G, asin(y) / G); } };
  function cachos(m, H, o) { const b = o.borda; capa(m, H, { borda: b, vol: (o.vol || .14) * .75 }); espalha(o.n || 110, o.ate || 1.4, (d, i, az, el) => { if (el < b(az) + (o.margem || 3)) return; mola(m, H, H.C.D(d, (o.vol || .14) * H.vol * (1 + .6 * H.cres) * (.85 + acaso(i) * .35)), d, (o.r || .1) * (.85 + acaso(i + 9) * .35), o.t || .05, i); }); }
  // crespo: bolinhas bem juntas sobre uma base
  function crespo(m, H, o) { const b = o.borda, vol = az => typeof o.vol === 'function' ? o.vol : () => o.vol, f0 = vol(), f = (a, e) => f0(a, e) * (1 + .45 * H.cres); m.sup((u, w) => { const az = u * 360, e = mix(90, b(az), min(1, w / .94)), k = sqrt(max(0, 1 - pow(min(1, w / .94), 6))); return H.C.D(dir(az, e), f(az, e) * H.vol * k * .92 - (w > .95 ? .03 : 0)); }, 40, 18, (u, w, p) => H.tinta(1 - w * .5, p, 0), { mat: 'p' }); espalha(o.n || 260, o.ate || 1.5, (d, i, az, el) => { if (el < b(az) - 2) return; const k = suave(-6, 22, el - b(az)), p = H.C.D(d, f(az, el) * H.vol * (.25 + .75 * k)), r = (o.r || .085) * (.8 + acaso(i) * .45); m.bola(p[0], p[1], p[2], r, r, r, H.tinta(.4 + k * .5, p, i % 5), 'p', { nu: 7, nv: 5 }); }); }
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

  // ---------- os 36 cabelos ----------
  const CAB = {
    curto: (m, H) => { degrade(m, H); capa(m, H, { borda: linha(37, 31, 24), vol: .1 }); tufos(m, H, { n: 215, ate: .92, dentro: topo(linha(33, 27, 21)), fluxo: frente, comp: 21, r: .088, sobe: .1, base: .06, solto: .7 }); },
    'curto arredondado': (m, H) => { const b = linha(38, 5, -24); capa(m, H, { borda: b, vol: .13 }); tufos(m, H, { n: 190, ate: 1.4, dentro: topo(linha(43, 12, -18)), fluxo: doRedemoinho, comp: 30, r: .115, sobe: .05, base: .085, ach: .6, solto: .25 }); },
    'ondulado curto': (m, H) => { const b = linha(38, 7, -22); capa(m, H, { borda: b, vol: .13 }); tufos(m, H, { n: 170, ate: 1.4, dentro: topo(linha(46, 16, -16)), fluxo: doRedemoinho, comp: 34, r: .105, sobe: .1, base: .1, onda: .1, solto: .6 }); },
    'cachinhos curtos': (m, H) => { degrade(m, H); cachos(m, H, { borda: linha(35, 28, 20), vol: .15, n: 150, ate: .95, r: .092, t: .052 }); },
    raspado: (m, H) => degrade(m, H, { alto: 89, forca: .82, nitido: 3.2, tudo: 1, ini: .02 }),
    'raspado com risca': (m, H) => degrade(m, H, { alto: 89, forca: .82, nitido: 3.2, tudo: 1, ini: .02, risca: 1 }),
    topete: (m, H) => { degrade(m, H); capa(m, H, { borda: linha(38, 30, 22), vol: .12 }); const A = 1 + .65 * H.cres; for (let i = 0; i < 17; i++) { const u = i / 16, a = mix(-52, 52, u), s = acaso(i), k = cos(a * G * 1.2), ps = [H.C.D(dir(a, 35), .02), H.C.D(dir(a * .96, 45), .2 * k * A + .07), H.C.D(dir(a * .9, 62), (.42 * k * A + .08) * H.vol), H.C.D(V.norm([sin(a * G) * .62, 1, -.12]), (.4 * k * A + .07) * H.vol), H.C.D(V.norm([sin(a * G) * .62, .85, -.62]), .2 * k + .08), H.C.D(V.norm([sin(a * G) * .6, .6, -.95]), .05)]; m.tubo(ps, t => .125 * (.55 + .5 * sin(min(1, t * 1.4) * PI * .8)) * (.9 + s * .2), (t, w, p) => H.tinta(t, p, i), { mat: 'p', nu: 8, nv: 18, ach: .62, fora: q => H.C.N(...q) }); } },
    'bagunçado': (m, H) => { capa(m, H, { borda: linha(38, 4, -24), vol: .14 }); tufos(m, H, { n: 165, ate: 1.42, dentro: topo(linha(36, 10, -20)), fluxo: (d, a, e, i) => V.soma(doRedemoinho(d), [acaso(i) - .5, acaso(i + 40) * .5, acaso(i + 80) - .5], 1.5), comp: 32, r: .115, sobe: .24, base: .08, pe: 1, solto: 1, ponta: .95 }); },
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
    'cacheado longo': (m, H) => { longo(m, H, { de: 52, y: -1.9, n: 26, vol: .2, cacho: { v: 7, a: .085 }, r: .072, abre: .08 }); capa(m, H, { borda: linha(36, 8, -10), vol: .15 }); tufos(m, H, { n: 120, ate: 1.1, dentro: topo(linha(52, 28, 12)), fluxo: doRedemoinho, comp: 40, r: .085, onda: .13, sobe: .12, base: .13 }); },
    cacheado: (m, H) => { longo(m, H, { de: 54, y: -.95, n: 22, vol: .22, cacho: { v: 4, a: .1 }, r: .078, abre: .1 }); cachos(m, H, { borda: linha(32, 10, -14), vol: .22, n: 170, ate: 1.25, r: .115, t: .058 }); },
    'black power': (m, H) => crespo(m, H, { borda: linha(36, -4, -28), vol: (a, e) => .5 + .14 * sin(max(0, e) * G), r: .1, n: 560 }),
    'black com faixa': (m, H) => { crespo(m, H, { borda: linha(46, 12, -24), vol: (a, e) => .5 * suave(0, 30, e - linha(46, 12, -24)(a)) + .06, r: .1, n: 540 }); const c = cor('corAcessorio', H.l); m.sup((u, w) => H.C.D(dir(u * 360, linha(42, 10, -26)(u * 360) + (w - .5) * 15), .07 * sqrt(max(0, 1 - pow(abs(w * 2 - 1), 4))) + .005), 50, 8, c); m.em({ y: 1.0, z: 1.02, rx: 20, s: 1.25 }, () => { for (const s of [-1, 1]) m.bola(s * .15, .05, 0, .16, .1, .07, c, 'f', { gz: s * 25 }); m.bola(0, .03, .03, .07, .07, .07, c); }); },
    'dreads longos': (m, H) => { capa(m, H, { borda: linha(37, 6, -20), vol: .1 }); const o = { y: -1.65, vol: .14, solta: 2 }; let k = 0; for (const [n, d0, s, y] of [[23, 56, .15, -1.7], [17, 66, .23, -1.45]]) for (let i = 0; i < n; i++) { const az = mix(d0, 360 - d0, i / (n - 1)), q = { ...o, y: y - acaso(k) * .25, abre: .06 + acaso(k + 5) * .06 }, ps = []; for (let j = 0; j <= 9; j++) ps.push(fio(H, q, az, j / 9, s * H.vol)); dread(m, H, ps, .078, k++); } for (let i = 0; i < 7; i++) { const az = mix(-52, 52, i / 6), ps = []; for (let j = 0; j <= 6; j++) ps.push(H.C.D(V.norm(giraAte([0, 1, .1], dir(az * 1.25, 28 - abs(az) * .55 + acaso(i) * 6), j / 6)), .17 * H.vol)); dread(m, H, ps, .078, k++); } },
    'lateral raspada': (m, H) => { degrade(m, H, { alto: 50 }); capa(m, H, { borda: az => ((az + 180) % 360 + 360) % 360 - 180 > 0 ? linha(37, 6, -10)(az) : linha(40, 38, 30)(az), vol: .11 }); longo(m, H, { so: [40, 168], y: a => -.95 - .2 * suave(60, 120, a), parte: -.42, n: 16, vol: .16, onda: .02 }); franja(m, H, { de: -26, ate: 62, parte: -.42, n: 9, varre: 12, vol: .14, fim: a => 34 - (a + 26) * .5 }); },
    coque: (m, H) => { puxado(m, H, [0, .93, -.4]); coque(m, H, H.C.D(V.norm([0, .93, -.4]), .3), .37); },
    'frida com flores': (m, H) => { puxado(m, H, [0, .7, -.75], { dois: 0 }); const ps = []; for (let j = 0; j <= 10; j++) { const a = mix(-96, 96, j / 10); ps.push(H.C.D(V.norm([sin(a * G), cos(a * G) * .95, .18]), .1)); } tranca(m, H, ps, .15); [['#e5383b', -42, .2], ['#ffcf3f', -20, .17], ['#ec5fa3', 2, .21], ['#f2812e', 24, .17], ['#e5383b', 45, .19]].forEach(([c, a, r]) => { const p = H.C.D(V.norm([sin(a * G), cos(a * G) * .9, .34]), .16); m.em({ x: p[0], y: p[1], z: p[2], rx: 20, rz: -a * .8 }, () => B.flor(m, r, c)); }); },
    careca: () => {},
    moicano: (m, H) => { degrade(m, H, { alto: 60, forca: .7 }); for (let i = 0; i < 15; i++) { const w = mix(34, 206, i / 14), s = acaso(i), al = (.42 + .2 * sin(i / 14 * PI)) * H.vol * (1 + .6 * H.cres); for (const x of [-.09, .09]) { const d = V.norm([x, sin(w * G), cos(w * G)]), a = H.C.D(d, -.02), n = V.norm([d[0] * .3, d[1], d[2]]), f = [0, -cos(w * G) * -.2, -.12]; m.tubo([a, V.soma(a, n, al * .5), V.soma(V.soma(a, n, al * (.95 + s * .18)), f, .9)], t => .125 * (1 - pow(t, 2.2) * .85), (t, u, p) => H.tinta(t, p, i), { mat: 'p', nu: 8, nv: 9, ach: .8 }); } } },
    'dois coques': (m, H) => { puxado(m, H, [.62, .84, -.1], { dois: 1 }); for (const s of [-1, 1]) coque(m, H, H.C.D(V.norm([s * .62, .84, -.1]), .2), .29, s > 0 ? 0 : 1); },
    'rabo de cavalo': (m, H) => { puxado(m, H, [0, .62, -.85]); const p = H.C.D(V.norm([0, .62, -.85]), .12); m.em({ x: p[0], y: p[1], z: p[2], rx: -48 }, () => m.anel(0, 0, 0, .13, .055, cor('corAcessorio', H.l), 'b', { gx: 90 })); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = i ? .1 : 0, x = sin(a) * r, y = cos(a) * r, s = acaso(i); m.tubo([V.soma(p, [x * .6, y * .6, .02]), V.soma(p, [x * 1.5, .1 + y, -.3]), V.soma(p, [x * 2, -.35 * H.comp + y, -.5 - s * .08]), V.soma(p, [x * 2.1 + (s - .5) * .1, -1.0 * H.comp, -.42]), V.soma(p, [x * 1.1, (-1.62 - s * .15) * H.comp, -.26])], t => .125 * (.6 + .5 * sin(min(1, t * 1.5) * PI * .7)) * (1 - pow(t, 4) * .8), (t, u, q) => H.tinta(.2 + t * .8, q, i), { mat: 'p', nu: 8, nv: 18 }); } },
    'marias-chiquinhas': (m, H) => { puxado(m, H, [.93, .2, -.32], { dois: 1 }); franja(m, H, { fim: 20, n: 9, de: -44, ate: 44, vol: .09 }); for (const s of [-1, 1]) { const p = H.C.D(V.norm([s * .93, .2, -.32]), .1); m.bola(p[0], p[1], p[2], .11, .11, .11, cor('corAcessorio', H.l), 'b'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .1 : 0, x = sin(a) * r, z = cos(a) * r, k = acaso(i + 3); m.tubo([p, V.soma(p, [s * (.22 + x), .06, z]), V.soma(p, [s * (.36 + x * 1.6), -.45 * H.comp, z * 1.7]), V.soma(p, [s * (.3 + x * 1.6), -1.0 * H.comp, z * 1.6 + .05]), V.soma(p, [s * (.2 + x * .7), (-1.5 - k * .12) * H.comp, z + .1])], t => .125 * (.55 + .55 * sin(min(1, t * 1.6) * PI * .68)) * (1 - pow(t, 4) * .8), (t, u, q) => H.tinta(.2 + t * .8, q, i), { mat: 'p', nu: 8, nv: 16 }); } } },
    'tranças': (m, H) => { puxado(m, H, [.8, -.12, -.5], { dois: 1 }); for (const s of [-1, 1]) { const p = H.C.D(V.norm([s * .8, -.12, -.5]), .06); tranca(m, H, [p, V.soma(p, [s * .16, -.32 * H.comp, .06]), V.soma(p, [s * .2, -.85 * H.comp, .2]), V.soma(p, [s * .14, -1.5 * H.comp, .32])], .17, 0, cor('corAcessorio', H.l)); } },
    'dois puffs crespos': (m, H) => { puxado(m, H, [.72, .74, -.1], { dois: 1 }); for (const s of [-1, 1]) { const c = H.C.D(V.norm([s * .72, .74, -.1]), .3 * H.vol); m.bola(...c, .36, .36, .36, H.tinta(.3, c, 0), 'p'); espalha(90, 2, (d, i) => { const p = V.soma(c, d, .35), r = .08 + acaso(i) * .035; m.bola(...p, r, r, r, H.tinta(.4 + acaso(i + 2) * .5, p, i % 5), 'p', { nu: 7, nv: 5 }); }); m.anel(...H.C.D(V.norm([s * .72, .74, -.1]), .03), .2, .045, cor('corAcessorio', H.l), 'b', { gx: 62, gy: s * 12 }); } },
    'espetado de anime': (m, H) => { capa(m, H, { borda: linha(38, 2, -26), vol: .13 }); tufos(m, H, { n: 74, ate: 1.4, dentro: topo(linha(40, 8, -18)), fluxo: d => [d[0] * .7, .55, d[2] * .4 - .5], comp: 26, r: .21, sobe: .62, base: .02, pe: 1, solto: .5, ponta: .985, fino: 1.15, ach: .75 }); franja(m, H, { n: 7, de: -50, ate: 50, r: .17, fim: (a, u) => 22 - (Math.round(u * 6) % 2) * 12, vol: .15, bico: .96, solto: 3 }); },
    chamas: (m, H) => { const f0 = H.tinta; const T2 = (t, p, i) => mistura(mistura(f0(t, p, i), '#ffd23f', suave(.35, .75, t) * .75), '#fff6cf', suave(.85, 1, t) * .5); capa(m, H, { borda: linha(38, 4, -24), vol: .14 }); const H2 = { ...H, tinta: T2 }; tufos(m, H2, { n: 82, ate: 1.35, dentro: topo(linha(36, 8, -16)), fluxo: d => [-d[0] * .25, 1, -d[2] * .2 - .12], comp: 30, r: .19, sobe: .6, base: .04, pe: 1, solto: .35, ponta: .985, fino: 1.2, onda: .09 }); }
  };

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
  function nariz(m, H, l) {
    const n = de('nariz', l).n; if (n === 'sem nariz') return;
    const p = H.C.naFrente(0, -.13 - v('altNariz', l) * .1), s = 1 + .45 * v('tamNariz', l), L = 1 + .45 * v('largNariz', l), c = mistura(H.pele, '#ff5a4a', .06), e = tom(H.pele, .45);
    const furos = (x, y, z, r) => m.dois(() => m.bola(x, y, z, r, r * .7, r * .5, e, 'f', { nu: 8, nv: 6 }));
    m.em({ x: p[0], y: p[1], z: p[2], sx: s * L, sy: s, sz: s }, () => ({
      normal: () => { m.bola(0, 0, .02, .088, .078, .1, c); m.dois(() => m.bola(.07, -.02, .0, .045, .042, .05, c)); }, 'botãozinho': () => m.bola(0, 0, .012, .062, .055, .066, c), redondo: () => m.bola(0, 0, .035, .105, .1, .11, c), fino: () => { m.tubo([[0, .16, -.03], [0, .05, .03], [0, -.03, .055]], t => .035 + t * .02, c); m.dois(() => m.bola(.04, -.035, .02, .03, .03, .035, c)); },
      largo: () => { m.bola(0, .0, .03, .1, .08, .09, c); m.dois(() => m.bola(.105, -.02, .0, .065, .058, .06, c)); furos(.06, -.055, .06, .024); }, arrebitado: () => { m.bola(0, .02, .05, .075, .068, .085, c, 'f', { gx: -25 }); m.dois(() => m.bola(.055, -.015, .015, .04, .038, .045, c)); furos(.03, -.02, .105, .015); }, pontudo: () => m.tubo([[0, .1, -.04], [0, .02, .05], [0, -.03, .2]], t => .075 * (1 - t * .75), c),
      'com ossinho': () => { m.tubo([[0, .2, -.05], [0, .11, .045], [0, .0, .05], [0, -.05, .075]], t => .046 + .02 * sin(t * 6) + t * .02, c); m.dois(() => m.bola(.055, -.05, .02, .04, .036, .045, c)); }, batata: () => { m.bola(0, -.01, .055, .13, .115, .12, mistura(c, '#e0483f', .12)); m.dois(() => m.bola(.12, -.03, .02, .06, .055, .06, c)); }, comprido: () => { m.tubo([[0, .16, -.04], [0, .02, .06], [0, -.13, .11]], t => .05 + t * .035, c); m.dois(() => m.bola(.05, -.11, .05, .04, .04, .045, c)); },
      'só dois furinhos': () => furos(.032, 0, .004, .017), 'de palhaço': () => m.bola(0, 0, .1, .15, .15, .15, '#ee2f36', 'b'), 'de porquinho': () => { m.bola(0, 0, .03, .15, .115, .09, '#ff9db5', 'f', { ex: .7 }); m.dois(() => m.bola(.05, 0, .115, .026, .042, .012, '#c4506e')); }, 'de gatinho': () => { m.em({ z: .03, y: -.01 }, () => m.placa(F.suave([[-.07, .045], [0, .05], [.07, .045], [0, -.05]]), .05, '#ff8fae', 'b')); },
      'com piercing': () => { m.bola(0, 0, .02, .088, .078, .1, c); m.dois(() => m.bola(.07, -.02, .0, .045, .042, .05, c)); m.anel(.075, -.045, .045, .036, .009, '#e9edf5', 'm', { gy: 60 }); }
    })[n]());
  }
  function orelha(m, H, l) {
    const n = de('orelha', l).n, s = (1 + .45 * v('tamOrelha', l)) * (n === 'pequena' ? .72 : 1), p = H.C.D(dir(92, -4), -.03), c = mistura(H.pele, '#ff5a4a', .06), e = mistura(tom(H.pele, .72), '#c8424a', .18), X = m.orelhaX = { x: p[0] + .06 * s, y: p[1] - .2 * s, z: p[2] + .02, s };
    if (n === 'escondida') return;
    m.dois(() => m.em({ x: p[0], y: p[1], z: p[2], ry: n === 'de abano' ? -50 : -20, rz: n === 'de abano' ? -8 : -6, s }, () => {
      const alto = { 'de elfo': 1, comprida: 1.42 }[n] || 1.12;
      if (n === 'de elfo') { m.tubo([[.0, -.12, 0], [.08, .02, -.02], [.2, .22, -.08], [.34, .44, -.14]], t => .13 * (1 - pow(t, 1.4) * .88), c, { ach: .45, fora: () => [.3, 0, 1], nu: 10 }); m.tubo([[.04, -.08, .05], [.1, .05, .035], [.19, .2, -.02]], t => .06 * (1 - t * .7), e, { ach: .4, fora: () => [.3, 0, 1] }); return; }
      m.sup((u, w) => { const a = u * 2 * PI, b = w * PI, r = sin(b); return [.05 + .125 * r * sin(a) * .95, .17 * alto * cos(b) + (alto > 1.3 ? -.03 : 0), .058 * r * cos(a) + .03 * cos(b)]; }, 16, 12, c); m.anel(.062, .015, .018, .092, .026, c, 'f', { sy: alto * 1.25, n: 18, nr: 6 }); m.bola(.06, .0, .042, .062, .1 * alto, .02, e);
    }));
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
