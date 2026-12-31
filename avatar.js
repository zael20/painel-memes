/* BONECO DA PLATEIA: junta as opções do avatar-desenhos.js e monta o boneco.
   Usado pela plateia (plateia.html) e pelo editor (avatar.html), para ficar igual nos dois lugares.
   Ordem dos scripts: avatar-pecas.js, avatar-desenhos.js, avatar.js.

   Código do boneco: "b" + uma letra/número por campo + 1 de conferência.
   IMPORTANTE: campo novo só no FIM de CAMPOS, opção nova só no FIM da lista dela. Mudar a ordem troca o boneco de quem já editou. */
(function () {
  'use strict';
  const O = window.AVATAR_OPCOES, P = window.AVATAR_PECAS, { cam, risco, bola, cx, mov, dois, luz, tom, claro, ponta, PRETO, BASE, MANGA, texto } = O.f;
  const VB = { x: -80, y: -118, w: 424, h: 476 }, MEIO = 132, CHAO = 352, S = .56;   // S = tamanho na plateia
  const REGUA = 21, NEUTRO = 10;   // réguas vão de 0 a 20; 10 é o normal

  // ---------- campos (a ordem daqui é a ordem no código) ----------
  const r = 'regua', ALVO = {
    pele: O.PELES, altura: r, peso: r, cabeca: r,
    forma: O.FORMA, larguraRosto: r, testa: r, bochecha: r, mandibula: r, queixo: r, orelha: O.ORELHA, tamOrelha: r, marcas: O.MARCAS, pintura: O.PINTURA,
    olhos: O.OLHOS, corOlhos: O.IRIS, tamOlhos: r, abreOlhos: r, distOlhos: r, altOlhos: r, giroOlhos: r, cilios: O.CILIOS, sombra: null,
    sobrancelha: O.SOBR, corSobr: O.CABELOS, tamSobr: r, grossSobr: r, distSobr: r, altSobr: r, giroSobr: r,
    nariz: O.NARIZ, tamNariz: r, largNariz: r, altNariz: r, boca: O.BOCA, corBoca: O.LABIOS, tamBoca: r, largBoca: r, altBoca: r,
    barba: O.BARBA, corBarba: O.CABELOS, cabelo: O.CABELO, corCabelo: O.CABELOS, mecha: O.MECHA, corMecha: O.CABELOS, volume: r,
    acessorio: O.CABECA, corAcessorio: O.CORES, oculos: O.OCULOS, corOculos: O.CORES, tamOculos: r, altOculos: r, brinco: O.BRINCO, corBrinco: O.CORES,
    pescoco: O.PESCOCO, corPescoco: O.CORES, costas: O.COSTAS, corCostas: O.CORES, mao: O.MAO, corMao: O.CORES, bicho: O.BICHO, corBicho: O.CORES, lugarBicho: O.LUGAR,
    roupa: O.ROUPA, corRoupa: O.CORES, corRoupa2: O.CORES, estampa: O.ESTAMPA, baixo: O.BAIXO, corBaixo: O.CORES, calcado: O.CALCADO, corCalcado: O.CORES,
    assento: O.ASSENTO, corAssento: O.CORES, corAssento2: O.CORES
  };
  ALVO.sombra = [{ n:'sem sombra' }, ...[7, 32, 6, 5, 27, 3, 18, 11, 9, 0].map(i => O.CORES[i])];
  const CAMPOS = Object.keys(ALVO), OPCOES = {}, TIPO = {};
  for (const c of CAMPOS) { TIPO[c] = ALVO[c] === r ? 'regua' : ALVO[c].some(o => o.cor && typeof o.cor === 'string') ? 'cor' : 'desenho'; OPCOES[c] = ALVO[c] === r ? Array.from({ length: REGUA }, (_, i) => ({ n: String(i - NEUTRO) })) : ALVO[c]; }
  const REGUAS = CAMPOS.filter(c => TIPO[c] === 'regua');
  const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), NOMES_COR = O.CORES.map(c => semAcento(c.n).replace(/ /g, '-'));

  // ---------- código ----------
  const digito = ns => ns.reduce((s, n, i) => s + (n + 1) * (i * 2 + 3), 7) % 36;
  const vazio = c => TIPO[c] === 'regua' ? NEUTRO : 0;
  function codigo(look) { const ns = CAMPOS.map(c => look[c] ?? vazio(c)); return 'b' + [...ns, digito(ns)].map(n => n.toString(36)).join(''); }
  function ler(cod) {   // inválido = null; código antigo, com menos campos, completa com o normal
    if (typeof cod !== 'string' || !/^b[0-9a-z]{40,110}$/i.test(cod)) return null;
    const ns = [...cod.slice(1)].map(c => parseInt(c, 36)), conf = ns.pop();
    if (conf !== digito(ns) || ns.length > CAMPOS.length) return null;
    const look = {};
    for (let i = 0; i < CAMPOS.length; i++) { const n = i < ns.length ? ns[i] : vazio(CAMPOS[i]); if (n >= OPCOES[CAMPOS[i]].length) return null; look[CAMPOS[i]] = n; }
    return look;
  }

  // ---------- bonecos prontos ----------
  function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function semente(n) { return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const acha = (campo, ns) => ns.split(',').map(n => { const i = OPCOES[campo].findIndex(o => o.n === n.trim()); if (i < 0) throw new Error(`avatar.js: não existe "${n}" em ${campo}`); return i; });
  const monta = o => Object.fromEntries(Object.entries(o).map(([c, ns]) => [c, acha(c, ns)]));
  const ELAS = monta({ cabelo: 'chanel,chanel com franja,médio,liso com franja,liso longo,liso longo repartido,ondulado longo,cacheado longo,cacheado,black power,black com faixa,dreads longos,coque,dois coques,rabo de cavalo,marias-chiquinhas,tranças,lateral raspada,dois puffs crespos',
    olhos: 'redondo,amendoado,grandão,anime,puxado,ponto,feliz,felino', cilios: 'curtos,longos,boneca,delineado gatinho', sobrancelha: 'normal,natural,arqueada,arqueada natural', boca: 'sorriso,sorrisinho,lábios,lábios finos,sorriso com batom,língua de fora', pintura: 'nenhuma,nenhuma,blush,coraçãozinho', marcas: 'nenhuma,nenhuma,sardas,pinta', oculos: 'sem óculos,sem óculos,sem óculos,sem óculos,redondo,de grau,gatinho,coração',
    acessorio: 'nada,nada,nada,nada,laço,flor,tiara,orelhas de gato,orelhas de coelho,fone de gatinho,coroa de flores', brinco: 'sem brinco,argola,gota,pontinho', roupa: 'camiseta,camiseta gola V,decote redondo,moletom com capuz,suéter com gola,regata,vestido,vestido de festa,jaqueta college,cropped,babado,macacão', baixo: 'calça,saia,saia longa,jeans,shortinho,calça rasgada', calcado: 'tênis,sapato,bota,chinelo' });
  const ELES = monta({ cabelo: 'curto,curto arredondado,ondulado curto,cachinhos curtos,raspado,raspado com risca,topete,bagunçado,mullet,crespo curto,arrepiado,careca,moicano,black power,coque,dreads longos,espetado de anime',
    olhos: 'ponto,redondo,amendoado,puxado,caído,fininho,feliz,desconfiado', cilios: 'nenhum', sobrancelha: 'normal,natural,reta,grossa,uma levantada natural', boca: 'sorriso,sorrisinho,séria,língua de fora,dentes,meio sorriso', pintura: 'nenhuma,nenhuma,nenhuma,curativo', marcas: 'nenhuma,nenhuma,sardas,cicatriz no olho', oculos: 'sem óculos,sem óculos,sem óculos,sem óculos,redondo,quadrado,escuro grande,aviador,pixel',
    acessorio: 'nada,nada,nada,nada,boné,boné para trás,chapéu,gorro com pompom,fone de ouvido,cowboy,viking', brinco: 'sem brinco,sem brinco,sem brinco,pontinho', roupa: 'camiseta,camiseta gola V,moletom com capuz,suéter com gola,blazer com camisa,camisa e gravata,jaqueta college,jaqueta de couro,camisa de time,regata,polo,camisa aberta', baixo: 'calça,bermuda,calça rasgada,moletom,jeans', calcado: 'tênis,bota,sapato,chinelo' });
  const NARIZES = acha('nariz', 'normal,botãozinho,redondo,fino,largo,arrebitado,batata,com ossinho'), BANCOS = O.ASSENTO.map((_, i) => i).filter(i => O.ASSENTO[i].n !== 'trono de porcelana');
  // tipo: 'ela', 'ele', 'doido' (usa tudo, sem regra) ou nada. sorte: função que devolve 0..1
  function sortear(tipo, sorte = Math.random) {
    const ate = n => Math.floor(sorte() * n), um = v => v[ate(v.length)], l = {};
    if (tipo === 'doido') { for (const c of CAMPOS) l[c] = TIPO[c] === 'regua' ? 5 + ate(11) : ate(OPCOES[c].length); return l; }
    const T = tipo === 'ela' ? ELAS : tipo === 'ele' ? ELES : sorte() < .5 ? ELAS : ELES;
    for (const c of CAMPOS) l[c] = vazio(c);
    for (const c of ['larguraRosto', 'testa', 'bochecha', 'mandibula', 'queixo', 'tamOlhos', 'distOlhos', 'altOlhos', 'tamNariz', 'altNariz', 'tamBoca', 'altBoca', 'altura', 'peso', 'tamSobr']) l[c] = 7 + ate(7);
    for (const c in T) l[c] = um(T[c]);
    l.pele = ate(14); l.forma = ate(8); l.nariz = um(NARIZES); l.corOlhos = ate(9);
    l.corCabelo = sorte() < .78 ? ate(8) : 10 + ate(26); l.corSobr = l.corBarba = l.corCabelo; l.mecha = sorte() < .15 ? 1 + ate(4) : 0; l.corMecha = 10 + ate(10);
    l.barba = T === ELES && tipo && sorte() < .55 ? 1 + ate(OPCOES.barba.length - 1) : 0; l.corBoca = T === ELAS ? ate(6) : 0;
    l.corAcessorio = ate(10); l.corOculos = 9; l.corBrinco = 18; l.corRoupa = ate(36); l.corRoupa2 = claro(O.CORES[l.corRoupa].cor) ? 9 : 8; l.estampa = sorte() < .45 ? 1 + ate(OPCOES.estampa.length - 1) : 0;
    l.corBaixo = um([9, 14, 10, 5, 11, 12, 13, 34]); l.corCalcado = um([0, 8, 9, 5, 2, 7]); l.assento = um(BANCOS); const a = O.ASSENTO[l.assento]; l.corAssento = sorte() < .6 ? a.cor : ate(8); l.corAssento2 = a.det;
    return l;
  }
  // quem não editou: boneco "aleatório", mas sempre o mesmo para cada nome (sem barba, porque não sabemos quem é)
  const doNome = login => sortear(null, semente(hash(login)));

  // ---------- montagem ----------
  const TRONCO = 'M20 0H244V276Q244 292 228 292H36Q20 292 20 276Z';   // arredonda a parte de baixo do busto
  const PESCOCO = 'M108 140V199h-4a72 72 0 0 0-72 72v20h200v-20a72 72 0 0 0-72-72h-4V140Z';
  let conta = 0;
  const de = (campo, l) => OPCOES[campo][l[campo]], v = (campo, l) => (l[campo] - NEUTRO) / NEUTRO, cor = (campo, l) => de(campo, l).cor, G = (t, s) => s ? `<g transform="${t}">${s}</g>` : '';
  const pinta = (s, m) => s.replace(/\{(\w+)\}/g, (_, k) => m[k] == null ? '' : m[k]), em = (x, y, sx, sy = sx) => `translate(${x} ${y}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-x} ${-y})`;

  function roupa(l, costas, id) {
    const R = de('roupa', l), c = cor('corRoupa', l), c2 = cor('corRoupa2', l), e = de('estampa', l), pele = cor('pele', l), m = { clothes: c, c2, graphic: '' };
    let s, area;
    if (!costas) { s = (R.camisa ? cam(BASE, '{c2}') : '') + R.svg; area = O.f.areaRoupa(R); }
    else if (R.braco === 'nua') { area = 'M78 40c8 20 24 28 54 28s46-8 54-28l12 5c-4 18 0 28 6 38v39H60V83c6-10 10-20 6-38Z'; s = cam(area, '{clothes}'); }
    else {
      area = 'M104 29C112 37 152 37 160 29A72 72 0 0 1 232 101V122H32v-21A72 72 0 0 1 104 29Z'; const t = R.tras;
      s = cam(area, R.camisa ? '{c2}' : '{clothes}');
      if (t === 'alcas') { area = 'M66 122V84h132v38Z'; s += cam(area, '{clothes}') + risco('M84 36l44 52M180 36l-44 52', '{clothes}', 13) + bola(132, 90, 7, '#f4f4f4'); }
      if (t === 'colete') { area = 'M92 30q40 14 80 0l26 20v72H66V50Z'; s += cam(area, '{clothes}'); }
      if (t === 'capuz') s += cam('M82 32c-6 44 16 62 50 62s56-18 50-62c-18 14-82 14-100 0Z', PRETO, ' fill-opacity=".2"') + cam('M90 36c-2 34 14 48 42 48s44-14 42-48c-16 10-68 10-84 0Z', '{clothes}');
      if (t === 'blazer') s += risco('M132 58v64', PRETO, 3, ' stroke-opacity=".2"') + cam('M100 28c8 16 56 16 64 0l6 6c-8 22-68 22-76 0Z', PRETO, ' fill-opacity=".2"');
      if (t === 'pelo') s += [90, 104, 118, 132, 146, 160, 174].map((x, i) => bola(x, 40 + Math.sin(i / 6 * 3.14) * 9, 14, '{c2}')).join('');
      if (t === 'college' || t === 'time') s += MANGA('{c2}') + (t === 'time' ? texto('10', 132, 106, 52, '{c2}') : ponta(132, 84, 24, '{c2}'));
      if (t === 'gola') s += cam('M102 26c8 14 52 14 60 0l6 8c-8 20-64 20-72 0Z', '{c2}'); else if (t !== 'pelo') s += risco('M102 30c10 11 50 11 60 0', PRETO, 5, ' stroke-opacity=".12"');
    }
    s = pinta(s, m);
    if (e.rep && !R.semEstampa) s += `<clipPath id="r${id}"><path d="${area}"/></clipPath><g clip-path="url(#r${id})">${e.rep(c2)}</g>`;
    if (e.fig && !costas && !R.semEstampa) s += pinta(e.fig, m);
    const ante = R.braco === 'longa' ? cx(33, 104, 28, 7, 3, PRETO, ' fill-opacity=".14"') : R.braco === 'curta' ? cam('M36 80H63v44H32V100Z', pele) + cx(31, 78, 32, 5, 2, PRETO, ' fill-opacity=".12"') : '';
    return s + dois(ante + risco('M66 74Q61 92 63 122', PRETO, 4, ' stroke-opacity=".16"') + bola(47, 116, 14, pele, 13));
  }
  function nuca(l, c, fundo) {   // cabelo visto de trás. fundo: a parte que aparece por trás do pescoço, de frente
    const k = de('cabelo', l); if (!k.nuca) return '';
    const [y, w] = k.nuca, x1 = 132 - w, x2 = 132 + w, b = Math.min(26, w * .6);
    if (fundo && (k.calvo || k.tira)) return '';
    if (k.calvo) return cam('M75 98q57 22 114 0v28q-4 30-57 34-53-4-57-34Z', c);
    if (k.tira) return cam(`M112 40h40l-4 ${y - 40}q-16 8-32 0Z`, c) + risco(`M126 60v${y - 78}M139 60v${y - 78}`, PRETO, 3, ' stroke-opacity=".14"');
    const longo = y > 175, d = longo ? `M72 92a60 60 0 0 1 120 0C194 130 ${x2} ${y - 60} ${x2} ${y - b}Q${x2} ${y} ${x2 - b} ${y}H${x1 + b}Q${x1} ${y} ${x1} ${y - b}C${x1} ${y - 60} 70 130 72 92Z` : `M73 92a59 59 0 0 1 118 0v26C191 142 ${x2} ${y} 132 ${y}S73 142 73 118Z`;
    const f = longo ? risco(`M104 78C94 120 ${132 - w * .5} ${y - 60} ${132 - w * .5} ${y - 14}M132 74V${y - 12}M160 78C170 120 ${132 + w * .5} ${y - 60} ${132 + w * .5} ${y - 14}`, PRETO, 3.5, ' stroke-opacity=".13"') : risco(`M106 80q-8 30-2 58M132 76v${y - 92}M158 80q8 30 2 58`, PRETO, 3.5, ' stroke-opacity=".11"');
    if (fundo) return longo ? cam(d, c) + cam(d, PRETO, ' fill-opacity=".3"') : '';
    return cam(d, c) + f + risco('M92 70q14-20 38-22', '#fff', 7, ' stroke-opacity=".16"');
  }
  // cor do cabelo: lisa ou com mecha (degradê do SVG)
  function tinta(l, id) {
    const c = cor('corCabelo', l), m = cor('corMecha', l), t = de('mecha', l).n, fim = Math.max(110, (de('cabelo', l).nuca || [150])[0]), g = (x1, y1, x2, y2, ps, ex = '') => `<linearGradient id="h${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${ex}>${ps.map(([o, k]) => `<stop offset="${o}" stop-color="${k}"/>`).join('')}</linearGradient>`;
    const longo = fim > 175, d = t === 'pontas' ? longo ? g(0, 100, 0, fim, [[0, c], [.7, m]]) : g(0, 62, 0, 14, [[0, c], [.7, m]]) : t === 'raiz' ? g(0, 20, 0, longo ? 130 : 80, [[.25, m], [1, c]]) : t === 'metade' ? g(0, 0, 266, 0, [[.5, c], [.5, m]]) : t === 'mechas' ? g(0, 0, 34, 6, [[.7, c], [.7, m]], ' spreadMethod="repeat"') : t === 'arco-íris' ? g(66, 0, 200, 0, [[0, '#ff4d5e'], [.2, '#ff9d2e'], [.4, '#ffd93b'], [.6, '#46c35f'], [.8, '#3f8cff'], [1, '#a04bf0']]) : '';
    return { fill: d ? `url(#h${id})` : c, defs: d };
  }
  function contorno(l) {   // desenho do rosto: forma escolhida + réguas
    const F = de('forma', l), w = F.w + 5 * v('bochecha', l), a = Math.max(6, F.a + 16 * v('mandibula', l)), b = Math.max(6, F.b + 16 * v('mandibula', l)), y = F.y + 9 * v('queixo', l), t = 12 * v('testa', l), x1 = 76 - w, x2 = 188 + w;
    return { t, y, w, b, d: `M76 92A56 ${56 + t} 0 0 1 188 92C188 100 ${x2} 108 ${x2} 120C${x2} ${120 + a} ${132 + b} ${y} 132 ${y}C${132 - b} ${y} ${x1} ${120 + a} ${x1} 120C${x1} 108 76 100 76 92Z` };
  }
  function olho(l, lado, o, id) {   // lado: 1 = direita da tela, -1 = esquerda
    const K = de('olhos', l), iris = cor('corOlhos', l), cil = de('cilios', l), pele = cor('pele', l), som = de('sombra', l).cor, esp = s => lado < 0 ? `<g transform="scale(-1 1)">${s}</g>` : s, w = K.w, h = K.h;
    const escuro = '#241a1c', linhas = vs => vs.map(([x, y, dx, dy]) => `M${x * w} ${-y * h}l${dx} ${dy}`).join(''), extra = (som ? cam(`M${-w - 2} ${-h * .1}C${-w * .7} ${-h - 10} ${w * .7} ${-h - 11} ${w + 4} ${-h * .4}L${w} 0Q0 ${-h} ${-w - 2} ${-h * .1}Z`, som, ' fill-opacity=".6"') : '');
    const pelos = (cil.v ? risco(linhas(cil.v), escuro, 2.6) : '') + (cil.gato ? cam(`M${w * .2} ${-h - 1}L${w + 11} ${-h * .9 - 5}L${w * .9} ${-h * .1}Z`, escuro) : '') + (cil.baixo ? risco(`M${w * .3} ${h}l1 4M${w * .7} ${h * .8}l3 3`, escuro, 2) : '');
    if (o.fechado && !K.estrela) return esp(extra + risco(`M${-w} -1Q0 ${Math.max(6, h * .8)} ${w} -1`, escuro, 3.2) + (cil.v || cil.gato ? risco(`M${w * .6} 4l4 4M${w * .95} 1l6 2`, escuro, 2.4) : ''));
    if (K.par) { const pr = K.par.replace(/fill="#000" fill-opacity="\.6"/g, `fill="${tom(iris, .55)}"`); return `<clipPath id="p${id}${lado}"><path d="${lado > 0 ? 'M56-20h80V90H56Z' : 'M-24-20h80V90H-24Z'}"/></clipPath>` + esp(extra) + `<g transform="translate(${lado > 0 ? -82 : -30} -22)" clip-path="url(#p${id}${lado})">${pr}</g>` + esp(pelos); }
    if (K.ponto) return esp(extra) + bola(0, 0, K.ponto, tom(iris, .6), K.ponto + .6) + bola(-1.8, -2.2, 1.7, '#fff', 1.7, ' fill-opacity=".8"') + esp(pelos);
    if (K.botao) return bola(0, 0, 11, tom(iris, .8)) + bola(0, 0, 8, iris) + [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]].map(([x, y]) => bola(x, y, 1.5, escuro)).join('') + esp(pelos);
    if (K.robo) return cx(-14, -10, 28, 20, 4, '#20222b') + cx(-9, -5, 18, 10, 2, iris) + cx(-9, -5, 18, 3, 1, '#fff', ' fill-opacity=".5"');
    if (K.estrela) return ponta(0, 1, 14, iris, 5, .5) + bola(-3, -3, 2.5, '#fff', 2.5, ' fill-opacity=".8"');
    const ir = K.r, ry = K.ry || ir, dentro = bola(0, 0, ir, iris, ry) + bola(0, -ry * .35, ir, PRETO, ry * .7, ' fill-opacity=".16"') + (K.fenda ? bola(0, 0, 2.2, '#15121a', ry * .85) : bola(0, 0, ir * .5, '#15121a', ry * .5)) + (K.anime || K.brilho ? bola(0, ry * .5, ir * .6, '#fff', ry * .28, ' fill-opacity=".35"') : '') + `<g transform="scale(${lado} 1)">` + bola(-ir * .35, -ry * .4, ir * .3, '#fff', ry * .3) + (K.anime || K.brilho ? bola(ir * .4, ry * .35, ir * .17, '#fff') : '') + '</g>';
    const palp = K.palpebra != null ? cam(`M-20-24H20V${K.palpebra}Q0 ${K.palpebra + 3}-20 ${K.palpebra}Z`, pele) + cam(`M-20-24H20V${K.palpebra}Q0 ${K.palpebra + 3}-20 ${K.palpebra}Z`, PRETO, ' fill-opacity=".1"') : '';
    return esp(extra + `<clipPath id="o${id}${lado}"><path d="${K.d}"/></clipPath>` + cam(K.d, '#fff') + `<g clip-path="url(#o${id}${lado})">${dentro}${palp}</g>` + risco(K.topo, escuro, K.anime || cil.v || cil.gato ? 4 : 3) + (K.olheira ? risco('M-10 13q10 5 20 0', PRETO, 2.5, ' stroke-opacity=".2"') : '') + pelos);
  }
  function rosto(l, o, id, C, k) {   // tudo que fica no rosto, já com as réguas. k = largura da cabeça (desfaz o esticado)
    const e = n => 1 + n, off = v('altOlhos', l) * 11, dx = 26 + v('distOlhos', l) * 8, so = e(v('tamOlhos', l) * .4), ab = e(v('abreOlhos', l) * .38), gi = v('giroOlhos', l) * 20;
    const poe = (x, y, sx, sy, g, s) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g.toFixed(1)}) scale(${(sx / k).toFixed(3)} ${sy.toFixed(3)})">${s}</g>`;
    let s = '';
    const B = de('boca', l), fala = o.fala && !B.fixa ? (B.aberta ? O.BOCA[1].svg : `<g transform="translate(-54 -20)">${P.mouth.default}</g>`) : B.svg, sb = e(v('tamBoca', l) * .35);
    s += poe(132, 154 + v('altBoca', l) * 8 + (C.y - 180) * .4, sb * e(v('largBoca', l) * .35), sb, 0, pinta(fala, { l: cor('corBoca', l) }));
    const sn = e(v('tamNariz', l) * .5); s += poe(132, 131 + v('altNariz', l) * 9, sn * e(v('largNariz', l) * .45), sn, 0, pinta(de('nariz', l).svg, { pele: cor('pele', l) }));
    for (const d of [-1, 1]) s += poe(132 + d * dx, 112 + off, so, so * ab, -d * gi, olho(l, d, o, id));
    const Q = de('sobrancelha', l), cs = cor('corSobr', l), sv = Q.svg.replace(/fill="#000" fill-opacity="\.6"/g, `fill="${cs}"`).replace('fill="#DADADA"', `fill="${cs}"`), ss = e(v('tamSobr', l) * .4), gr = e(v('grossSobr', l) * .6), ds = 26 + v('distSobr', l) * 9, gs = v('giroSobr', l) * 22;
    if (sv) for (const d of [-1, 1]) s += poe(132 + d * ds, 92 + off * .6 + v('altSobr', l) * 10, ss, ss * gr, -d * gs, `<clipPath id="s${id}${d}"><path d="${d > 0 ? 'M56-30h90V60H56Z' : 'M-34-30h90V60H-34Z'}"/></clipPath><g transform="translate(${d > 0 ? -82 : -30} -10)" clip-path="url(#s${id}${d})">${sv}</g>`);
    return s;
  }
  /* O boneco (sem o assento). o: costas, fechado (olhos), fala (mexe a boca) */
  function pessoa(l, o = {}) {
    const id = ++conta, atras = !!o.costas, pele = cor('pele', l), C = contorno(l), T = tinta(l, id), H = de('cabelo', l), ac = de('acessorio', l), corA = cor('corAcessorio', l), mc = { hair: T.fill };
    const alt = 1 + .13 * v('altura', l), lar = 1 + .2 * v('peso', l), sc = 1 + .17 * v('cabeca', l), k = 1 + .13 * v('larguraRosto', l), vol = 1 + .13 * v('volume', l), sobe = -110 * (alt - 1);
    const corpo = s => G(em(132, 292, lar, alt), s), cabeca = s => G(`translate(0 ${sobe.toFixed(1)}) ${em(132, 186, sc * k, sc)}`, s), chapeu = s => G(`translate(0 ${(-C.t).toFixed(1)})`, s), pelo = s => s ? G(em(132, 96, vol), s) : '';
    const tampa = ac.tampa || 0, some = tampa > 300, corte = s => !s ? '' : tampa ? `<clipPath id="t${id}"><path d="M-80 ${tampa}H350V440H-80Z"/></clipPath><g clip-path="url(#t${id})">${s}</g>` : s;
    const tras = some ? '' : (atras ? '' : nuca(l, T.fill, true)) + pinta(H.tras || '', mc), topo = some ? '' : pinta(mov(-1, 0, H.svg), mc), temNuca = H.nuca && !H.tira ? T.fill : pele;
    const chapa = pinta(atras ? (ac.frente ? mov(-1, 0, ac.svg) + (ac.costas || '') : ac.costas != null ? ac.costas : ac.svg) : ac.frente ? mov(-1, 0, ac.svg) : ac.svg, { hat: corA, nuca: temNuca, testa: H.nuca ? T.fill : pele });
    const Rp = de('roupa', l), bx = de('baixo', l), pes = bx.semPe ? '' : dois(de('calcado', l).f(cor('corCalcado', l), pele));
    const pernas = G(em(132, 292, 1 + .5 * (lar - 1), 1), Rp.vestido && !bx.semPe ? O.BAIXO[2].f(cor('corRoupa', l), pele) : bx.f(cor('corBaixo', l), pele)) + pes;
    const cs = de('costas', l), cc = cor('corCostas', l), pc = de('pescoco', l), cp = cor('corPescoco', l);
    const orelhas = G(em(132, 116, 1), dois(G(em(80, 116, 1 + .5 * v('tamOrelha', l)), pinta(de('orelha', l).svg, { pele })) + (atras ? '' : pinta(de('brinco', l).svg, { c: cor('corBrinco', l) }))));
    const tronco = corpo(`<clipPath id="b${id}"><path d="${TRONCO}"/></clipPath><g clip-path="url(#b${id})">${cam(PESCOCO, pele)}${atras ? '' : `<clipPath id="q${id}"><path d="M108 150h48v60h-48Z"/></clipPath><g clip-path="url(#q${id})">${G('translate(0 9)', cam(C.d, PRETO, ' fill-opacity=".12"'))}</g>`}${mov(0, 170, roupa(l, atras, id))}</g>`);
    const B = de('bicho', l), corB = cor('corBicho', l), bicho = !B.f ? '' : l.lugarBicho ? corpo(G(`translate(${atras ? 46 : 218} 212) scale(${(.72 / lar).toFixed(3)} .72)`, B.f(corB, atras))) : '';
    const noAlto = B.f && !l.lugarBicho ? G(`translate(132 ${(l.cabelo === 27 ? 40 : 22) - (['cartola', 'de chef', 'chapéu de festa', 'coroa', 'de bruxa'].includes(ac.n) ? 34 : 0)}) scale(${(.95 / k).toFixed(3)} .95)`, B.f(corB, atras)) : '';
    const mao = de('mao', l).f ? G(`translate(${132 + (atras ? -88 : 88) * lar} 286)`, de('mao', l).f(cor('corMao', l))) : '';
    let s = T.defs ? `<defs>${T.defs}</defs>` : '';
    if (atras) {
      const cabelo = corte(topo + nuca(l, T.fill) + pinta(H.costas || '', mc));
      return s + (H.sempre ? cabeca(chapeu(pelo(tras))) : '') + mao + pernas + tronco + corpo(pc.c ? pc.c(cp) : '') + corpo(cs.c ? cs.c(cc) : '') + cabeca(orelhas + cam(C.d, pele) + chapeu(pelo(cabelo) + chapa + noAlto)) + bicho;
    }
    s += corpo(cs.f ? cs.f(cc) : '') + (tras ? cabeca(chapeu(pelo(tras))) : '') + tronco + corpo(cs.alca ? cs.alca(cc) : '') + pernas + corpo(pc.f ? pc.f(cp) : '');
    const barba = de('barba', l).svg, oc = de('oculos', l), so = 1 + .3 * v('tamOculos', l);
    const pelos = barba ? G(`translate(132 100) scale(${Math.max(.8, 1 + (C.w + (C.b - 31) * .25) / 60).toFixed(3)} ${((C.y - 100) / 80).toFixed(3)}) translate(-132 -100)`, pinta(barba, { facialHair: cor('corBarba', l) })) : '', antes = de('barba', l).antes;
    s += cabeca(orelhas + cam(C.d, pele) + de('marcas', l).svg + (antes ? pelos : '') + rosto(l, o, id, C, k) + de('pintura', l).svg + (antes ? '' : pelos)
      + chapeu(pelo(corte(topo)))
      + (oc.svg ? `<g transform="translate(132 ${112 + v('altOlhos', l) * 11 + v('altOculos', l) * 12}) scale(${so.toFixed(3)})">${pinta(oc.svg, { accessories: cor('corOculos', l) }).replace(/accessories(Sunglasses|Wayfarers)-([ab])/g, `$1$2${id}`)}</g>` : '')
      + chapeu(chapa + noAlto));
    return s + bicho + mao;
  }
  const assento = (l, atras) => de('assento', l)[atras ? 'c' : 'f'](cor('corAssento', l), cor('corAssento2', l));
  const folha = (s, q = VB, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${q.x} ${q.y} ${q.w} ${q.h}" width="${q.w}" height="${q.h}"${extra}>${s}</svg>`;
  // tudo junto: pessoa sentada. De costas, o assento fica na frente dela
  const completo = (l, o = {}) => o.costas ? pessoa(l, o) + assento(l, true) : assento(l, false) + pessoa(l, o);

  // ---------- para a plateia (canvas) ----------
  // Cada desenho vira imagem uma vez só; depois é só copiar, então a live não pesa.
  function camada(svg) {
    const im = new Image(), c = { ok: false }, telas = new Map();
    im.onload = () => { c.ok = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    c.tela = q => {
      let t = telas.get(q);
      if (!t) { if (telas.size > 2) telas.clear(); t = document.createElement('canvas'); t.width = Math.ceil(VB.w * q); t.height = Math.ceil(VB.h * q); t.getContext('2d').drawImage(im, 0, 0, t.width, t.height); telas.set(q, t); }
      return t;
    };
    return c;
  }
  const bancos = new Map();
  function bancoDe(l, atras) {
    const k = `${l.assento}.${l.corAssento}.${l.corAssento2}.${atras ? 1 : 0}`; let b = bancos.get(k);
    if (!b) { if (bancos.size > 120) bancos.clear(); bancos.set(k, b = camada(folha(assento(l, atras)))); }
    return b;
  }
  class Boneco {
    constructor(look) {
      this.look = look; const f = o => camada(folha(pessoa(look, o)));
      this.v = { costas: f({ costas: true }), frente: f(), fechado: f({ fechado: true }), fala: f({ fala: true }) }; this.b = [bancoDe(look, false), bancoDe(look, true)];
    }
    get pronto() { return this.v.costas.ok && this.v.frente.ok && this.v.fechado.ok && this.v.fala.ok && this.b[0].ok && this.b[1].ok; }
    // altura do desenho, dos pés até a ponta de cima (cabelo, chapéu ou bichinho), para o nome não ficar por cima
    get topo() {
      if (this._topo) return this._topo;
      const t = this.v.frente.tela(.25), w = t.width; let y = 60;
      try { const d = t.getContext('2d').getImageData(0, 0, w, t.height).data; y = 0; while (y < t.height && !d.subarray(y * w * 4, (y + 1) * w * 4).some((v, i) => i % 4 === 3 && v > 40)) y++; } catch {}
      return this._topo = (CHAO - VB.y - y / .25) * S;
    }
    // desenha com os pés em (0,0); escala = tamanho final na tela, para a imagem sair nítida
    _poe(g, c, escala) { const q = Math.max(.1, Math.round(escala * S * 1.4 * 20) / 20); g.drawImage(c.tela(q), (VB.x - MEIO) * S, (VB.y - CHAO) * S, VB.w * S, VB.h * S); }
    banco(g, atras, escala) { this._poe(g, this.b[atras ? 1 : 0], escala); }
    corpo(g, vista, escala) { this._poe(g, this.v[vista], escala); }
  }
  // sombreado redondo, usado nos objetos arremessados
  function esfera(g, c, x, y, raio) { const q = g.createRadialGradient(x - raio * .35, y - raio * .45, raio * .1, x, y, raio * 1.15); q.addColorStop(0, tom(c, 1.22)); q.addColorStop(.6, c); q.addColorStop(1, tom(c, .68)); return q; }

  window.AVATAR = { OPCOES, CAMPOS, TIPO, REGUAS, NEUTRO, NOMES_COR, VB, S, CABECA: (92 - CHAO) * S, codigo, ler, doNome, sortear, hash, esfera, pessoa, assento, completo, folha, Boneco, semAcento };
})();
