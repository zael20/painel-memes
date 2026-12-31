/* BONECO 3D, parte 5: corpo, poses, roupas, calças e calçados. Quadril em y = 0. */
(function () {
  'use strict';
  const B = window.AV3, { T, PI, G, mix, lim, suave, sp, acaso, rgb, mistura, tom, claro, V, F, curva, de, v, cor } = B, { sin, cos, abs, min, max, pow } = Math;

  // ---------- poses ---------- pontos do lado direito da tela (o outro lado é espelhado). bracoD = só o braço da direita
  const POSES = {
    pe: { braco: [[.5, 1.0, 0], [.71, .55, .02], [.72, .12, .12]], perna: [[.25, .06, 0], [.27, -.5, .05], [.27, -1.02, .0]], pe: 0 },
    aceno: { braco: [[.5, 1.0, 0], [.71, .55, .02], [.72, .12, .12]], bracoD: [[.5, 1.0, 0], [.95, .88, .08], [1.27, 1.42, .2]], perna: [[.25, .06, 0], [.27, -.5, .05], [.27, -1.02, .0]], pe: 0 },
    pulo: { braco: [[.5, 1.02, 0], [.9, .92, .04], [1.2, 1.24, .12]], perna: [[.25, .06, 0], [.36, -.36, .3], [.33, -.82, .04]], pe: 38 },
    sentado: { braco: [[.5, 1.0, 0], [.74, .56, .06], [.6, .2, .46]], perna: [[.25, .1, .06], [.36, .14, .74], [.38, -.46, .9]], pe: 4 }
  };
  const SEGURA = [[.5, 1.0, 0], [.82, .62, .16], [.86, .72, .62]];   // braço que segura alguma coisa
  // ---------- corpo ---------- [altura, meia largura, meia grossura]
  const PERFIL = [[1.24, .16, .15], [1.17, .3, .2], [1.08, .455, .27], [.95, .53, .32], [.76, .54, .345], [.5, .505, .35], [.26, .51, .37], [.06, .54, .39], [-.1, .5, .37], [-.2, .34, .26]];
  function medidas(l) {
    const p = v('peso', l), barriga = p > 0 ? .34 * p : .1 * p, larg = p > 0 ? .2 * p : .15 * p;
    // ponto do tronco: az em radianos (0 = frente), y = altura, sai = para fora
    const Tor = (az, y, sai = 0) => {
      let i = 0; while (i < PERFIL.length - 2 && PERFIL[i + 1][0] > y) i++; const a = PERFIL[i], b = PERFIL[i + 1], t = lim((a[0] - y) / (a[0] - b[0])), k = suave(1.1, .35, y), q = [PERFIL[max(0, i - 1)], a, b, PERFIL[min(PERFIL.length - 1, i + 2)]].map(z => z.slice(1)), cr = j => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * t + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * t * t + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * t ** 3);
      const w = cr(0) * (1 + (larg + barriga * .35) * k) + sai, d = cr(1) * (1 + (larg + barriga * (cos(az) > 0 ? 1.15 : .5)) * k) + sai; return [w * sp(sin(az), .86), y, d * sp(cos(az), .86)];
    };
    return { Tor, larg, peso: p, ombro: (.5 + larg * .45) / .5, grosso: 1 + p * (p > 0 ? .3 : .2) };
  }
  const trecho = (ps, a, b, n = 5) => Array.from({ length: n + 1 }, (_, i) => curva(ps, mix(a, b, i / n)));

  // ---------- roupas ---------- manga: curta, longa, nua. barra: até onde desce. pinta(g, t, x): desenho na tela da roupa; x = 1,707 nas costas
  const X2 = B.COSTAS_U, linhaV = (g, t, c, x, w = .02) => t.risco(g, x, c, w);
  const decote = (g, t, l, forma, borda) => { for (const [x, d] of forma) { g.save(); g.translate(x, 0); if (borda) t.risco(g, d, t.cs(borda), .09); t.cam(g, d, t.cs(cor('pele', l))); g.restore(); } };
  const ziper = (g, t, c = '#d9dee8') => { t.risco(g, 'M0 0V1.4', 'rgba(0,0,0,.35)', .035); g.setLineDash([.018, .018]); t.risco(g, 'M0 0V1.4', c, .022); g.setLineDash([]); };
  const botoes = (g, t, c, ys, x = 0) => { for (const y of ys) { t.bola(g, x, y, .026, 'rgba(0,0,0,.35)'); t.bola(g, x, y - .006, .022, c); } };
  const lapela = (g, t, base, camisa, gravata) => { t.cam(g, 'M-.24-.02L0 .62L.24-.02Z', t.cs(camisa)); t.risco(g, 'M0 .06V.6', 'rgba(0,0,0,.12)', .012); if (gravata) { t.cam(g, 'M-.05 .06H.05L.035 .13L.075 .5L0 .6L-.075 .5L-.035 .13Z', t.cs(gravata)); t.risco(g, 'M-.035 .13H.035', 'rgba(0,0,0,.35)', .014); } for (const s of [-1, 1]) { t.cam(g, `M${s * .22}-.02L${s * .4}.0L${s * .36}.26L${s * .27}.24L${s * .3}.34L0 .66Z`, t.cs(tom(base, claro(base) ? .84 : 1.14))); t.risco(g, `M${s * .22}-.02L0 .66`, 'rgba(0,0,0,.35)', .012); } t.risco(g, 'M0 .66V1.4', 'rgba(0,0,0,.4)', .016); };
  const bolso = (g, t) => { t.risco(g, 'M-.3 .82L-.36 1.12H.36L.3 .82Z', 'rgba(0,0,0,.22)', .018); };
  const R = {
    camiseta: { manga: 'curta' }, 'camiseta gola V': { manga: 'curta', pinta: (g, t, c, c2, l) => decote(g, t, l, [[0, 'M-.2-.02L0 .3L.2-.02Z']], tom(c, .82)), semGola: 1 }, 'decote redondo': { manga: 'curta', pinta: (g, t, c, c2, l) => decote(g, t, l, [[0, 'M-.34-.02C-.32 .3 .32 .3 .34-.02Z']], tom(c, .84)), semGola: 1 },
    'moletom com capuz': { manga: 'longa', folga: .035, punho: 1, capuz: 1, pinta: (g, t) => bolso(g, t), mais: (m, M, c, c2) => m.dois(s => { m.tubo([M.Tor(.32, 1.05, .1), M.Tor(.24, .9, .09), M.Tor(.23, .72 + s * .03, .08)], .02, c2, { nu: 6 }); m.bola(...M.Tor(.23, .7 + s * .03, .08), .028, .04, .028, c2, 'b', { nu: 6, nv: 5 }); }) },
    'suéter com gola': { manga: 'longa', folga: .03, punho: 1, rola: 1, pinta: (g, t) => { g.globalAlpha = .1; for (let x = -1.7; x < 3.5; x += .085) t.risco(g, `M${x} 0V1.4`, '#000', .02); g.globalAlpha = 1; } },
    blazer: { manga: 'longa', folga: .03, barra: -.16, pinta: (g, t, c, c2) => { lapela(g, t, c, '#f4f4f8'); botoes(g, t, '#d9b45a', [.8, .98], .07); } }, 'blazer com camisa': { manga: 'longa', folga: .03, barra: -.16, pinta: (g, t, c, c2) => { lapela(g, t, c, c2); botoes(g, t, '#2a2530', [.8, .98], .07); } },
    'macacão': { manga: 'curta', camisa: 1, pinta: (g, t, c, c2) => { for (const x of [0, X2]) { g.save(); g.translate(x, 0); t.cam(g, x ? 'M-.34 .62H.34V1.4H-.34Z' : 'M-.3 .4H.3L.36 .7V1.4H-.36V.7Z', t.cs(c)); g.fillStyle = t.cs(c); g.fillRect(-.9, .78, 1.8, .7); t.risco(g, x ? 'M-.36-.05L.24 .7M.36-.05L-.24 .7' : 'M-.36-.05L-.24 .48M.36-.05L.24 .48', t.cs(c), .12); if (!x) { t.risco(g, 'M-.14 .55H.14V.78Q0 .86-.14 .78Z', 'rgba(0,0,0,.22)', .016); botoes(g, t, '#f2c94c', [.47], -.24); botoes(g, t, '#f2c94c', [.47], .24); } g.restore(); } } },
    regata: { manga: 'nua', semGola: 1, pinta: (g, t, c, c2, l) => { const p = t.cs(cor('pele', l)); decote(g, t, l, [[0, 'M-.24-.02C-.22 .3 .22 .3 .24-.02Z'], [X2, 'M-.24-.02C-.22 .16 .22 .16 .24-.02Z']], tom(c, .85)); for (const x of [-X2 / 2, X2 / 2, X2 * 1.5]) { t.bola(g, x, .16, .4, t.cs(tom(c, .85)), .36); t.bola(g, x, .15, .37, p, .33); } } },
    'camisa e gravata': { manga: 'longa', colarinho: 1, pinta: (g, t, c, c2) => { t.risco(g, 'M0 0V1.4', 'rgba(0,0,0,.14)', .014); t.cam(g, 'M-.055 .06H.055L.04 .14L.09 .72L0 .86L-.09 .72L-.04 .14Z', t.cs(c2)); t.risco(g, 'M-.04 .14H.04', 'rgba(0,0,0,.35)', .016); g.save(); g.clip(new Path2D('M-.04 .14L-.09 .72L0 .86L.09 .72L.04 .14Z')); for (let y = .2; y < 1; y += .13) t.risco(g, `M-.12 ${y + .08}L.12 ${y - .04}`, 'rgba(255,255,255,.35)', .025); g.restore(); } },
    'jaqueta college': { manga: 'longa', folga: .035, punho: 1, mangaC2: 1, listrada: 1, pinta: (g, t, c, c2) => { t.risco(g, 'M0 0V1.4', 'rgba(0,0,0,.3)', .016); botoes(g, t, t.cs(c2), [.2, .42, .64, .86, 1.06], .045); g.save(); g.translate(-.26, .36); t.texto(g, 'G', 0, 0, .26, t.cs(c2)); g.restore(); g.save(); g.translate(X2, .58); t.cam(g, t.estr(.3), t.cs(c2)); g.restore(); } },
    'jaqueta de couro': { manga: 'longa', folga: .03, brilho: 1, pinta: (g, t, c) => { t.cam(g, 'M-.18-.02L0 .4L.18-.02Z', '#f0f0f4'); for (const s of [-1, 1]) { t.cam(g, `M${s * .16}-.02L${s * .4}.0L${s * .34}.34L0 .42Z`, t.cs(tom(c, 1.12))); t.risco(g, `M${s * .4}.0L${s * .34}.34L0 .42`, 'rgba(0,0,0,.45)', .012); } g.save(); g.translate(.05, .4); ziper(g, t); g.restore(); t.risco(g, 'M-.36 .8L-.16 .72M.36 .8L.18 .72', '#d9dee8', .018); } },
    'camisa de time': { manga: 'curta', golaC2: 1, mangaBorda: 1, pinta: (g, t, c, c2) => { const n = claro(c2) === claro(c) ? (claro(c) ? '#1b1a22' : '#ffffff') : t.cs(c2), b = claro(c2) === claro(c) ? null : claro(c2) ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.6)'; t.texto(g, '10', X2, .52, .52, n, b); t.texto(g, '10', .22, .36, .2, n, b); } },
    vestido: { manga: 'nua', semGola: 1, saia: 1, pinta: (g, t, c, c2, l) => { R.regata.pinta(g, t, c, c2, l); g.fillStyle = t.cs(c2); g.fillRect(-2, .82, 6, .09); } }, 'vestido de festa': { manga: 'nua', semGola: 1, saia: 2, brilho: 1, pinta: (g, t, c, c2, l) => { const p = t.cs(cor('pele', l)); g.fillStyle = p; g.fillRect(-2, 0, 6, .26); for (const x of [0, X2]) { g.save(); g.translate(x, .26); t.cam(g, x ? 'M-1 0H1V.1H-1Z' : 'M-.9 .02Q-.45 .0-.27-.05Q-.1-.06 0 .06Q.1-.06 .27-.05Q.45 .0 .9 .02V.12H-.9Z', t.cs(c)); g.restore(); } for (let i = 0; i < 150; i++) t.bola(g, acaso(i) * 3.4 - .85, .36 + acaso(i + 200) * .95, .012, 'rgba(255,255,255,.85)'); t.risco(g, 'M-1 .84H3', t.cs(c2), .07); } },
    'super-herói': { manga: 'longa', brilho: 1, luva: 1, pinta: (g, t, c, c2) => { t.cam(g, 'M-.27 .28H.27L.2 .52L0 .72L-.2 .52Z', t.cs(c2)); t.cam(g, 'M-.21 .33H.21L.15 .5L0 .64L-.15 .5Z', t.cs(c)); g.save(); g.translate(0, .45); t.cam(g, t.raio(.13), t.cs(c2)); g.restore(); g.fillStyle = t.cs(c2); g.fillRect(-2, 1.0, 6, .14); t.bola(g, 0, 1.07, .09, '#ffd23f', .07); } },
    quimono: { manga: 'longa', mangaLarga: 1, barra: -.16, pinta: (g, t, c, c2) => { t.cam(g, 'M-.14-.02L.04 .3L.16-.02Z', '#f6f2ee'); t.risco(g, 'M.2-.05L-.26 .8M-.2-.05L.02 .32', t.cs(c2), .09); g.fillStyle = t.cs(c2); g.fillRect(-2, .72, 6, .3); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-2, .84, 6, .035); }, mais: (m, M, c, c2) => { const p = M.Tor(PI, .36, .12); m.em({ x: p[0], y: p[1], z: p[2] }, () => { m.dois(() => m.bola(.17, .04, 0, .18, .15, .09, c2, 'f', { gz: 20 })); m.bola(0, 0, -.03, .09, .11, .09, tom(c2, .85)); }); } },
    polo: { manga: 'curta', colarinho: 'c2', mangaBorda: 1, pinta: (g, t, c, c2) => { t.risco(g, 'M0 .02V.36', 'rgba(0,0,0,.2)', .08); t.risco(g, 'M0 .02V.36', t.cs(tom(c, .93)), .065); botoes(g, t, '#fff', [.14, .27]); } },
    'camisa aberta': { manga: 'longa', folga: .03, colarinho: 1, barra: -.14, pinta: (g, t, c, c2, l) => { t.cam(g, 'M-.17-.02L-.2 1.4H.2L.17-.02Z', t.cs(c2)); t.risco(g, 'M-.17-.02L-.2 1.4M.17-.02L.2 1.4', 'rgba(0,0,0,.28)', .02); } },
    colete: { manga: 'longa', camisa: 1, colarinho: 'camisa', pinta: (g, t, c, c2) => { t.cam(g, 'M-.42-.05L-.44 1.4H.44L.42-.05L.24-.05L0 .5L-.24-.05Z', t.cs(c)); g.save(); g.translate(X2, 0); t.cam(g, 'M-.45-.05V1.4H.45V-.05Z', t.cs(c)); g.restore(); g.fillStyle = t.cs(c); g.fillRect(-2, .6, 6, .8); t.cam(g, 'M-.2-.05L0 .5L.2-.05Z', t.cs(c2)); t.risco(g, 'M0 .5V1.4', 'rgba(0,0,0,.3)', .014); botoes(g, t, '#e0b04a', [.62, .8, .98]); } },
    'casaco de pelo': { manga: 'longa', folga: .05, barra: -.18, pelos: 1, pinta: (g, t) => { t.risco(g, 'M0 .1V1.4', 'rgba(0,0,0,.3)', .02); botoes(g, t, '#4a2f22', [.45, .7, .95], .08); } },
    armadura: { manga: 'longa', brilho: 1, metal: 1, pinta: (g, t, c, c2) => { t.risco(g, 'M0 .1V.75M-.5 .3Q0 .75 .5 .3M-2 .82H4M-2 .98H4M-2 1.12H4', 'rgba(0,0,0,.35)', .022); g.save(); g.translate(0, .36); t.cam(g, t.estr(.12), t.cs(c2)); g.restore(); }, mais: (m, M, c, c2) => m.dois(() => { m.bola(.56 * M.ombro, 1.02, 0, .27, .2, .26, tom(c, 1.12), 'm'); m.anel(.6 * M.ombro, .93, 0, .22, .03, c2, 'm', { gx: 90, gy: 20 }); }) },
    astronauta: { manga: 'longa', folga: .06, punho: 1, anelGola: 1, luva: 1, pinta: (g, t, c, c2) => { g.fillStyle = '#dfe3ec'; g.beginPath(); g.roundRect(-.24, .4, .48, .36, .06); g.fill(); for (const [i, k] of ['#e5484d', '#3b6cf6', '#f5c518'].entries()) t.bola(g, -.13 + i * .13, .5, .035, k); g.fillStyle = '#39405a'; g.fillRect(-.16, .6, .32, .07); t.risco(g, 'M-2 .95H4', t.cs(c2), .05); }, mais: (m, M, c, c2) => { m.caixa(0, .72, -.5, .62, .72, .24, .08, tom(c, .92)); m.caixa(0, .8, -.64, .3, .1, .06, .03, c2); } },
    'pijama de bichinho': { manga: 'longa', folga: .05, punho: 1, capuz: 2, pinta: (g, t, c, c2) => { t.bola(g, 0, .78, .3, t.cs(c2), .42); botoes(g, t, '#fff', [.12, .24]); } },
    cropped: { manga: 'curta', barra: .42 }, babado: { manga: 'curta', semGola: 1, pinta: (g, t, c, c2, l) => decote(g, t, l, [[0, 'M-.32-.02C-.3 .2 .3 .2 .32-.02Z']]), mais: (m, M, c, c2) => { m.sup((u, w) => { const a = u * 2 * PI, p = M.Tor(a, mix(1.04, .78, w), .03 + w * .07 * (1 + .55 * cos(a * 13)) + .02); return p; }, 104, 6, c2); m.sup((u, w) => { const a = u * 2 * PI; return M.Tor(a, mix(.0, -.16, w), .03 + w * .06 * (1 + .55 * cos(a * 13))); }, 104, 5, c2); } }
  };

  function mao(m, p, d, c, o = {}) {   // p = pulso, d = direção do braço
    const q = V.soma(p, d, .1); m.bola(...q, .135, .135, .135, c); m.bola(q[0] - .07, q[1] + .05, q[2] + .09, .05, .062, .05, c, 'f', { nu: 9, nv: 7 }); return V.soma(q, d, .06);
  }
  function bracos(m, M, l, P, r, base, c2, matR) {
    const pele = rgb(cor('pele', l)), k = M.grosso, res = {};
    m.dois(s => {
      const ps = (s > 0 && P.bracoD || P.braco).map((p, i) => [p[0] + (i < 2 ? 1 : .6) * .5 * (M.ombro - 1), p[1], p[2]]), fim = ps[2], d = V.norm(V.sub(fim, curva(ps, .85))), rr = t => mix(.155, .118, t) * k, cm = r.mangaC2 || r.camisa ? c2 : base;
      const rep = !r.mangaC2 && !r.camisa && B.temRep(l) && !de('roupa', l).semEstampa, op = rep ? { mat: matR, uv: (u, t) => [.33 + u * .1 + (s > 0 ? 0 : .5), .85 - t * .5] } : { mat: r.brilho ? (r.metal ? 'm' : 'b') : 'f' }, cc = rep ? '#ffffff' : cm;
      if (r.manga !== 'longa') m.tubo(ps, rr, pele, { nu: 12, nv: 14 }); const h = mao(m, fim, d, r.luva ? c2 : pele); if (s > 0) res.d = [h, d]; else res.e = [[-h[0], h[1], h[2]], d];
      if (r.manga === 'curta') { const q = trecho(ps, -.0, .46); m.tubo(q, t => (.185 + .035 * t) * k, cc, { nu: 14, nv: 8, ...op, pontas: false }); const f = q[5], dd = V.norm(V.sub(f, q[4])); m.em({ x: f[0], y: f[1], z: f[2] }, () => aro(m, dd, .205 * k, .026, r.mangaBorda ? c2 : tom(cm, .92))); m.bola(...ps[0], .2 * k, .185 * k, .19 * k, rep ? base : cm); }
      if (r.manga === 'longa') { const g = r.folga || .02, L = r.mangaLarga; m.tubo(trecho(ps, 0, L ? .93 : .98, 8), t => (mix(.19, .155 + (L ? .14 : 0), t) + g) * k * (1 + (L ? 0 : .03 * sin(t * 26) * suave(.45, .6, t))), cc, { nu: 14, nv: 22, ...op, pontas: L ? false : undefined }); m.bola(...ps[0], (.19 + g) * k, (.18 + g) * k, (.19 + g) * k, rep ? base : cm); if (r.punho || r.pelos) { m.em({ x: fim[0], y: fim[1], z: fim[2] }, () => { const h2 = V.soma([0, 0, 0], d, -.02); m.tubo([V.soma(h2, d, -.05), V.soma(h2, d, .05)], (.15 + g) * k, r.pelos ? c2 : r.listrada ? c2 : tom(cm, .86), { nu: 14, nv: 3 }); }); } }
    });
    return res;
  }
  function aro(m, d, R0, r, c, mat) { const a = V.norm(V.cruz(d, abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), b = V.cruz(d, a), n = 18; m.sup((u, w) => { const x = u * 2 * PI, y = w * 2 * PI, q = R0 + r * cos(y); return V.soma(V.soma(a.map(z => z * q * cos(x)), b, q * sin(x)), d, r * sin(y)); }, n, 7, c, { mat, voltaV: 1 }); }

  // ---------- calças e saias ----------
  const CALCAS = { 'calça': { r: .205, ate: 1 }, moletom: { r: .235, ate: .97, punho: 1 }, jeans: { r: .208, ate: 1, dobra: 1, jeans: 1 }, 'calça rasgada': { r: .205, ate: 1, rasgo: 1, jeans: 1 }, 'boca de sino': { r: .2, ate: 1.02, sino: .13 }, bermuda: { r: .25, ate: .52, aberta: 1 }, shortinho: { r: .235, ate: .26, aberta: 1 } };
  function saia(m, M, l, P, c, comp, cheia, mat) {   // acompanha as pernas: em pé cai reta, sentado passa por cima dos joelhos
    const sent = P.perna === POSES.sentado.perna, w = 1 + M.larg, n = cheia ? 11 : 8, am = cheia ? .1 : .055, A = (a, x, y, z, rx, rz, on) => { const q = 1 + on * cos(a * n); return [x + rx * w * q * sin(a), y, z + rz * w * q * cos(a)]; };
    const aneis = sent ? [a => A(a, 0, .3, 0, .53, .39, 0), a => [.6 * w * sin(a), .13 + .2 * cos(a) * suave(-1, 1, cos(a)), .16 + .42 * cos(a)], a => [.66 * w * sin(a) * (1 + am * .5 * cos(a * n)), .13 + .28 * cos(a), .58 + (cos(a) > 0 ? .12 : 0) * cos(a)], a => [(.7 + (cheia ? .1 : 0)) * w * sin(a) * (1 + am * cos(a * n)), (comp > .6 ? -.16 : .0) + .3 * cos(a), .95 + (cos(a) > 0 ? .1 : -.05) * abs(cos(a))], ...(comp > .6 ? [a => A(a, 0, -.42, .93, .62 + (cheia ? .12 : 0), .3, am)] : [])]
      : [a => A(a, 0, .3, 0, .53, .39, 0), a => A(a, 0, .05, 0, .6, .46, am * .3), a => A(a, 0, .3 - comp * .62, 0, .66 + (cheia ? .12 : 0), .52 + (cheia ? .1 : 0), am * .7), a => A(a, 0, .3 - comp, 0, .74 + (cheia ? .3 : 0), .6 + (cheia ? .26 : 0), am)];
    m.sup((u, t) => curva(aneis.map(f => f(u * 2 * PI)), t), n * 9, 16, (u, t) => tom(c, .93 + .07 * cos(u * 2 * PI * n) * t), { mat: mat || 'f' });
  }
  function pernas(m, M, l, P, vest) {
    const b = de('baixo', l).n, c = rgb(cor('corBaixo', l)), pele = rgb(cor('pele', l)), k = 1 + (M.grosso - 1) * .7, S = CALCAS[b], cR = rgb(cor('corRoupa', l)), res = {};
    if (b === 'cauda de sereia' && !vest) {
      const [h, j, f] = P.perna, ps = [[0, .15, 0], [0, j[1] * .5 + .06, j[2] * .55], [0, j[1], j[2] + .02], [0, f[1] - .05, f[2] + .05], [0, f[1] - .3, f[2] + .22]]; m.tubo(ps, t => mix(.53, .1, pow(t, 1.15)) * k, (t, u) => tom(c, .86 + .24 * abs(sin(t * 46 + (Math.round(u * 16) % 2) * 1.57))), { nu: 24, nv: 40, ach: .8, mat: 'b' });
      const q = ps[4]; m.dois(() => m.em({ x: q[0], y: q[1], z: q[2], rx: 25, rz: -52 }, () => m.sup((u, w) => { const a = u * 2 * PI, y = w * .72, r = .2 * sin(min(1, w * 1.02) * PI) ** .7 + .015; return [r * sin(a), y, .06 * (1 - w) * cos(a) * (r / .2) + sin(w * 3) * .06]; }, 14, 12, (u, w) => tom(c, .8 + w * .5), { mat: 'b' }))); return res;
    }
    // quadril
    m.sup((u, t) => M.Tor(u * 2 * PI, mix(.34, -.2, t), t > .97 ? -.02 : .006), 26, 9, vest ? cR : S || b.startsWith('saia') ? c : pele); m.bola(0, -.12, 0, .4 * k, .14, .3 * k, vest ? cR : S || b.startsWith('saia') ? c : pele);
    if (S && !vest && (R[de('roupa', l).n].barra || 0) > .2) { m.sup((u, t) => M.Tor(u * 2 * PI, mix(.31, .2, t), .034 * sin(t * PI) ** .4), 30, 5, tom(c, S.punho ? .9 : .7)); if (S.jeans) m.caixa(0, .255, M.Tor(0, .25, .03)[2], .1, .075, .03, .015, '#e3b04b', 'm'); }
    m.dois(s => {
      const ps = P.perna, f = ps[2], dir = V.norm(V.sub(f, curva(ps, .85)));
      if (!S || vest || S.ate < .9 || S.rasgo) m.tubo(ps, t => mix(.185, .135, t) * k, pele, { nu: 12, nv: 14 });
      if (S && !vest) {
        const rr = t => (mix(S.r, S.r * .78 + (S.aberta ? .06 : 0), t) + (S.sino ? S.sino * suave(.45, 1, t) : 0)) * k;
        if (S.rasgo) { const z = [[0, .34], [.4, .47], [.53, .6], [.66, 1]]; for (const [a, e] of z) m.tubo(trecho(ps, a, e, 4), t => rr(mix(a, e, t)), c, { nu: 14, nv: 8, pontas: a === 0 ? undefined : false }); for (const [a] of [[.38], [.5], [.63]]) m.tubo(trecho(ps, a, a + .02, 2), t => rr(a) * .985, tom(c, 1.4), { nu: 12, nv: 2, pontas: false }); }
        else m.tubo(trecho(ps, 0, S.ate, 8), rr, c, { nu: 14, nv: 20, pontas: S.aberta || S.sino ? false : undefined });
        const e = curva(ps, min(1, S.ate)), d2 = V.norm(V.sub(e, curva(ps, min(1, S.ate) - .06)));
        if (S.aberta || S.dobra || S.sino) m.em({ x: e[0], y: e[1], z: e[2] }, () => aro(m, d2, rr(1) - .005, S.dobra ? .04 : .022, S.dobra ? tom(c, 1.35) : tom(c, .88))); if (S.punho) m.tubo([V.soma(e, d2, -.05), V.soma(e, d2, .04)], .165 * k, tom(c, .84), { nu: 14, nv: 3 });
      }
      m.em({ x: f[0], y: f[1], z: f[2], rx: P.pe }, () => (SAPATOS[de('calcado', l).n])(m, rgb(cor('corCalcado', l)), pele, s));
    });
    if (b === 'saia' && !vest) saia(m, M, l, P, c, .78); if (b === 'saia longa' && !vest) saia(m, M, l, P, c, 1.25);
    return res;
  }
  // ---------- calçados ---------- tornozelo em (0, 0, 0); chão em y = -0,28
  const pezinho = (m, p) => { m.bola(0, -.15, .1, .135, .11, .23, p, 'f', { ex: .85 }); m.tubo([[0, .05, 0], [0, -.12, .02]], .13, p); }, sola = (m, c, h = .07, z = .1, w = .32, d = .54) => m.caixa(0, -.28 + h / 2, z, w, h, d, .12, c);
  const cano = (m, c, y0, y1, r0, r1, mat) => m.torno([[r0 - .02, y0], [r0, y0 + .01], [mix(r0, r1, .5), mix(y0, y1, .5)], [r1, y1 - .02], [r1 - .015, y1], [r1 - .05, y1 - .02]], c, { mat, nu: 16 });
  const SAPATOS = {
    'tênis': (m, c) => { m.bola(0, -.13, .09, .162, .135, .265, c, 'f', { ex: .82 }); m.bola(0, -.18, .25, .15, .085, .115, '#f7f7fb'); sola(m, '#f7f7fb', .085, .1, .335, .57); m.anel(0, -.0, -.01, .135, .04, tom(c, .82), 'f', { gx: 90 }); for (const z of [.12, .18]) m.tubo([[-.08, -.015 - (z - .12) * .5, z], [0, .005 - (z - .12) * .6, z + .01], [.08, -.015 - (z - .12) * .5, z]], .014, '#ffffff', { nu: 5, nv: 5 }); m.dois(() => m.tubo([[.155, -.12, .0], [.165, -.15, .08], [.15, -.08, .17]], .017, claro(c) ? '#33313d' : '#ffffff', { nu: 5, nv: 6 })); },
    bota: (m, c) => { m.bola(0, -.13, .1, .165, .14, .26, c, 'b', { ex: .82 }); sola(m, tom(c, .4), .075, .1, .335, .55); cano(m, c, -.14, .27, .16, .185, 'b'); m.anel(0, .26, 0, .172, .028, tom(c, .7), 'f', { gx: 90 }); }, sapato: (m, c, p) => { m.tubo([[0, .05, 0], [0, -.1, .01]], .125, '#f2f2f6'); m.bola(0, -.155, .11, .15, .105, .27, c, 'b', { ex: .85 }); sola(m, tom(c, .45), .05, .11, .3, .55); m.anel(0, -.075, .0, .118, .026, tom(c, .8), 'b', { gx: 90 }); },
    chinelo: (m, c, p) => { pezinho(m, p); for (let i = 0; i < 4; i++) m.bola(-.085 + i * .057, -.18, .315, .032, .035, .04, p, 'f', { nu: 7, nv: 5 }); sola(m, c, .06, .12, .33, .56); m.dois(() => m.tubo([[.0, -.1, .27], [.07, -.055, .18], [.145, -.19, .07]], .022, tom(c, .7), { nu: 6 })); }, salto: (m, c, p) => { m.tubo([[0, .05, 0], [0, -.05, .02]], .12, p); m.em({ rx: 20 }, () => { m.bola(0, -.12, .13, .125, .085, .24, p); m.bola(0, -.17, .24, .13, .075, .13, c, 'b'); m.bola(0, -.12, -.04, .125, .09, .1, c, 'b'); }); m.torno([[0, -.28], [.028, -.28], [.034, -.2], [.07, -.1], [0, -.08]], c, { mat: 'b', nu: 10 }); m.em({ z: -.02 }, () => {}); },
    pantufa: (m, c) => { m.bola(0, -.14, .12, .2, .15, .29, c, 'p', { ex: .9 }); sola(m, tom(c, .6), .05, .12, .34, .56); m.dois(() => { m.tubo([[.07, -.03, .17], [.1, .13, .12], [.11, .2, .04]], t => .045 * (1 - t * .4), c, { nu: 7 }); m.bola(.065, -.07, .37, .02, .026, .015, '#2a1f28', 'b', { nu: 7, nv: 5 }); }); m.bola(0, -.11, .41, .028, .022, .02, '#ff8fae', 'b', { nu: 7, nv: 5 }); },
    patins: (m, c) => { m.bola(0, -.07, .09, .155, .125, .24, c, 'b', { ex: .82 }); cano(m, c, -.1, .24, .155, .175, 'b'); m.caixa(0, -.17, .1, .22, .035, .46, .015, '#c9d0de', 'm'); m.dois(() => { for (const z of [-.05, .25]) m.em({ x: .09, y: -.225, z, rz: 90 }, () => m.torno([[0, -.04], [.055, -.04], [.062, 0], [.055, .04], [0, .04]], '#ffcf3f', { mat: 'b', nu: 12 })); }); m.tubo([[-.08, .1, .15], [0, .11, .17], [.08, .1, .15]], .014, '#fff', { nu: 5 }); },
    'só meia': (m, c) => { m.bola(0, -.15, .1, .142, .115, .24, c, 'f', { ex: .85 }); m.tubo([[0, .2, 0], [0, .05, 0], [0, -.12, .02]], .148, c); m.anel(0, .18, 0, .148, .022, claro(c) ? '#e5484d' : '#ffffff', 'f', { gx: 90 }); }, 'descalço': (m, c, p) => { pezinho(m, p); for (let i = 0; i < 4; i++) m.bola(-.085 + i * .057, -.2, .315 - abs(i - 1.2) * .012, .034, .036, .045, p, 'f', { nu: 7, nv: 5 }); }
  };

  /* corpo inteiro numa pose. Devolve onde estão as mãos, para pôr o que ela segura */
  B.corpo = (m, l, nome) => {
    const P = l.mao && nome !== 'pulo' ? { ...POSES[nome], bracoD: SEGURA } : POSES[nome], M = medidas(l), Ro = de('roupa', l), r = R[Ro.n], c = rgb(cor('corRoupa', l)), c2 = rgb(cor('corRoupa2', l)), base = r.camisa ? c2 : c, pele = rgb(cor('pele', l)), folga = .032 + (r.folga || 0), barra = r.barra == null ? -.1 : r.barra, vest = r.saia, matR = 'r';
    m.tubo([[0, 1.32, 0], [0, 1.12, 0]], .17, pele, { nu: 14 }); m.sup((u, t) => M.Tor(u * 2 * PI, mix(1.24, .1, t), 0), 28, 14, pele);
    // roupa do tronco (com a tela da estampa) e a barra dobrada
    const y0 = r.semGola ? 1.2 : 1.21; m.sup((u, t) => { const y = mix(y0, vest ? .2 : barra, min(1, t / .94)); return M.Tor(u * 2 * PI - PI / 2, y - (t > .94 ? 0 : 0), t > .94 ? folga * (1 - (t - .94) / .06 * 1.4) : folga * (r.manga === 'nua' ? 1 : suave(0, .03, t))); }, 44, 26, '#ffffff', { mat: r.metal ? 'rm' : r.brilho ? 'rb' : matR, uv: (u, t, p) => [u, 1 - lim((1.2 - p[1]) / 1.3)] });
    if (!vest && !r.pelos) m.sup((u, t) => M.Tor(u * 2 * PI, barra + .035 + sin(t * 2 * PI) * .03, folga + cos(t * 2 * PI) * .018), 34, 7, r.punho || r.listrada ? tom(base, .84) : tom(base, .93), { voltaV: 1 });
    if (!r.semGola && !r.colarinho && !r.capuz) m.sup((u, t) => { const a = u * 2 * PI, b = t * 2 * PI, p = M.Tor(a, 1.165 + .03 * cos(b) - .035 * max(0, cos(a)), .055 + .03 * sin(b)); return p; }, 28, 7, r.golaC2 || r.listrada ? c2 : tom(base, .88), { voltaV: 1 });
    if (r.rola) m.torno([[.27, 1.08], [.3, 1.13], [.28, 1.2], [.29, 1.25], [.25, 1.28]], tom(base, .95), { ez: .92 });
    if (r.colarinho) { const cc = r.colarinho === 'c2' ? c2 : r.colarinho === 'camisa' ? c2 : tom(c, claro(c) ? .92 : 1.12); m.sup((u, t) => { const a = mix(.12, 2 * PI - .12, u), q = min(u, 1 - u); return M.Tor(a, mix(1.24, 1.1 - .1 * suave(.16, 0, q), t), .05 + t * .06); }, 34, 5, cc); }
    if (r.capuz === 1) { m.sup((u, t) => { const a = mix(.3, 2 * PI - .3, u), b = t * 2 * PI, k = .06 + .1 * suave(.6, PI, abs(a > PI ? 2 * PI - a : a)), p = M.Tor(a, 1.12 + .02 + k * .9 * cos(b), .05 + k * .55 + k * sin(b)); return p; }, 34, 10, tom(c, .97), { voltaV: 1 }); m.bola(0, .98, -.43, .34, .24, .15, tom(c, .93), 'f'); }
    if (r.anelGola) m.sup((u, t) => { const a = u * 2 * PI, b = t * 2 * PI; return [(.36 + .05 * cos(b)) * sin(a), 1.17 + .05 * sin(b), (.33 + .05 * cos(b)) * cos(a)]; }, 28, 8, '#c5cbd8', { mat: 'm', voltaV: 1 });
    if (r.pelos) { const tuf = (a, y, q, s) => { const p = M.Tor(a, y, .06); m.bola(...p, s, s, s, tom(c2, .9 + q * .15), 'p', { nu: 7, nv: 5 }); }; for (let i = 0; i < 34; i++) { const a = i / 34 * 2 * PI; tuf(a, 1.13 + .03 * sin(i * 2.1), acaso(i), .1); tuf(a, barra + .03, acaso(i + 5), .085); } for (let i = 0; i < 9; i++) { tuf(.1, 1.0 - i * .12, acaso(i + 60), .07); tuf(-.1, 1.02 - i * .12, acaso(i + 70), .07); } }
    if (r.mais) r.mais(m, M, c, c2);
    if (vest) saia(m, M, l, P, vest > 1 ? c : c, vest > 1 ? 1.35 : .95, vest > 1, vest > 1 ? 'b' : 'f');
    const maos = bracos(m, M, l, P, r, base, c2, matR); pernas(m, M, l, P, vest);
    return { M, P, maos, r };
  };
  // tela da roupa (a estampa e os detalhes pintados)
  B.telaRoupa = l => { const Ro = de('roupa', l), r = R[Ro.n], c = rgb(cor('corRoupa', l)), c2 = rgb(cor('corRoupa2', l)); return B.tecido(l, r.camisa ? c2 : c, c2, r.pinta ? (g, t) => r.pinta(g, t, c, c2, l) : null, Ro.semEstampa); };
  B.capuzBicho = l => R[de('roupa', l).n].capuz === 2;
  Object.assign(B, { POSES, medidas, ROUPAS: R, CALCAS, SAPATOS, aro, trecho });
})();
