/* BONECO 3D, parte 5: corpo, poses, roupas, calças e calçados. Quadril em y = 0. */
(function () {
  'use strict';
  const B = window.AV3, { T, PI, G, mix, lim, suave, sp, acaso, rgb, mistura, tom, claro, V, F, D, curva, de, v, cor } = B, { sin, cos, abs, min, max, pow, hypot, atan2 } = Math;

  // ---------- poses ---------- pontos do lado direito da tela (o outro lado é espelhado). bracoD = só o braço da direita
  const POSES = {
    pe: { braco: [[.44, 1.0, 0], [.73, .56, .0], [.8, .16, .13]], perna: [[.24, .06, 0], [.27, -.5, .05], [.27, -1.02, .0]], pe: 0 },
    aceno: { braco: [[.44, 1.0, 0], [.73, .56, .0], [.8, .16, .13]], bracoD: [[.44, 1.0, 0], [.93, .86, .06], [1.16, 1.4, .2]], perna: [[.25, .06, 0], [.27, -.5, .05], [.27, -1.02, .0]], pe: 0 },
    aceno2: { braco: [[.44, 1.0, 0], [.73, .56, .0], [.8, .16, .13]], bracoD: [[.44, 1.0, 0], [.95, .84, .06], [1.44, 1.2, .2]], perna: [[.25, .06, 0], [.27, -.5, .05], [.27, -1.02, .0]], pe: 0 },
    gesto: { braco: [[.44, 1.0, 0], [.74, .56, .06], [.98, .86, .4]], bracoD: [[.44, 1.0, 0], [.72, .55, .04], [.7, .3, .4]], perna: [[.25, .06, 0], [.27, -.5, .05], [.27, -1.02, .0]], pe: 0 },
    pousa: { braco: [[.44, 1.0, 0], [.82, .68, -.08], [1.02, .34, .1]], perna: [[.25, .02, 0], [.38, -.34, .36], [.33, -.78, .03]], pe: 8 },
    pulo: { braco: [[.44, 1.02, 0], [.9, .92, .04], [1.2, 1.24, .12]], perna: [[.25, .06, 0], [.36, -.36, .3], [.33, -.82, .04]], pe: 38 },
    sentado: { braco: [[.44, 1.0, 0], [.76, .57, .03], [.6, .25, .44]], perna: [[.25, .1, .06], [.36, .14, .74], [.38, -.46, .9]], pe: 4 }
  };
  const SEGURA = [[.44, 1.0, 0], [.82, .62, .16], [.86, .72, .62]];   // braço que segura alguma coisa
  // ---------- corpo ---------- [altura, meia largura, meia grossura]
  const PERFIL = [[1.24, .15, .145], [1.18, .27, .185], [1.1, .4, .235], [.98, .465, .285], [.78, .475, .325], [.52, .455, .335], [.26, .475, .355], [.06, .51, .375], [-.1, .485, .36], [-.2, .34, .26]];
  function medidas(l) {
    const p = v('peso', l), barriga = p > 0 ? .34 * p : .1 * p, larg = p > 0 ? .2 * p : .15 * p;
    // ponto do tronco: az em radianos (0 = frente), y = altura, sai = para fora
    const dim = (y, cz) => {
      let i = 0; while (i < PERFIL.length - 2 && PERFIL[i + 1][0] > y) i++; const a = PERFIL[i], b = PERFIL[i + 1], t = lim((a[0] - y) / (a[0] - b[0])), k = suave(1.1, .35, y), q = [PERFIL[max(0, i - 1)], a, b, PERFIL[min(PERFIL.length - 1, i + 2)]].map(z => z.slice(1)), cr = j => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * t + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * t * t + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * t ** 3);
      return [cr(0) * (1 + (larg + barriga * .35) * k), cr(1) * (1 + (larg + barriga * (cz > 0 ? 1.15 : .5)) * k)];
    }, Tor = (az, y, sai = 0) => { const c = cos(az), [w, d] = dim(y, c); return [(w + sai) * sp(sin(az), .86), y, (d + sai) * sp(c, .86)]; };
    // o tronco para a argila (já com a folga da roupa) e a volta (0 a 1) na tela da estampa
    const passos = 60, y0 = -.24, y1 = 1.26, TB = [1, -1].map(c => Array.from({ length: passos + 1 }, (_, i) => dim(mix(y0, y1, i / passos), c))), tab = (y, c) => { const q = lim((y - y0) / (y1 - y0)) * passos, i = min(passos - 1, Math.floor(q)), T1 = TB[c > 0 ? 0 : 1], a = T1[i], b = T1[i + 1], t = q - i; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }, EX = 2 / .86;
    const dTor = sai => (x, y, z) => { const [w, d] = tab(y, z), r = Math.sqrt(x * x + z * z); if (r < .02) return max(-.2, y - 1.25); let a = x / (w + sai), b = z / (d + sai); a *= a; b *= b; const n = .7 * Math.sqrt(a + b) + .3 * Math.sqrt(Math.sqrt(a * a + b * b)), q = r * (1 - 1 / n) * .85; return y > 1.24 ? max(q, y - 1.24) : y < -.2 ? max(q, -.2 - y) : q; };
    const voltaDe = (x, y, z) => { const [w, d] = tab(y, z), a = atan2(sp(x / w, EX / 2), sp(z / d, EX / 2)); return (a + PI / 2) / 2 / PI + (a < -PI / 2 ? 1 : 0); };
    return { Tor, dTor, voltaDe, larg, peso: p, ombro: (.5 + larg * .45) / .5, grosso: 1 + p * (p > 0 ? .3 : .2) };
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

  // mão de verdade: palma, quatro dedos juntos e o dedão. p = pulso, d = para onde o braço aponta, s = lado; segura = fechada em volta de alguma coisa
  function formasMao(p, d, s, segura) {
    const fr = V.norm(V.soma([0, .15, 1], d, -V.dot([0, .15, 1], d))), dn = V.cruz(d, fr), de1 = dn[0] * s < 0 ? dn : dn.map(x => -x), P = (a, b, c = 0) => V.soma(V.soma(V.soma(p, d, a), fr, b), de1, c), L = [];   // de1 = para o lado do corpo
    if (segura) { L.push({ d: D.bola(...P(.12, .01), .125, .12, .125), une: .05 }); for (let i = 0; i < 4; i++) L.push({ d: D.tubo([P(.05 + i * .045, .06, -.09), P(.05 + i * .045, .14, -.02), P(.05 + i * .045, .11, .07)], .042, { n: 4 }), une: .02 }); L.push({ d: D.tubo([P(.06, .02, .1), P(.0, .1, .08)], .045, { n: 2 }), une: .03 }); return L; }
    L.push({ d: D.tubo([P(-.03, 0), P(.08, .0, .005), P(.13, .0, .012)], t => mix(.095, .098, t), { n: 3 }), une: .06 });
    for (let i = 0; i < 4; i++) { const k = i - 1.5, l = [.2, .235, .24, .215][i]; L.push({ d: D.tubo([P(.07, k * .042), P(.15, k * .05, .012), P(l, k * .047, .05)], t => mix(.05, .04, t), { n: 4 }), une: .02 }); }
    L.push({ d: D.tubo([P(.03, .06, .01), P(.09, .125, .02), P(.15, .14, .045)], t => mix(.052, .042, t), { n: 3 }), une: .035 }); return L;
  }
  const caixaDe = (ps, f) => [0, 1].map(k => [0, 1, 2].map(j => (k ? max : min)(...ps.map(p => p[j])) + (k ? f : -f)));
  // tecido: dobrinhas de leve onde o pano junta (cotovelo, cintura)
  const dobras = (x, y, z, forca) => forca * (.008 * sin(y * 34 + z * 7 + x * 3) * suave(.42, .56, abs(x)) * suave(.95, .75, y) + .005 * sin(y * 27 - abs(x) * 9 + z * 5) * suave(.5, .2, y) * suave(.12, .4, abs(x)));
  // tronco vestido + mangas + braços + mãos. Tudo de argila: o ombro e a axila não têm emenda
  function bracos(m, M, l, P, r, base, c2, matR, tr) {
    const pele = rgb(cor('pele', l)), k = M.grosso, res = {}, longa = r.manga === 'longa', curta = r.manga === 'curta', cm = r.mangaC2 || r.camisa ? c2 : base, rep = !r.mangaC2 && !r.camisa && B.temRep(l) && !de('roupa', l).semEstampa, mm = rep ? matR : r.brilho ? (r.metal ? 'm' : 'b') : 'f', L = r.mangaLarga, g = r.folga || .015;
    const lados = [1, -1].map(s => { const ps = (s > 0 && P.bracoD || P.braco).map((p, i) => [s * (p[0] + (i < 2 ? 1 : .6) * .5 * (M.ombro - 1)), p[1], p[2]]), fim = ps[2]; return { s, ps, fim, d: V.norm(V.sub(fim, curva(ps, .85))), segura: s > 0 && P.bracoD === SEGURA }; });
    const solto = (x, y) => mix(.014, .13, suave(.66, .93, y)), rr = t => (mix(.15, .112, t) + .012 * sin(min(1, t * 1.5) * PI)) * k;
    // roupa
    const manga = lados.flatMap(({ s, ps }) => !longa && !curta ? [] : [{ une: (x, y) => solto(x, y), cor: cm, mat: mm, d: curta ? D.tubo(ps, t => (.178 + .04 * t) * k, { ate: .47, fim: 1, n: 6 }) : D.tubo(ps, t => (mix(.175, .15 + (L ? .16 * t : 0), t) + g) * k, { ate: L ? .95 : .985, fim: 1, n: 9 }) }]);
    const junto = !(r.mangaC2 || r.camisa), corpo = { d: M.dTor(tr.folga), cor: tr.cor, mat: tr.mat }, alcance = max(...lados.flatMap(a => a.ps.map(p => abs(p[0])))) + .35, topo = max(1.3, ...lados.flatMap(a => a.ps.map(p => p[1] + .3))), frente = max(.62 + max(0, M.peso) * .35, ...lados.map(a => a.fim[2] + .25)), uv = (p, n, i) => [i && !junto || abs(p[0]) > .58 * (1 + M.larg) ? .25 + (abs(p[0]) - .5 + p[2]) * .29 : M.voltaDe(...p), 1 - lim((1.2 - p[1]) / 1.3)];
    const corte = (x, y, z, d) => { if (abs(d) < .09) d += dobras(x, y, z, r.metal ? 0 : 1); const q = abs(x) < .62 * (1 + M.larg) || y > .8 ? tr.barra - y : -1, e = max(.03 - abs(d - q), 0) / .03; return max(d, q) + e * e * .0075; };
    const caixa = [[-alcance, min(tr.barra - .1, longa ? min(...lados.map(a => a.fim[1])) - .25 : 9), -.62 - max(0, M.peso) * .2], [alcance, topo, frente]];
    if (junto) m.argila([corpo, ...manga], { caixa, corta: corte, uv, passo: .044 });
    else { m.argila([corpo], { caixa: [[-.75 - M.larg, tr.barra - .1, caixa[0][2]], [.75 + M.larg, 1.32, .75]], corta: corte, uv, passo: .044 }); if (manga.length) for (const f of manga) m.argila([f], { caixa: caixaDe(lados[manga.indexOf(f)].ps, .34 + .1 * max(0, M.peso)), corta: (x, y, z, d) => d + dobras(x, y, z, 1), passo: .044 }); }
    // pele: braço (se aparece), mão, e o colo quando a roupa é sem manga
    const partes = lados.map(a => [...(longa ? [{ d: D.tubo(a.ps, t => .112 * k, { de: .8, n: 2 }) }] : [{ d: D.tubo(a.ps, rr, { n: 8 }), une: (x, y) => solto(x, y) }]), ...(r.luva ? [] : formasMao(a.fim, a.d, a.s, a.segura))]);
    if (!longa && !curta) m.argila([{ d: M.dTor(0) }, { d: D.tubo([[0, 1.34, 0], [0, 1.1, 0]], .165, { n: 1 }), une: .12 }, ...partes.flat()], { caixa: [[-alcance, .02, -.6], [alcance, topo, frente + .1]], cor: () => pele, passo: .042, corta: (x, y, z, d) => abs(x) < .6 ? max(d, .5 - y) : d });
    else partes.forEach((q, i) => m.argila(q, { caixa: caixaDe(longa ? [a1(lados[i], .78), lados[i].fim, V.soma(lados[i].fim, lados[i].d, .2)] : [...lados[i].ps, V.soma(lados[i].fim, lados[i].d, .2)], .21 + .1 * max(0, M.peso)), cor: () => pele, passo: longa ? .032 : .036, corta: curta ? (x, y, z, d) => abs(x) < .5 ? max(d, .05) : d : null }));
    if (r.luva) lados.forEach(a => m.argila(formasMao(a.fim, a.d, a.s, a.segura), { caixa: caixaDe([a.fim, V.soma(a.fim, a.d, .2)], .22), cor: () => c2, mat: 'b', passo: .032 }));
    // barras e punhos
    for (const { s, ps, fim, d } of lados) {
      if (s > 0) res.d = [V.soma(fim, d, .16), d]; else res.e = [V.soma(fim, d, .16), d];
      if (curta) { const f = curva(ps, .47), dd = V.norm(V.sub(f, curva(ps, .4))); m.em({ x: f[0], y: f[1], z: f[2] }, () => aro(m, dd, .2 * k, .02, r.mangaBorda ? c2 : tom(cm, .92))); }
      if (longa && (r.punho || r.pelos)) m.tubo([V.soma(fim, d, -.1), V.soma(fim, d, .03)], (.135 + g) * k, r.pelos || r.listrada ? c2 : tom(cm, .86), { nu: 16, nv: 3, sulco: { n: 14, a: .02 } }); else if (longa && !L) m.em({ x: fim[0], y: fim[1], z: fim[2] }, () => aro(m, d, (.142 + g) * k, .016, tom(cm, .9), mm === matR ? 'f' : mm));
    }
    return res;
  }
  const a1 = (a, t) => curva(a.ps, t);
  function aro(m, d, R0, r, c, mat) { const a = V.norm(V.cruz(d, abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), b = V.cruz(d, a), n = 18; m.sup((u, w) => { const x = u * 2 * PI, y = w * 2 * PI, q = R0 + r * cos(y); return V.soma(V.soma(a.map(z => z * q * cos(x)), b, q * sin(x)), d, r * sin(y)); }, n, 7, c, { mat, voltaV: 1 }); }

  // ---------- calças e saias ----------
  const CALCAS = { 'calça': { r: .205, ate: 1 }, moletom: { r: .235, ate: .97, punho: 1 }, jeans: { r: .208, ate: 1, dobra: 1, jeans: 1 }, 'calça rasgada': { r: .205, ate: 1, rasgo: 1, jeans: 1 }, 'boca de sino': { r: .2, ate: 1.02, sino: .13 }, bermuda: { r: .25, ate: .52, aberta: 1 }, shortinho: { r: .235, ate: .26, aberta: 1 } };
  function saia(m, M, l, P, c, comp, cheia, mat) {   // acompanha as pernas: em pé cai reta, sentado passa por cima dos joelhos
    const sent = P.perna === POSES.sentado.perna, w = 1 + M.larg + (R[de('roupa', l).n].folga || 0) * 1.7, n = cheia ? 11 : 8, am = cheia ? .1 : .055, A = (a, x, y, z, rx, rz, on) => { const q = 1 + on * cos(a * n); return [x + rx * w * q * sin(a), y, z + rz * w * q * cos(a)]; };
    const aneis = sent ? [a => A(a, 0, .3, 0, .53, .39, 0), a => [.6 * w * sin(a), .13 + .2 * cos(a) * suave(-1, 1, cos(a)), .16 + .42 * cos(a)], a => [.66 * w * sin(a) * (1 + am * .5 * cos(a * n)), .13 + .28 * cos(a), .58 + (cos(a) > 0 ? .12 : 0) * cos(a)], a => [(.7 + (cheia ? .1 : 0)) * w * sin(a) * (1 + am * cos(a * n)), (comp > .6 ? -.16 : .0) + .3 * cos(a), .95 + (cos(a) > 0 ? .1 : -.05) * abs(cos(a))], ...(comp > .6 ? [a => A(a, 0, -.42, .93, .62 + (cheia ? .12 : 0), .3, am)] : [])]
      : [a => A(a, 0, .3, 0, .53, .39, 0), a => A(a, 0, .05, 0, .6, .46, am * .3), a => A(a, 0, .3 - comp * .62, 0, .66 + (cheia ? .12 : 0), .52 + (cheia ? .1 : 0), am * .7), a => A(a, 0, .3 - comp, 0, .74 + (cheia ? .3 : 0), .6 + (cheia ? .26 : 0), am)];
    m.sup((u, t) => curva(aneis.map(f => f(u * 2 * PI)), t), n * 9, 16, (u, t) => tom(c, .93 + .07 * cos(u * 2 * PI * n) * t), { mat: mat || 'f' });
  }
  function pernas(m, M, l, P, vest) {
    const b = de('baixo', l).n, c = rgb(cor('corBaixo', l)), pele = rgb(cor('pele', l)), k = 1 + (M.grosso - 1) * .7, S = CALCAS[b], cR = rgb(cor('corRoupa', l)), res = {};
    if (b === 'cauda de sereia' && !vest) {
      const [h, j, f] = P.perna, ps = [[0, .1, 0], [0, j[1] * .5 + .06, j[2] * .55], [0, j[1], j[2] + .02], [0, f[1] - .05, f[2] + .05], [0, f[1] - .3, f[2] + .22]]; m.tubo(ps, t => min(.41 + t, mix(.53, .1, pow(t, 1.15))) * k, (t, u) => tom(c, .86 + .24 * abs(sin(t * 46 + (Math.round(u * 16) % 2) * 1.57))), { nu: 24, nv: 40, ach: .8, mat: 'b' });
      const q = ps[4]; m.dois(() => m.em({ x: q[0], y: q[1], z: q[2], rx: 25, rz: -52 }, () => m.sup((u, w) => { const a = u * 2 * PI, y = w * .72, r = .2 * sin(min(1, w * 1.02) * PI) ** .7 + .015; return [r * sin(a), y, .06 * (1 - w) * cos(a) * (r / .2) + sin(w * 3) * .06]; }, 14, 12, (u, w) => tom(c, .8 + w * .5), { mat: 'b' }))); return res;
    }
    // quadril e pernas da calça numa peça só
    const bot = !vest && ['bota', 'patins'].includes(de('calcado', l).n), ATE = S && !S.aberta && !S.sino && bot ? .8 : S ? S.ate : 0, unida = S && !vest && !S.rasgo, rCal = (S, t) => (mix(S.r, S.r * .78 + (S.aberta ? .06 : 0), t) + (S.sino ? S.sino * suave(.45, 1, t) : 0)) * k;
    if (unida) { const [h, j, f] = P.perna, dx = [h, j, f].map(p => p[0]), dentro = M.dTor(.0), bar = R[de('roupa', l).n].barra == null ? -.1 : R[de('roupa', l).n].barra, Q = { d: M.dTor(.008), cor: c }, lado = s => ({ une: (x, y, z) => mix(.008, .085, suave(-.3, -.13, y) * suave(.5, .25, z)), cor: c, d: D.tubo(P.perna.map(p => [s * p[0], p[1], p[2]]), t => rCal(S, t * ATE / 1) , { ate: ATE, fim: 1, n: 9 }) }), pe = curva(P.perna, ATE); m.argila([Q, { d: D.bola(0, -.12, 0, .4 * k, .15, .3 * k), une: .1, cor: c }, lado(1), lado(-1)], { passo: .044, caixa: [[-.85 * k, min(pe[1], j[1]) - .3, -.6], [.85 * k, .4, max(.6, pe[2], j[2]) + (S.sino ? .5 : .3)]], corta: (x, y, z, d) => { let q = max(d, y - .34); if (y > bar + .02 && (j[2] < .5 || z < .25)) q = max(q, dentro(x, y, z)); return abs(q) > .09 ? q : q + .006 * sin(y * 40 + x * 9 + z * 14) * suave(-.55, -.85, y) * (S.aberta ? 0 : 1) + .004 * sin(y * 30 - z * 12) * suave(.12, -.05, y) * suave(-.35, -.15, y); } }); }
    else {
    m.sup((u, t) => M.Tor(u * 2 * PI, mix(.34, -.2, t), t > .97 ? -.02 : .006), 26, 9, vest ? cR : S || b.startsWith('saia') ? c : pele); m.bola(0, -.12, 0, .4 * k, .14, .3 * k, vest ? cR : S || b.startsWith('saia') ? c : pele); }
    if (S && !vest && (R[de('roupa', l).n].barra || 0) > .2) { m.sup((u, t) => M.Tor(u * 2 * PI, mix(.31, .2, t), .034 * sin(t * PI) ** .4), 30, 5, tom(c, S.punho ? .9 : .7)); if (S.jeans) m.caixa(0, .255, M.Tor(0, .25, .03)[2], .1, .075, .03, .015, '#e3b04b', 'm'); }
    m.dois(s => {
      const ps = P.perna, f = ps[2], dir = V.norm(V.sub(f, curva(ps, .85)));
      if (!S || vest || S.ate < .9 || S.rasgo) m.tubo(ps, t => bot || de('calcado', l).n === 'só meia' ? min(.13, mix(.185, .135, t) * k + max(0, .72 - t)) : (mix(.182, .118, t) + .014 * sin(lim((t - .45) / .5) * PI)) * k, pele, { nu: 16, nv: 16 });
      if (S && !vest) {
        const rr = t => rCal(S, t);
        if (S.rasgo) { const z = [[0, .34], [.4, .47], [.53, .6], [.66, bot ? .8 : 1]]; for (const [a, e] of z) m.tubo(trecho(ps, a, e, 4), t => rr(mix(a, e, t)), c, { nu: 14, nv: 8, pontas: a === 0 ? undefined : false }); for (const [a] of [[.38], [.5], [.63]]) m.tubo(trecho(ps, a, a + .02, 2), t => rr(a) * .985, tom(c, 1.4), { nu: 12, nv: 2, pontas: false }); }
        const e = curva(ps, min(1, S.ate)), d2 = V.norm(V.sub(e, curva(ps, min(1, S.ate) - .06)));
        if (!bot || S.aberta || S.sino) if (S.aberta || S.dobra || S.sino) m.em({ x: e[0], y: e[1], z: e[2] }, () => aro(m, d2, rr(1) - .005, S.dobra ? .04 : .022, S.dobra ? tom(c, 1.35) : tom(c, .88))); if (S.punho && !bot) m.tubo([V.soma(e, d2, -.05), V.soma(e, d2, .04)], .165 * k, tom(c, .84), { nu: 14, nv: 3 });
      }
      m.em({ x: f[0], y: f[1], z: f[2], rx: P.pe }, () => (SAPATOS[de('calcado', l).n])(m, rgb(cor('corCalcado', l)), pele, s));
    });
    if (b === 'saia' && !vest) saia(m, M, l, P, c, .78); if (b === 'saia longa' && !vest) saia(m, M, l, P, c, 1.25);
    return res;
  }
  // ---------- calçados ---------- tornozelo em (0, 0, 0); chão em y = -0,28
  const PE_SOLA = F.suave([[-.09, -.16], [.01, -.19], [.105, -.155], [.13, -.02], [.142, .14], [.155, .27], [.1, .375], [.0, .405], [-.095, .36], [-.142, .24], [-.125, .08], [-.115, -.04]], 4);
  // sola no contorno do pé; peDe = o pé ou sapato em argila (ponta, peito, calcanhar e tornozelo fundidos)
  const sola = (m, c, h = .07, k = 1, mat) => m.em({ y: -.28 + h / 2, rx: 90 }, () => m.placa(PE_SOLA.map(([x, y]) => [x * k * 1.06, (y - .1) * k + .1]), h, c, mat, { borda: min(.03, h * .4) }));
  const peDe = (m, c, o = {}) => { const e = o.e || 1, ch = o.chao == null ? -.262 : o.chao, cano = o.cano == null ? .06 : o.cano; m.argila([{ d: D.bola(.005, -.165, .235, .142 * e, .1 * e, .16 * e) }, { d: D.bola(0, -.14, .09, .128 * e, .125 * e, .2 * e) }, { d: D.bola(0, -.15, -.045, .118 * e, .135 * e, .125 * e) }, { d: D.tubo([[0, cano, -.01], [0, -.1, 0]], o.r || .122 * e, { ini: o.reto, n: 3 }), une: .1 }, ...(o.mais || [])], { passo: o.passo || .034, une: .07, mat: o.mat, cor: () => c, caixa: [[-.27, -.32, -.27], [.27, max(.12, cano + .08), .52]], corta: (x, y, z, d) => { let q = max(d, ch - y); if (o.boca != null) q = max(q, y - o.boca - z * (o.inclina || 0)); if (o.corta) q = o.corta(x, y, z, q); return q; } }); };
  const dedos = (e = 1) => [0, 1, 2, 3, 4].map(i => ({ d: D.bola([-.088, -.03, .02, .062, .1][i], -.215, [.36, .365, .35, .325, .29][i], [.046, .034, .032, .03, .028][i], .042, .05), une: .018 }));
  const cadarco = (m, c, y = 0) => { for (const [z, h] of [[.115, .0], [.165, -.03], [.215, -.063]]) m.tubo([[-.07, h - .022 + y, z], [0, h + .006 + y, z + .012], [.07, h - .022 + y, z]], .013, c, { nu: 6, nv: 6 }); };
  const SAPATOS = {
    'tênis': (m, c) => { peDe(m, c, { e: 1.08, boca: -.012, r: .142, cano: .05 }); sola(m, '#f7f7fb', .085, 1.02); peDe(m, rgb('#f7f7fb'), { e: 1.1, cano: -.05, corta: (x, y, z, d) => max(d, .275 - z + (y + .2) * .6) }); m.anel(0, -.005, -.01, .13, .034, tom(c, .8), 'f', { gx: 90 }); m.tubo([[0, .055, .1], [0, -.0, .15], [0, -.07, .235]], .05, tom(c, .88), { ach: .4, fora: () => [0, 1, 1], nu: 10 }); cadarco(m, '#ffffff', .016); m.dois(() => m.tubo([[.138, -.1, -.03], [.153, -.15, .06], [.146, -.075, .15]], .016, claro(c) ? '#33313d' : '#ffffff', { nu: 6, nv: 8 })); },
    bota: (m, c) => { peDe(m, c, { e: 1.1, cano: .3, r: .168, boca: .27, mat: 'b' }); sola(m, tom(c, .4), .075, 1.03); m.anel(0, .265, -.01, .165, .026, tom(c, .7), 'f', { gx: 90 }); m.anel(0, -.02, -.0, .158, .014, tom(c, .7), 'b', { gx: 84 }); }, sapato: (m, c, p) => { m.tubo([[0, .1, 0], [0, -.1, .01]], .112, '#f2f2f6'); peDe(m, c, { e: 1.05, boca: -.055, inclina: -.12, cano: .0, mat: 'b' }); sola(m, tom(c, .45), .05, .98); m.anel(0, -.055, .0, .118, .02, tom(c, .8), 'b', { gx: 96 }); cadarco(m, tom(c, claro(c) ? .5 : 1.6), -.02); },
    chinelo: (m, c, p) => { m.em({ y: .035 }, () => peDe(m, p, { mais: dedos(), passo: .026 })); sola(m, c, .055, 1.06); m.dois(() => m.tubo([[-.03, -.13, .33], [.05, -.03, .23], [.13, -.14, .08], [.135, -.23, .02]], .02, tom(c, .7), { nu: 7 })); }, salto: (m, c, p) => { m.em({ rx: 20 }, () => { peDe(m, p, { e: .92, chao: -.24 }); peDe(m, c, { e: .97, mat: 'b', chao: -.255, corta: (x, y, z, d) => max(d, min(.2 - z + (y + .2) * .5, z + .06 + (y + .1) * .3), y + .06) }); }); m.torno([[0, -.28], [.028, -.28], [.034, -.2], [.07, -.1], [0, -.08]], c, { mat: 'b', nu: 12 }); },
    pantufa: (m, c) => { peDe(m, c, { e: 1.25, mat: 'p', boca: .03 }); sola(m, tom(c, .6), .05, 1.12); m.dois(() => { m.tubo([[.07, -.05, .17], [.1, .12, .12], [.11, .2, .04]], t => .05 * (1 - t * .4), c, { nu: 9, ach: .6 }); m.bola(.065, -.1, .42, .02, .026, .015, '#2a1f28', 'b', { nu: 7, nv: 5 }); }); m.bola(0, -.14, .445, .028, .022, .02, '#ff8fae', 'b', { nu: 7, nv: 5 }); m.anel(0, .02, -.0, .15, .04, tom(c, 1.4), 'p', { gx: 90 }); },
    patins: (m, c) => { m.em({ y: .06 }, () => peDe(m, c, { e: 1.06, cano: .24, r: .16, boca: .18, mat: 'b', chao: -.25 })); m.caixa(0, -.17, .1, .22, .035, .46, .015, '#c9d0de', 'm'); m.dois(() => { for (const z of [-.05, .25]) m.em({ x: .09, y: -.225, z, rz: 90 }, () => m.torno([[0, -.04], [.055, -.04], [.062, 0], [.055, .04], [0, .04]], '#ffcf3f', { mat: 'b', nu: 12 })); }); m.anel(0, .25, -.01, .155, .024, tom(c, .7), 'f', { gx: 90 }); cadarco(m, '#ffffff', .085); },
    'só meia': (m, c) => { peDe(m, c, { e: 1.03, cano: .24, r: .143, boca: .2 }); m.anel(0, .19, -.01, .143, .022, claro(c) ? '#e5484d' : '#ffffff', 'f', { gx: 90 }); }, 'descalço': (m, c, p) => peDe(m, p, { mais: dedos(), passo: .026 })
  };

  /* corpo inteiro numa pose. Devolve onde estão as mãos, para pôr o que ela segura */
  B.corpo = (m, l, nome) => {
    const deSaia = /^(saia|vestido)/.test(de('baixo', l).n + '') || /^vestido/.test(de('roupa', l).n), P0 = deSaia && (nome === 'pulo' || nome === 'pousa') ? { ...POSES[nome], perna: POSES[nome].perna.map(([x, y, z]) => [min(x, .28), y, z * .3]) } : POSES[nome], P = l.mao && nome !== 'pulo' ? { ...P0, bracoD: SEGURA } : P0, M = medidas(l), Ro = de('roupa', l), r = R[Ro.n], c = rgb(cor('corRoupa', l)), c2 = rgb(cor('corRoupa2', l)), base = r.camisa ? c2 : c, pele = rgb(cor('pele', l)), folga = .032 + (r.folga || 0), barra = r.barra == null ? -.1 : r.barra, vest = r.saia, matR = 'r';
    if (r.manga !== 'nua') m.argila([{ d: D.tubo([[0, 1.36, 0], [0, 1.1, 0]], .165, { n: 1 }) }, { d: M.dTor(-.01) }], { caixa: [[-.6, .78, -.45], [.6, 1.42, .5]], une: .12, cor: () => pele, passo: .05, corta: (x, y, z, d) => max(d, .85 - y) }); if (barra > .2) m.sup((u, t) => M.Tor(u * 2 * PI, mix(.7, .1, t), 0), 30, 8, pele);
    // roupa do tronco (com a tela da estampa) e a barra dobrada
    if (!vest && !r.pelos) m.sup((u, t) => M.Tor(u * 2 * PI, barra + .035 + sin(t * 2 * PI) * .03, folga + cos(t * 2 * PI) * .018), 34, 7, r.punho || r.listrada ? tom(base, .84) : tom(base, .93), { voltaV: 1 });
    if (!r.semGola && !r.colarinho && !r.capuz) m.sup((u, t) => { const a = u * 2 * PI, b = t * 2 * PI, p = M.Tor(a, 1.165 + .03 * cos(b) - .035 * max(0, cos(a)), .055 + .03 * sin(b)); return p; }, 28, 7, r.golaC2 || r.listrada ? c2 : tom(base, .88), { voltaV: 1 });
    if (r.rola) m.torno([[.27, 1.08], [.3, 1.13], [.28, 1.2], [.29, 1.25], [.25, 1.28]], tom(base, .95), { ez: .92 });
    if (r.colarinho) { const cc = r.colarinho === 'c2' ? c2 : r.colarinho === 'camisa' ? c2 : tom(c, claro(c) ? .92 : 1.12); m.sup((u, t) => { const a = mix(.12, 2 * PI - .12, u), q = min(u, 1 - u); return M.Tor(a, mix(1.24, 1.1 - .1 * suave(.16, 0, q), t), .05 + t * .06); }, 34, 5, cc); }
    if (r.capuz === 1) { m.sup((u, t) => { const a = mix(.3, 2 * PI - .3, u), b = t * 2 * PI, k = .06 + .1 * suave(.6, PI, abs(a > PI ? 2 * PI - a : a)), p = M.Tor(a, 1.12 + .02 + k * .9 * cos(b), .05 + k * .55 + k * sin(b)); return p; }, 34, 10, tom(c, .97), { voltaV: 1 }); m.bola(0, .98, -.43, .34, .24, .15, tom(c, .93), 'f'); }
    if (r.anelGola) m.sup((u, t) => { const a = u * 2 * PI, b = t * 2 * PI; return [(.36 + .05 * cos(b)) * sin(a), 1.17 + .05 * sin(b), (.33 + .05 * cos(b)) * cos(a)]; }, 28, 8, '#c5cbd8', { mat: 'm', voltaV: 1 });
    if (r.pelos) { const tuf = (a, y, q, s) => { const p = M.Tor(a, y, .06); m.bola(...p, s, s, s, tom(c2, .9 + q * .15), 'p', { nu: 7, nv: 5 }); }; for (let i = 0; i < 34; i++) { const a = i / 34 * 2 * PI; tuf(a, 1.13 + .03 * sin(i * 2.1), acaso(i), .1); tuf(a, barra + .03, acaso(i + 5), .085); } for (let i = 0; i < 9; i++) { tuf(.1, 1.0 - i * .12, acaso(i + 60), .07); tuf(-.1, 1.02 - i * .12, acaso(i + 70), .07); } }
    if (r.mais) r.mais(m, M, c, c2);
    if (vest) saia(m, M, l, P, vest > 1 ? c : c, vest > 1 ? 1.35 : .95, vest > 1, vest > 1 ? 'b' : 'f');
    const maos = bracos(m, M, l, P, r, base, c2, matR, { folga: folga - .012, barra: vest ? .2 : barra, cor: base, mat: r.metal ? 'rm' : r.brilho ? 'rb' : matR }); pernas(m, M, l, P, vest);
    return { M, P, maos, r };
  };
  // tela da roupa (a estampa e os detalhes pintados)
  B.telaRoupa = l => { const Ro = de('roupa', l), r = R[Ro.n], c = rgb(cor('corRoupa', l)), c2 = rgb(cor('corRoupa2', l)); return B.tecido(l, r.camisa ? c2 : c, c2, r.pinta ? (g, t) => r.pinta(g, t, c, c2, l) : null, Ro.semEstampa); };
  B.capuzBicho = l => R[de('roupa', l).n].capuz === 2;
  Object.assign(B, { POSES, medidas, ROUPAS: R, CALCAS, SAPATOS, aro, trecho });
})();
