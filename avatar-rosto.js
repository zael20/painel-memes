/* BONECO 3D, parte 3: pinturas. O rosto (olhos, sobrancelha, boca, marcas, pinturas) e as estampas da roupa são
   pintados em canvas e colados no boneco. Medidas do rosto: x de -1 a 1, y para BAIXO (olhos perto de 0, boca perto de 0,4). */
(function () {
  'use strict';
  const B = window.AV3, { PI, G, mix, lim, css, tom, mistura, rgb, de, v, cor, acaso } = B, LADO = 1024, K = LADO / 2.3;
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const alfa = (c, a) => css(rgb(c)).replace('rgb(', 'rgba(').replace(')', `,${a})`), cs = c => css(rgb(c));

  // ---------- pincéis ----------
  const cam = (g, d, c) => { g.fillStyle = c; g.fill(typeof d === 'string' ? new Path2D(d) : d); };
  const risco = (g, d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(typeof d === 'string' ? new Path2D(d) : d); };
  const bola = (g, x, y, r, c, ry = r, gi = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, gi, 0, PI * 2); g.fill(); };
  const mancha = (g, x, y, r, c, a, ry = r) => { g.save(); g.translate(x, y); g.scale(1, ry / r); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, alfa(c, a)); q.addColorStop(.45, alfa(c, a * .62)); q.addColorStop(1, alfa(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
  const em = (g, x, y, sx, sy, gi, fn) => { g.save(); g.translate(x, y); if (gi) g.rotate(gi * G); g.scale(sx, sy); fn(); g.restore(); };
  const corac = s => `M0 ${.9 * s}C${-.35 * s} ${.55 * s} ${-s} ${.1 * s} ${-s} ${-.35 * s}C${-s} ${-.95 * s} ${-.2 * s} ${-.95 * s} 0 ${-.4 * s}C${.2 * s} ${-.95 * s} ${s} ${-.95 * s} ${s} ${-.35 * s}C${s} ${.1 * s} ${.35 * s} ${.55 * s} 0 ${.9 * s}Z`;
  const estr = (s, n = 5, k = .48) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n, r = i % 2 ? s * k : s; return `${(Math.sin(a) * r).toFixed(4)} ${(-Math.cos(a) * r).toFixed(4)}`; }).join('L') + 'Z';
  const raio = s => 'M' + [[.1, -1], [-.55, .12], [-.08, .12], [-.25, 1], [.55, -.2], [.1, -.2], [.42, -1]].map(([x, y]) => `${x * s} ${y * s}`).join('L') + 'Z';
  const LINHA = '#2a1716';

  // ---------- olhos ----------
  // w, h = metade da largura e da altura; fora = canto de fora mais alto; r = íris; palp = quanto a pálpebra cobre; x, y = para onde olha
  const TIPOS = {
    ponto: { ponto: 1, r: .105 }, redondo: { w: .172, h: .172, r: .138 }, amendoado: { w: .195, h: .142, fora: .03, r: .13 }, puxado: { w: .205, h: .1, fora: .06, r: .11 }, 'caído': { w: .185, h: .142, fora: -.055, r: .13 },
    'grandão': { w: .205, h: .215, r: .172 }, anime: { w: .19, h: .245, fora: .02, r: .165, ry: .205, brilho: 1, linha: .05 }, sonolento: { w: .185, h: .16, r: .13, palp: .5 }, felino: { w: .205, h: .14, fora: .085, r: .125, fenda: 1 }, fininho: { w: .2, h: .066, fora: .02, r: .1 },
    cansado: { w: .18, h: .15, r: .125, palp: .36, bolsa: 1 }, bravo: { w: .185, h: .155, r: .13, corte: .1 }, 'robô': { robo: 1 }, 'botão': { botao: 1 }, feliz: { arco: 1 }, arregalado: { w: .185, h: .2, r: .072 }, desconfiado: { w: .19, h: .13, r: .115, palp: .42, baixo: .3 },
    'de lado': { w: .185, h: .165, r: .125, x: .055 }, piscando: { w: .172, h: .172, r: .138, pisca: -1 }, 'piscadinha maluca': { maluca: 1 }, 'corações': { forma: 'c' }, revirando: { w: .18, h: .18, r: .12, y: -.12 }, tonto: { tonto: 1 }, chorando: { w: .18, h: .175, r: .138, choro: 1, brilho: 1 },
    fechado: { fechado: 1 }, estrelas: { forma: 'e' }, brilhando: { w: .195, h: .2, r: .168, brilho: 2 }
  };
  const CILIO = { nenhum: null, curtos: { n: 3, c: .045 }, longos: { n: 4, c: .08 }, 'delineado gatinho': { n: 0, gato: 1 }, boneca: { n: 5, c: .085, baixo: 1 } };
  const contorno = (w, h, fora, baixo = 1) => ({ cima: `M${-w} ${h * .22}C${-w * .82} ${-h * 1.28} ${w * .52} ${-h * 1.42} ${w} ${-fora}`, tudo: `M${-w} ${h * .22}C${-w * .82} ${-h * 1.28} ${w * .52} ${-h * 1.42} ${w} ${-fora}C${w * .86} ${h * 1.12 * baixo} ${-w * .62} ${h * 1.24 * baixo} ${-w} ${h * .22}Z` });
  function pelosOlho(g, C, w, h, fora, c) {   // cílios no canto de fora
    if (!C) return;
    for (let i = 0; i < C.n; i++) { const t = C.n > 1 ? i / (C.n - 1) : 1, x = mix(w * .3, w * 1.0, t), y = mix(-h * .98, -fora - h * .06, t * t); risco(g, `M${x} ${y}q${C.c * .3} ${-C.c * .5} ${mix(.012, C.c, t)} ${-C.c * mix(1, .45, t)}`, c, .02); }
    if (C.gato) cam(g, `M${w * .25} ${-h * 1.02}Q${w * .8} ${-h * .8} ${w + .1} ${-fora - .1}Q${w * 1.02} ${-fora + .02} ${w * .84} ${-fora + .035}Z`, c);
    if (C.baixo) for (const x of [.35, .65, .9]) risco(g, `M${w * x} ${h * (.92 - x * .45)}l.014 .035`, c, .014);
  }
  function olho(g, l, d, o) {   // d = 1 direita da tela, -1 esquerda; já no lugar e no tamanho certo
    const N = de('olhos', l).n, T = TIPOS[N], iris = rgb(cor('corOlhos', l)), pele = rgb(cor('pele', l)), C = CILIO[de('cilios', l).n], som = de('sombra', l).cor, w = T.w || .17, h = T.h || .15, fora = T.fora || 0, esc = cs(mistura(LINHA, pele, .08));
    g.save(); g.scale(d, 1);
    if (som) { mancha(g, .02, -h * .75, w * 1.5, som, .85, h * 1.35); }
    const fechado = o.fechado && !T.arco && !T.fechado && !T.maluca && !T.robo && !T.botao || T.pisca === d;
    const arcoBaixo = () => { risco(g, `M${-w} ${-.02}Q0 ${h * .95} ${w} ${-.03}`, esc, .036); if (C && (C.n || C.gato)) for (const x of [.35, .7, 1]) risco(g, `M${w * x} ${h * .45 * (1 - x * x) - .015}l${.03 * x + .008} ${.045 - x * .02}`, esc, .018); };
    if (fechado) { arcoBaixo(); g.restore(); return; }
    if (T.arco) { risco(g, `M-.16 .06Q0 -.2 .16 .06`, esc, .04); pelosOlho(g, C, .15, .1, -.03, esc); }
    else if (T.fechado) arcoBaixo();
    else if (T.maluca) risco(g, d > 0 ? 'M.12 -.13L-.1 0L.12 .13' : 'M.12 -.13L-.1 0L.12 .13', esc, .042);
    else if (T.tonto) { bola(g, 0, 0, .18, '#fff'); risco(g, 'M0 0a.03 .03 0 0 1 .05 .03a.07 .07 0 0 1-.12-.02a.1 .1 0 0 1 .18-.05a.14 .14 0 0 1-.1 .19', esc, .024); risco(g, 'M-.18 0a.18 .18 0 1 1 .36 0a.18 .18 0 1 1-.36 0', esc, .022); }
    else if (T.robo) { g.fillStyle = '#171a24'; g.beginPath(); g.roundRect(-.18, -.14, .36, .28, .07); g.fill(); g.fillStyle = cs(iris); g.shadowColor = cs(iris); g.shadowBlur = 26; g.beginPath(); g.roundRect(-.11, -.075, .22, .15, .04); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-.09, -.06, .18, .035); }
    else if (T.botao) { bola(g, 0, 0, .15, cs(tom(iris, .4))); bola(g, 0, 0, .118, cs(iris)); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bola(g, x * .035, y * .035, .018, '#1b1216'); risco(g, 'M-.035-.035L.035 .035M.035-.035L-.035 .035', '#fff', .012); }
    else if (T.forma) { const p = T.forma === 'c' ? corac(.17) : estr(.2); cam(g, p, cs(iris)); g.save(); g.clip(new Path2D(p)); mancha(g, 0, .12, .2, tom(iris, .5), .5); g.restore(); bola(g, -.06 * d, -.07, .035, 'rgba(255,255,255,.9)'); }
    else if (T.ponto) {
      bola(g, 0, 0, T.r, cs(tom(iris, .22)), T.r * 1.22); mancha(g, 0, T.r * .55, T.r * .85, tom(iris, 1.05), .75, T.r * .6); g.scale(d, 1); bola(g, -T.r * .32, -T.r * .5, T.r * .34, '#fff', T.r * .4); bola(g, T.r * .4, T.r * .48, T.r * .15, 'rgba(255,255,255,.8)'); g.scale(d, 1);
      pelosOlho(g, C, .1, .115, .02, esc);
    } else {
      const P = contorno(w, h, fora, T.baixo ? 1 - T.baixo : 1), F = new Path2D(P.tudo), ry = T.ry || T.r * 1.08, ix = (T.x || 0) * d, iy = h * .06 + (T.y || 0);
      mancha(g, 0, -.02, w * 1.5, tom(pele, .55), .3, h * 1.7);
      cam(g, F, '#fbfaff'); g.save(); g.clip(F);
      g.save(); g.translate(ix, iy);
      const q = g.createRadialGradient(0, ry * .3, T.r * .1, 0, 0, ry); q.addColorStop(0, cs(tom(iris, 1.32))); q.addColorStop(.5, cs(iris)); q.addColorStop(.84, cs(tom(iris, .5))); q.addColorStop(1, cs(tom(iris, .22))); bola(g, 0, 0, T.r, q, ry);
      if (T.fenda) bola(g, 0, 0, T.r * .2, '#0d090b', ry * .86); else bola(g, 0, -ry * .04, T.r * .5, '#0d090b', ry * .52);
      mancha(g, 0, ry * .62, T.r * .62, tom(iris, 1.5), .6, ry * .34);
      g.scale(d, 1); bola(g, -T.r * .36, -ry * .42, T.r * .3, '#fff', ry * .32); bola(g, T.r * .4, ry * .38, T.r * .14, 'rgba(255,255,255,.85)');
      if (T.brilho) { bola(g, T.r * .34, -ry * .46, T.r * .13, 'rgba(255,255,255,.9)'); bola(g, -T.r * .4, ry * .42, T.r * .1, 'rgba(255,255,255,.75)'); } if (T.brilho > 1) cam(g, `M0 ${-ry * .2}l.02 .05 .05 .02-.05 .02-.02 .05-.02-.05-.05-.02 .05-.02Z`, '#fff');
      g.restore();
      const s = g.createLinearGradient(0, -h * 1.05, 0, h * .35); s.addColorStop(0, 'rgba(40,18,30,.5)'); s.addColorStop(1, 'rgba(40,18,30,0)'); g.fillStyle = s; g.fillRect(-w, -h * 1.2, w * 2, h * 2);
      if (T.choro) { g.fillStyle = 'rgba(150,215,255,.75)'; g.fillRect(-w, h * .5, w * 2, h); }
      if (T.palp) { const y = mix(-h, h, T.palp); cam(g, `M${-w * 1.2} ${-h * 2}H${w * 1.2}V${y}Q0 ${y + .025} ${-w * 1.2} ${y + .01}Z`, cs(tom(pele, .86))); risco(g, `M${-w * 1.1} ${y + .01}Q0 ${y + .03} ${w * 1.1} ${y}`, esc, .034); }
      if (T.corte) { cam(g, `M${-w * 1.2} ${-h * 2}H${w * 1.2}V${-h * 1.1}L${-w * 1.2} ${h * .1}Z`, cs(tom(pele, .86))); risco(g, `M${-w * 1.2} ${h * .1}L${w * 1.2} ${-h * 1.1}`, esc, .036); }
      g.restore();
      risco(g, P.tudo, alfa(mistura(LINHA, pele, .35), .55), .012);
      if (!T.palp) risco(g, P.cima, esc, T.linha || (C ? .042 : .034)); 
      risco(g, `M${-w * .72} ${-h * 1.18 - .03}Q${w * .15} ${-h * 1.42 - .045} ${w * .98} ${-h * .62 - fora - .04}`, alfa(tom(pele, .42), .42), .013);
      pelosOlho(g, C, w, h, fora, esc);
      if (T.bolsa) risco(g, `M${-w * .6} ${h * 1.2}Q0 ${h * 1.55} ${w * .7} ${h * 1.1}`, alfa(tom(pele, .45), .5), .016);
      if (T.choro) { cam(g, 'M.05 .15C.02 .28 .0 .4 .05 .46C.12 .5 .16 .42 .13 .34Q.1 .24 .11 .15Z', 'rgba(140,210,255,.9)'); bola(g, .065, .4, .014, '#fff', .024); }
    }
    g.restore();
  }

  // ---------- sobrancelhas ---------- [pontos do lado de dentro para fora, y para cima = negativo], grossura
  const SOBR = {
    normal: [[-.17, .02], [0, -.05], [.2, .02], .05], reta: [[-.18, 0], [0, -.015], [.2, 0], .05], arqueada: [[-.17, .05], [.05, -.085], [.21, .03], .044], brava: [[-.18, .085], [.03, -.01], [.2, -.055], .056], triste: [[-.18, -.07], [0, -.03], [.2, .06], .046], grossa: [[-.19, .015], [0, -.045], [.22, .02], .088],
    'uma levantada': [[-.17, .02], [0, -.05], [.2, .02], .05, 1], franzida: [[-.2, .09], [0, -.015], [.2, .0], .055, 0, 1]
  };
  function sobrancelha(g, l, d) {
    const n = de('sobrancelha', l).n, nat = / natural$/.test(n) || n === 'natural', S = SOBR[n.replace(/ ?natural$/, '') || 'normal'] || SOBR.normal, c = rgb(cor('corSobr', l)); if (n === 'sem sobrancelha') return;
    g.save(); g.scale(d, 1); if (S[4] && d > 0) { g.translate(0, -.09); g.rotate(-.06); }
    const [a, b, e, t] = S, cc = cs(tom(c, .82));
    if (n === 'bolinha') { bola(g, 0, 0, .055, cc); g.restore(); return; }
    const bx = b[0] * 2 - (a[0] + e[0]) / 2, by = b[1] * 2 - (a[1] + e[1]) / 2, P = u => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * bx + u * u * e[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * by + u * u * e[1]], gr = u => t * (u < .25 ? .62 + u * 1.5 : 1 - ((u - .25) / .75) ** 1.7 * .78);
    const cima = [], baixo = []; for (let i = 0; i <= 14; i++) { const u = i / 14, p = P(u); cima.push(`${p[0]} ${p[1] - gr(u) * .55}`); baixo.unshift(`${p[0]} ${p[1] + gr(u) * .55}`); }
    const F = new Path2D('M' + cima.join('L') + 'L' + baixo.join('L') + 'Z');
    if (!nat) { cam(g, F, cc); risco(g, F, cc, .014); }
    else { g.save(); g.globalAlpha = .6; cam(g, F, cc); g.restore(); for (let i = 0; i < 26; i++) { const u = i / 26, p = P(u), k = gr(u), s = acaso(i) - .5; risco(g, `M${p[0] - .02} ${p[1] + k * .55 + s * .008}Q${p[0] + .01} ${p[1]} ${p[0] + .045} ${p[1] - k * (.62 - u * .5)}`, cc, .012); } }
    if (n === 'monocelha') risco(g, 'M-.42 .02Q-.3 .0 -.16 .015', cc, t * .8);
    if (S[5]) risco(g, 'M-.3 .1Q-.27 .02-.29-.05', alfa(tom(rgb(cor('pele', l)), .4), .5), .016);
    if (n === 'com risquinho') risco(g, 'M.085-.09L.115 .06', cs(cor('pele', l)), .022);
    g.restore();
  }

  // ---------- bocas ----------
  function boca(g, l, o) {
    const B1 = de('boca', l), n = B1.n, pele = rgb(cor('pele', l)), lab = rgb(cor('corBoca', l)), natural = l.corBoca === 0, L = cs(mistura(tom(pele, .3), '#5a1420', .5)), DENTRO = '#5d1220', LINGUA = '#ec7480', DENTE = '#fffdf8', fio = .026;
    const aberta = (d, dentes, lingua, w = .3) => { const F = new Path2D(d); cam(g, F, DENTRO); g.save(); g.clip(F); if (lingua) bola(g, 0, lingua, w * .62, LINGUA, .1); if (dentes) { g.fillStyle = DENTE; g.beginPath(); g.roundRect(-w, dentes[0], w * 2, dentes[1], .03); g.fill(); } g.restore(); risco(g, F, natural ? L : cs(lab), natural ? .02 : .034); };
    const labios = (w, h, a = 0) => {   // boca com lábios: a = quanto está aberta
      const c = natural ? mistura(pele, '#c2475a', .55) : lab, sup = `M${-w} 0C${-w * .6} ${-h * .5} ${-w * .28} ${-h * 1.25} ${-w * .14} ${-h * 1.1}Q0 ${-h * .75} ${w * .14} ${-h * 1.1}C${w * .28} ${-h * 1.25} ${w * .6} ${-h * .5} ${w} 0Q0 ${-a * .3 + h * .16} ${-w} 0Z`, inf = `M${-w} 0C${-w * .55} ${h * 1.5 + a} ${w * .55} ${h * 1.5 + a} ${w} 0Q0 ${a * 1.1 + h * .16} ${-w} 0Z`;
      if (a) { cam(g, `M${-w} 0Q0 ${-a * .5} ${w} 0Q0 ${a * 2.3} ${-w} 0Z`, DENTRO); g.fillStyle = DENTE; g.beginPath(); g.roundRect(-w * .55, -a * .2, w * 1.1, a * .4, .02); g.fill(); }
      cam(g, inf, cs(c)); cam(g, sup, cs(tom(c, .84))); if (!a) risco(g, `M${-w} 0Q${-w * .4} ${h * .1} 0 ${h * .1}T${w} 0`, cs(tom(c, .42)), .015); mancha(g, 0, h * .72 + a * 1.2, w * .4, '#ffffff', .4, h * .28);
    };
    if (n === 'máscara') return;
    if (o.fala && n !== 'chupeta' && n !== 'gritando') {   // falando
      if (B1.labio) return labios(.15, .075, .1);
      if (n === 'chiclete') return aberta('M-.09-.02C-.09-.09 .09-.09 .09-.02C.09 .1-.09 .1-.09-.02Z', null, .07, .12);
      const d = 'M-.17-.035C-.1-.075 .1-.075 .17-.035C.18 .16-.18 .16-.17-.035Z'; aberta(d, n === 'boquinha' ? null : [-.075, .055], .125, .2);
      if (n === 'de vampiro') cam(g, 'M-.1-.03l.02 .08 .025-.08ZM.1-.03l-.02 .08-.025-.08Z', DENTE); return;
    }
    const f = {
      sorriso: () => { aberta('M-.21-.05C-.1-.02 .1-.02 .21-.05C.2 .17-.2 .17-.21-.05Z', [-.05, .06], .13, .24); },
      sorrisinho: () => { risco(g, 'M-.15-.02Q0 .105 .15-.02', L, fio); risco(g, 'M-.175-.035q.02 .005 .03 .03M.175-.035q-.02 .005-.03 .03', L, .017); },
      aberta: () => aberta('M-.13-.04C-.08-.09 .08-.09 .13-.04C.16 .16-.16 .16-.13-.04Z', [-.09, .05], .12, .18),
      'séria': () => risco(g, 'M-.13 .02Q0 .005 .13 .02', L, fio),
      'língua de fora': () => { risco(g, 'M-.17-.03Q0 .09 .17-.03', L, fio); const p = 'M-.015 .035C-.02 .14 0 .19 .055 .19C.12 .19 .135 .13 .125 .01Q.06 .04-.015 .035Z'; cam(g, p, LINGUA); risco(g, 'M.057 .05V.12', cs(tom(LINGUA, .7)), .012); risco(g, p, L, .014); },
      dentes: () => { const F = new Path2D('M-.2-.05C-.1-.03 .1-.03 .2-.05C.21 .12-.21 .12-.2-.05Z'); cam(g, F, DENTE); g.save(); g.clip(F); risco(g, 'M-.12-.1V.2M-.04-.1V.2M.04-.1V.2M.12-.1V.2M-.3 .03H.3', 'rgba(110,80,100,.4)', .009); g.restore(); risco(g, F, L, .022); },
      gritando: () => aberta('M-.17-.09C-.12-.15 .12-.15 .17-.09C.22 .24-.22 .24-.17-.09Z', [-.15, .07], .2, .22),
      triste: () => risco(g, 'M-.14 .06Q0-.06 .14 .06', L, fio), preocupada: () => risco(g, 'M-.14 .02Q-.09-.04-.045 .02T.05 .02T.14 .015', L, fio),
      surpresa: () => aberta('M-.075 0C-.075-.1 .075-.1 .075 0C.075 .12-.075 .12-.075 0Z', null, .08, .1), mastigando: () => { risco(g, 'M-.1 .02Q0 .05 .1 0', L, fio); mancha(g, .2, .0, .13, '#ff8d8d', .3); risco(g, 'M.19-.06Q.26 .0 .2 .07', alfa(tom(pele, .45), .6), .016); },
      'lábios': () => labios(.145, .066), 'lábios carnudos': () => labios(.165, .098), 'lábios finos': () => labios(.15, .038), 'sorriso com batom': () => { aberta('M-.2-.05C-.1-.02 .1-.02 .2-.05C.19 .16-.19 .16-.2-.05Z', [-.05, .065], .13, .22); risco(g, 'M-.2-.05C-.1-.02 .1-.02 .2-.05C.19 .16-.19 .16-.2-.05Z', cs(natural ? '#cf4a5f' : lab), .045); }, beijinho: () => labios(.085, .075),
      'meio sorriso': () => { risco(g, 'M-.13 .02Q.04 .06 .15-.045', L, fio); risco(g, 'M.165-.075q.022 .018 .008 .05', L, .016); },
      'de vampiro': () => { risco(g, 'M-.17-.025Q0 .07 .17-.025', L, fio); cam(g, 'M-.12 .015l.028 .085 .032-.07ZM.12 .015l-.028 .085-.032-.07Z', DENTE); risco(g, 'M-.12 .015l.028 .085 .032-.07M.12 .015l-.028 .085-.032-.07', L, .01); },
      'com aparelho': () => { const F = new Path2D('M-.2-.05C-.1-.03 .1-.03 .2-.05C.21 .12-.21 .12-.2-.05Z'); cam(g, F, DENTE); g.save(); g.clip(F); risco(g, 'M-.3 .0Q0 .03 .3 .0', '#7f8aa5', .014); for (const x of [-.15, -.09, -.03, .03, .09, .15]) { g.fillStyle = '#5b8def'; g.fillRect(x - .013, -.005, .026, .028); } g.restore(); risco(g, F, L, .022); },
      chiclete: () => { risco(g, 'M-.08 .02Q0 .05 .08 .02', L, fio); }, 'de gatinho': () => risco(g, 'M-.14-.0Q-.12 .07-.065 .07T0 0Q.01 .07 .065 .07T.14 0', L, fio), boquinha: () => risco(g, 'M-.05 0Q0 .045 .05 0', L, fio), chupeta: () => {}
    }[n]; f && f();
  }

  // ---------- marcas e pinturas ----------
  const MARCAS = {
    sardas: (g, p) => { for (let i = 0; i < 26; i++) { const d = i % 2 ? 1 : -1; bola(g, d * (.2 + acaso(i) * .42), .16 + acaso(i + 50) * .17, .011 + acaso(i + 90) * .009, alfa(mistura(p, '#8a3a12', .6), .75)); } for (let i = 0; i < 5; i++) bola(g, (acaso(i + 7) - .5) * .2, .1 + acaso(i + 3) * .1, .011, alfa(mistura(p, '#8a3a12', .6), .7)); },
    pinta: g => bola(g, .27, .36, .022, '#3a1d18'), covinhas: (g, p) => { for (const d of [-1, 1]) risco(g, `M${d * .3} .37q${d * .045} .045 ${d * .01} .1`, alfa(tom(p, .4), .6), .018); },
    rugas: (g, p) => { const c = alfa(tom(p, .42), .5); risco(g, 'M-.25-.52Q0-.57 .25-.52M-.2-.44Q0-.48 .2-.44', c, .014); for (const d of [-1, 1]) risco(g, `M${d * .62} -.05l${d * .07}-.04M${d * .63} 0h${d * .075}M${d * .2} .25Q${d * .3} .32 ${d * .29} .43`, c, .014); },
    olheiras: (g, p) => { for (const d of [-1, 1]) mancha(g, d * .37, .17, .2, mistura(p, '#4b2a66', .7), .6, .08); }, 'maçã do rosto': (g, p) => { for (const d of [-1, 1]) mancha(g, d * .55, .22, .2, '#ff5a5a', .5, .15); },
    'cicatriz no olho': (g, p) => { risco(g, 'M.32-.42L.42 .3', cs(mistura(p, '#e58c8c', .6)), .026); risco(g, 'M.3-.24l.09-.02M.36 .14l.09-.02', cs(mistura(p, '#b05a5a', .6)), .016); }, 'cicatriz na bochecha': (g, p) => { risco(g, 'M-.6 .2L-.36 .34', cs(mistura(p, '#c06a6a', .65)), .024); risco(g, 'M-.55 .28l.05-.08M-.47 .33l.05-.08', cs(mistura(p, '#a04f4f', .6)), .015); },
    espinhas: (g, p) => { for (const [x, y] of [[-.5, .2], [-.42, .32], [.52, .28], [.16, -.5], [-.1, -.42], [.44, .16]]) { mancha(g, x, y, .045, '#e0453f', .75); bola(g, x, y, .011, '#ffe9b8'); } }, vitiligo: (g, p) => { const c = cs(tom(p, 1.55)); cam(g, 'M.2-.3C.4-.42 .62-.25 .6-.02C.58 .15 .4 .2 .3 .1C.15 .0 .08-.2 .2-.3Z', c); cam(g, 'M-.35 .3C-.2 .25-.05 .35-.12 .5C-.2 .65-.42 .6-.45 .48C-.47 .4-.42 .33-.35 .3Z', c); bola(g, .1, -.5, .06, c, .04); }
  };
  const PINTURA = {
    blush: g => { for (const d of [-1, 1]) { mancha(g, d * .55, .2, .2, '#ff5c86', .62, .13); risco(g, `M${d * .5} .23l${d * .03}-.06M${d * .57} .23l${d * .03}-.06`, 'rgba(255,255,255,.55)', .012); } },
    curativo: g => em(g, -.5, .22, 1, 1, -22, () => { g.fillStyle = '#e8b98a'; g.beginPath(); g.roundRect(-.14, -.05, .28, .1, .05); g.fill(); g.fillStyle = '#f7dcbd'; g.fillRect(-.05, -.05, .1, .1); for (const x of [-.02, .02]) for (const y of [-.02, .02]) bola(g, x, y, .006, '#b98559'); }),
    'de jogo': g => { for (const d of [-1, 1]) cam(g, `M${d * .34} .18H${d * .72}V.23H${d * .38}ZM${d * .4} .26H${d * .7}V.31H${d * .44}Z`, '#1d1a22'); }, estrelinha: g => em(g, .55, .2, 1, 1, 12, () => cam(g, estr(.11), '#ffc93c')), 'coraçãozinho': g => em(g, .54, .22, 1, 1, 10, () => cam(g, corac(.09), '#f0386b')),
    'bigode de gato': g => { for (const d of [-1, 1]) risco(g, `M${d * .36} .2L${d * .68} .13M${d * .36} .26H${d * .7}M${d * .36} .32L${d * .68} .39`, '#2a1f28', .017); bola(g, 0, .13, .05, '#2a1f28', .034); }, Brasil: g => { for (const d of [-1, 1]) em(g, d * .55, .22, 1, 1, d * -8, () => { g.fillStyle = '#1c9c4c'; g.fillRect(-.12, -.08, .24, .16); cam(g, 'M0-.065L.1 0 0 .065-.1 0Z', '#ffd62e'); bola(g, 0, 0, .036, '#2446b8'); }); },
    'arco-íris': g => { ['#e5484d', '#f2912e', '#f5d018', '#2fa866', '#3b6cf6', '#8b5cf6'].forEach((c, i) => risco(g, `M${.42 + i * .0} ${.3}m${i * .022} 0A${.13 - i * .022} ${.13 - i * .022} 0 0 1 ${.68 - i * .022} .3`, c, .024)); }, 'palhaço': g => { for (const d of [-1, 1]) { cam(g, `M${d * .36} -.36L${d * .44} -.2H${d * .28}ZM${d * .36} .4L${d * .44} .2H${d * .28}Z`, '#3b6cf6'); bola(g, d * .58, .24, .1, '#ff5d6c'); } g.globalAlpha = .9; risco(g, 'M-.27 .4Q0 .68 .27 .4', '#e5383b', .06); g.globalAlpha = 1; },
    caveira: g => { for (const d of [-1, 1]) bola(g, d * .37, .01, .26, '#1c1922', .27); cam(g, 'M0 .08L.07 .24H-.07Z', '#1c1922'); risco(g, 'M-.36 .43H.36M-.24 .37V.49M-.12 .37V.49M0 .37V.49M.12 .37V.49M.24 .37V.49', '#1c1922', .02); }, tigre: g => { for (const d of [-1, 1]) for (const [y, w] of [[.1, .24], [.22, .28], [.34, .22]]) cam(g, `M${d * .82} ${y - .045}Q${d * (.8 - w * .6)} ${y - .02} ${d * (.82 - w)} ${y + .02}Q${d * (.8 - w * .5)} ${y + .03} ${d * .82} ${y + .04}Z`, '#1d1720'); cam(g, 'M0-.42L.05-.68H-.05ZM-.14-.44L-.17-.66-.23-.63ZM.14-.44L.17-.66 .23-.63Z', '#1d1720'); }, raio: g => em(g, .44, -.02, 1, 1, 10, () => { cam(g, raio(.42), '#e5383b'); risco(g, raio(.42), '#3b6cf6', .03); })
  };

  /* pinta o rosto inteiro. o: fechado (olhos), fala (boca aberta). C = cabeca() do boneco */
  function rosto(l, o, C, c = tela(LADO, LADO)) {
    const g = c.getContext('2d'), pele = rgb(cor('pele', l)), e = (n, k) => 1 + v(n, l) * k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = cs(pele); g.fillRect(0, 0, LADO, LADO); g.setTransform(K, 0, 0, K, LADO / 2, LADO / 2);
    const rosado = mistura(pele, '#ff3b3b', .5), yb = .4 + (C.queixo || 0) * .35 + v('altBoca', l) * .1, yo = .02 + v('altOlhos', l) * .13, dx = (.365 + v('distOlhos', l) * .1) * Math.min(1.1, C.W);
    for (const d of [-1, 1]) mancha(g, d * .6, .24, .3, rosado, .3, .2); mancha(g, 0, .14, .16, rosado, .2, .12); mancha(g, 0, .74, .4, rosado, .12, .2);
    const M = MARCAS[de('marcas', l).n]; M && M(g, pele);
    if (de('pintura', l).n === 'caveira') PINTURA.caveira(g);
    em(g, 0, yb, e('tamBoca', .38) * e('largBoca', .35), e('tamBoca', .38), 0, () => boca(g, l, o));
    B.pintaBarba && B.pintaBarba(g, l, yb, { mancha, risco, cam, alfa, cs });
    const so = 1.1 * e('tamOlhos', .38), ab = e('abreOlhos', .4);
    for (const d of [-1, 1]) em(g, d * dx, yo, so, so * ab, -d * v('giroOlhos', l) * 18, () => olho(g, l, d, o));
    const ss = e('tamSobr', .35), gs = e('grossSobr', .65), ds = dx + v('distSobr', l) * .1; for (const d of [-1, 1]) em(g, d * ds, yo - .285 * Math.max(1, so * .97) + v('altSobr', l) * .11, ss, ss * gs, d * -v('giroSobr', l) * -16, () => sobrancelha(g, l, d));
    const Pt = de('pintura', l).n; if (Pt !== 'caveira' && PINTURA[Pt]) PINTURA[Pt](g);
    return c;
  }

  // ---------- estampas ---------- a tela dá a volta no corpo: frente no meio da metade esquerda, costas no meio da direita
  const LR = 1024, AR = 512, RX = 300, RY = 394, ALT = AR / RY, VOLTA = LR / RX;
  const malha = (passo, fn) => { let i = 0; for (let y = 0; y < ALT + passo; y += passo) { i++; for (let x = -VOLTA / 4 - passo; x < VOLTA * .75 + passo; x += passo) fn(x + (i % 2) * passo / 2, y, i, Math.round(x / passo)); } };
  const texto = (g, t, x, y, s, c, borda) => { g.save(); g.translate(x, y); g.font = `900 100px "Arial Black", "Segoe UI Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(s / 100, s / 100); if (borda) { g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = borda; g.strokeText(t, 0, 4); } g.fillStyle = c; g.fillText(t, 0, 4); g.restore(); };
  const REP = {
    listras: (g, c) => { for (let y = .1; y < ALT; y += .3) { g.fillStyle = c; g.fillRect(-2, y, 6, .15); } }, 'listras em pé': (g, c) => { const p = VOLTA / 14; for (let i = -8; i < 24; i += 2) { g.fillStyle = c; g.fillRect((i - .5) * p, 0, p, 2); } }, bolinhas: (g, c) => malha(.24, (x, y) => bola(g, x, y, .055, c)),
    xadrez: (g, c) => { g.globalAlpha = .5; for (let y = 0; y < ALT; y += .3) { g.fillStyle = c; g.fillRect(-2, y, 6, .15); } const p = VOLTA / 12; for (let i = -6; i < 20; i++) g.fillRect(i * p, 0, p / 2, 2); g.globalAlpha = 1; }, 'coraçõezinhos': (g, c) => malha(.3, (x, y) => em(g, x, y, 1, 1, 0, () => cam(g, corac(.07), c))), estrelinhas: (g, c) => malha(.3, (x, y) => em(g, x, y, 1, 1, 0, () => cam(g, estr(.085), c))),
    camuflado: (g, c, b) => malha(.24, (x, y, i, j) => { const n = i * 31 + j; bola(g, x + acaso(n) * .1, y + acaso(n + 9) * .1, .1 + acaso(n + 3) * .08, cs([tom(b, .6), tom(b, 1.25), tom(b, .35)][n % 3 < 0 ? 0 : n % 3]), .06 + acaso(n + 5) * .05, acaso(n + 7) * 3); }), florida: (g, c) => malha(.32, (x, y) => { for (let k = 0; k < 5; k++) { const a = k * 1.2566; bola(g, x + Math.sin(a) * .05, y + Math.cos(a) * .05, .035, c); } bola(g, x, y, .028, '#ffd23f'); }),
    oncinha: (g, c) => malha(.2, (x, y, i, j) => { const n = i * 17 + j * 3, a = acaso(n) * 6; g.strokeStyle = c; g.lineWidth = .03; for (const k of [0, 2.2, 4.3]) { g.beginPath(); g.ellipse(x + acaso(n + 1) * .05, y, .055, .045, a, k, k + 1.4); g.stroke(); } }), metade: (g, c) => { g.fillStyle = c; g.fillRect(0, 0, VOLTA / 2, 2); }, 'degradê': (g, c) => { const q = g.createLinearGradient(0, .15, 0, ALT); q.addColorStop(0, alfa(c, 0)); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(-2, 0, 6, 2); },
    'xadrez de corrida': (g, c) => { const p = VOLTA / 20; for (let i = -10; i < 30; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2 === 0) { g.fillStyle = c; g.fillRect(i * p, j * p, p, p); } }, chamas: (g, c) => { const p = VOLTA / 12; for (let i = -6; i < 20; i++) em(g, i * p, ALT, 1, 1, 0, () => { cam(g, `M${-p * .5} .05C${-p * .5}-.3 ${-p * .1}-.3 0 ${-.62 - (i % 2) * .15}C${p * .15}-.35 ${p * .5}-.3 ${p * .5} .05Z`, c); cam(g, `M${-p * .28} .05C${-p * .25}-.15 0-.15 0-.36C${p * .05}-.15 ${p * .28}-.15 ${p * .28} .05Z`, '#ffd23f'); }); }
  };
  const FIG = {
    'coração': (g, c) => cam(g, corac(.24), c), raio: (g, c) => cam(g, raio(.32), c), estrela: (g, c) => cam(g, estr(.3), c), GG: (g, c) => texto(g, 'GG', 0, 0, .42, c), 'número 7': (g, c) => texto(g, '7', 0, 0, .6, c), hola: (g, c) => texto(g, 'hola', 0, 0, .27, c),
    controle: (g, c) => { cam(g, 'M-.2-.13H.2C.34-.13 .38 .2 .27 .2C.18 .2 .16 .07 .08 .07H-.08C-.16 .07-.18 .2-.27 .2C-.38 .2-.34-.13-.2-.13Z', c); const p = B.claro(c) ? '#23202c' : '#fff'; risco(g, 'M-.18-.08V.02M-.23-.03H-.13', p, .03); bola(g, .15, 0, .025, p); bola(g, .22, -.06, .025, p); },
    carinha: g => { bola(g, 0, 0, .26, '#ffd23f'); bola(g, -.09, -.06, .03, '#2a1f28', .045); bola(g, .09, -.06, .03, '#2a1f28', .045); risco(g, 'M-.13 .06Q0 .2 .13 .06', '#2a1f28', .03); }, Brasil: g => { g.fillStyle = '#1c9c4c'; g.beginPath(); g.roundRect(-.32, -.21, .64, .42, .03); g.fill(); cam(g, 'M0-.17L.27 0 0 .17-.27 0Z', '#ffd62e'); bola(g, 0, 0, .095, '#2446b8'); risco(g, 'M-.09-.02Q0-.04 .09 .03', '#fff', .02); },
    caveira: (g, c) => { bola(g, 0, -.04, .22, c, .2); g.fillStyle = c; g.beginPath(); g.roundRect(-.12, .08, .24, .16, .04); g.fill(); const p = B.claro(c) ? '#23202c' : '#f4f4f8'; bola(g, -.09, -.02, .055, p, .065); bola(g, .09, -.02, .055, p, .065); risco(g, 'M-.04 .15V.23M.04 .15V.23', p, .02); cam(g, 'M0 .05l.025 .05h-.05Z', p); }, 'caveira riscada': (g, c) => { FIG.caveira(g, c); risco(g, 'M-.3 .28L.3-.28M-.3-.28L.3 .28', '#e5383b', .04); },
    urso: g => { for (const d of [-1, 1]) { bola(g, d * .18, -.17, .09, '#8a5a3b'); bola(g, d * .18, -.17, .05, '#d9a87c'); } bola(g, 0, 0, .25, '#8a5a3b', .22); bola(g, 0, .07, .12, '#e6c39c', .09); bola(g, 0, .03, .04, '#2a1f28', .028); for (const d of [-1, 1]) bola(g, d * .1, -.05, .027, '#2a1f28'); risco(g, 'M-.05 .1Q0 .14 .05 .1', '#2a1f28', .017); }, morcego: (g, c) => cam(g, 'M0-.06L.05-.14 .07-.05C.16-.2 .3-.18 .4-.1C.32-.08 .3 0 .3 .06C.24 .0 .2 .03 .18 .1C.13 .06 .06 .08 0 .18C-.06 .08-.13 .06-.18 .1C-.2 .03-.24 0-.3 .06C-.3 0-.32-.08-.4-.1C-.3-.18-.16-.2-.07-.05L-.05-.14Z', c),
    cervo: g => { risco(g, 'M-.08-.12Q-.12-.25-.2-.3M-.12-.2L-.22-.2M.08-.12Q.12-.25 .2-.3M.12-.2L.22-.2', '#7a4a28', .03); for (const d of [-1, 1]) bola(g, d * .17, -.06, .08, '#b9793f', .04, d * -.4); bola(g, 0, .04, .13, '#b9793f', .17); bola(g, 0, .14, .08, '#f0d7b6', .065); bola(g, 0, .11, .035, '#e5383b', .028); for (const d of [-1, 1]) bola(g, d * .055, 0, .02, '#2a1f28', .028); }, diamante: (g, c) => { cam(g, 'M-.16-.17H.16L.27-.04 0 .24-.27-.04Z', '#6fd6f2'); cam(g, 'M-.16-.17L-.09-.04 0-.17ZM.16-.17L.09-.04 0-.17Z', '#c5f3ff'); cam(g, 'M-.09-.04H.09L0 .24Z', '#a3e8fa'); risco(g, 'M-.16-.17H.16L.27-.04 0 .24-.27-.04ZM-.27-.04H.27', '#2a8fb0', .012); },
    pizza: g => { cam(g, 'M-.24-.15Q0-.27 .24-.15L.0 .28Z', '#f6c445'); risco(g, 'M-.24-.15Q0-.27 .24-.15', '#c47a34', .06); for (const [x, y] of [[-.09, -.06], [.09, -.07], [0, .07]]) bola(g, x, y, .045, '#d8402f'); }
  };
  // tinta da roupa. extra(g): desenhos próprios da peça (zíper, gola, número...)
  function tecido(l, base, c2, extra, semEstampa) {
    const c = tela(LR, AR), g = c.getContext('2d'), E = de('estampa', l).n; base = rgb(base); g.fillStyle = cs(base); g.fillRect(0, 0, LR, AR); g.setTransform(RX, 0, 0, RY, LR / 4, 0);
    if (!semEstampa) { if (REP[E]) { REP[E](g, cs(c2), base); g.globalAlpha = 1; } }
    if (extra) extra(g, { cam, risco, bola, texto, em, estr, corac, raio, mancha, cs, alfa });
    if (!semEstampa && FIG[E]) em(g, 0, .56, 1.05, 1.05, 0, () => FIG[E](g, cs(c2)));
    return c;
  }
  B.PINTADOS = { olhos: TIPOS, marcas: MARCAS, pintura: PINTURA, estampa: { ...REP, ...FIG } };
  Object.assign(B, { tela, rosto, tecido, LADO, K, COSTAS_U: VOLTA / 2, tinta: { cam, risco, bola, texto, em, estr, corac, raio, mancha, cs, alfa }, temRep: l => !!REP[de('estampa', l).n] });
})();
