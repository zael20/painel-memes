/* BONECO DA PLATEIA: usado pela plateia (plateia.html) e pela página do !avatar (avatar.html),
   para o boneco ficar igual nos dois lugares.

   Código do !look: 8 letras/números = 7 escolhas + 1 de conferência (pega erro de digitação).
   IMPORTANTE: só acrescente opções no FIM de cada lista. Mudar a ordem troca o boneco de quem já editou. */
(function () {
  'use strict';
  const CORES = { vermelho:'#e5484d', laranja:'#f2762e', amarelo:'#f5c518', verde:'#2fa866', ciano:'#22b8cf', azul:'#3b6cf6', roxo:'#8b5cf6', rosa:'#ec5fa3', branco:'#eef0f4', preto:'#2b2d36' };
  const NOMES_COR = Object.keys(CORES);
  const PELES = ['#ffdcc2', '#f3bf97', '#d99a6c', '#a86a43', '#74452b'];
  const CABELOS = ['#231a17', '#5a3620', '#a9682f', '#e3b659', '#c8452f', '#6d4bd8', '#2fb6a3'];
  const PUFES = ['#6d4bd8', '#22a6b8', '#ec5fa3', '#f2a531', '#3b6cf6'];
  // campo do look -> nomes das opções (a ordem dos campos é a ordem no código)
  const OPCOES = {
    pele: ['clara', 'média clara', 'média', 'escura', 'bem escura'],
    cabelo: ['curto', 'coque', 'dois coques', 'comprido', 'espetado'],
    tomCabelo: ['preto', 'castanho', 'castanho claro', 'loiro', 'ruivo', 'roxo', 'verde-água'],
    roupa: ['camiseta', 'listrada', 'moletom', 'jaqueta', 'jardineira'],
    cor: NOMES_COR,
    rosto: ['feliz', 'sorrisão', 'óculos', 'óculos escuros', 'língua de fora', 'bigode'],
    acessorio: ['nenhum', 'fone', 'gorro', 'orelhas de gato', 'coroa']
  };
  const CAMPOS = Object.keys(OPCOES);

  // ---------- código do !look ----------
  const digito = ns => ns.reduce((s, n, i) => s + (n + 1) * (i * 2 + 3), 7) % 36;
  function codigo(look) {
    const ns = CAMPOS.map(c => look[c]);
    return [...ns, digito(ns)].map(n => n.toString(36)).join('');
  }
  function ler(cod) {   // código inválido = null
    if (typeof cod !== 'string' || !/^[0-9a-z]{8}$/i.test(cod)) return null;
    const ns = [...cod].map(c => parseInt(c, 36)), conf = ns.pop();
    if (conf !== digito(ns)) return null;
    const look = {};
    for (let i = 0; i < CAMPOS.length; i++) { if (ns[i] >= OPCOES[CAMPOS[i]].length) return null; look[CAMPOS[i]] = ns[i]; }
    return look;
  }
  // quem não editou: boneco "aleatório", mas sempre o mesmo para cada nome
  function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function doNome(login) {
    const h = hash(login), h2 = hash(login + '#2');
    return { cor: h % NOMES_COR.length, pele: (h >>> 5) % PELES.length, tomCabelo: (h >>> 9) % CABELOS.length, cabelo: (h >>> 13) % OPCOES.cabelo.length,
             acessorio: (h >>> 17) % OPCOES.acessorio.length, roupa: h2 % OPCOES.roupa.length, rosto: (h2 >>> 8) % OPCOES.rosto.length };
  }

  // ---------- desenho ----------
  function tom(hex, f) { const n = parseInt(hex.slice(1), 16); const c = v => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16)},${c(n >> 8 & 255)},${c(n & 255)})`; }
  const elip = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 6.2832); g.fill(); };
  const caixa = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  function esfera(g, cor, x, y, r) { const q = g.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.15); q.addColorStop(0, tom(cor, 1.22)); q.addColorStop(.6, cor); q.addColorStop(1, tom(cor, .68)); return q; }

  function cabelo(g, l, frente) {
    const c = CABELOS[l.tomCabelo], y = -128;
    g.fillStyle = esfera(g, c, 0, y - 10, 42);
    // de costas cobre a cabeça toda; de frente só o alto
    if (frente) { g.beginPath(); g.arc(0, y - 2, 38, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(14, y - 24, 0, y - 15); g.quadraticCurveTo(-16, y - 26, -38, y - 3); g.fill(); }
    else elip(g, 0, y - 3, 38, 35);
    if (l.cabelo === 1) elip(g, 0, y - 42, 15, 14);
    if (l.cabelo === 2) { elip(g, -39, y - 6, 12, 15); elip(g, 39, y - 6, 12, 15); }
    if (l.cabelo === 3) { if (!frente) caixa(g, -33, y, 66, 62, 24); else { caixa(g, -41, y - 8, 14, 56, 7); caixa(g, 27, y - 8, 14, 56, 7); } }
    if (l.cabelo === 4) for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 13 - 9, y - 27); g.lineTo(i * 15, y - 56 + Math.abs(i) * 6); g.lineTo(i * 13 + 9, y - 27); g.fill(); }
  }
  function acessorio(g, l, frente) {
    const y = -128, c = CORES[NOMES_COR[l.cor]];
    if (l.acessorio === 1) {
      g.strokeStyle = '#f4f5f8'; g.lineWidth = 7; g.beginPath(); g.arc(0, y - 2, 42, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = tom(c, .85); caixa(g, -49, y - 13, 15, 29, 7); caixa(g, 34, y - 13, 15, 29, 7);
    } else if (l.acessorio === 2) {
      g.fillStyle = esfera(g, c, 0, y - 22, 44); g.beginPath(); g.arc(0, y - 10, 40, Math.PI, 0); g.fill();
      g.fillStyle = tom(c, .7); caixa(g, -42, y - 18, 84, 13, 6); g.fillStyle = '#fff'; elip(g, 0, y - 52, 10, 10);
    } else if (l.acessorio === 3) {
      for (const d of [-1, 1]) {
        g.fillStyle = tom(c, .8); g.beginPath(); g.moveTo(d * 34, y - 18); g.lineTo(d * 33, y - 56); g.lineTo(d * 8, y - 35); g.fill();
        if (frente) { g.fillStyle = '#ffb3cf'; g.beginPath(); g.moveTo(d * 29, y - 27); g.lineTo(d * 29, y - 46); g.lineTo(d * 16, y - 34); g.fill(); }
      }
    } else if (l.acessorio === 4) {
      g.fillStyle = '#ffc93c'; g.beginPath(); g.moveTo(-25, y - 30); g.lineTo(-29, y - 58); g.lineTo(-12, y - 44); g.lineTo(0, y - 64); g.lineTo(12, y - 44); g.lineTo(29, y - 58); g.lineTo(25, y - 30); g.fill();
    }
  }
  function corpo(g, l, frente) {
    const cor = CORES[NOMES_COR[l.cor]];
    const q = g.createLinearGradient(-32, 0, 32, 0); q.addColorStop(0, tom(cor, 1.1)); q.addColorStop(.55, cor); q.addColorStop(1, tom(cor, .72));
    g.fillStyle = q; caixa(g, -32, -98, 64, 62, 25);
    if (l.roupa === 0) return;
    g.save(); g.beginPath(); g.roundRect(-32, -98, 64, 62, 25); g.clip();
    const claro = l.cor === 8 ? '#aab1c2' : '#ffffff';   // detalhe que aparece também na roupa branca
    if (l.roupa === 1) { g.fillStyle = claro; g.globalAlpha *= .8; for (const y of [-84, -68, -52]) g.fillRect(-32, y, 64, 7); }
    else if (l.roupa === 2) {
      g.fillStyle = tom(cor, .6);
      if (frente) { caixa(g, -17, -60, 34, 17, 7); g.fillStyle = claro; g.fillRect(-9, -88, 3, 17); g.fillRect(6, -88, 3, 17); }
      else elip(g, 0, -86, 24, 19);
    } else if (l.roupa === 3) {
      g.fillStyle = claro; if (frente) g.fillRect(-2, -98, 4, 62); else { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.5708, r = i % 2 ? 6 : 14; g.lineTo(Math.cos(a) * r, -66 + Math.sin(a) * r); } g.fill(); }
      g.fillStyle = tom(cor, .55); g.fillRect(-32, -46, 64, 10);
    } else if (l.roupa === 4) {
      g.fillStyle = '#3f5f9e'; g.fillRect(-32, -62, 64, 26);
      if (frente) { caixa(g, -17, -80, 34, 30, 5); g.fillRect(-19, -98, 7, 24); g.fillRect(12, -98, 7, 24); g.fillStyle = '#ffd34d'; elip(g, -15, -76, 3, 3); elip(g, 15, -76, 3, 3); }
      else { g.strokeStyle = '#3f5f9e'; g.lineWidth = 7; g.beginPath(); g.moveTo(-20, -98); g.lineTo(18, -58); g.moveTo(20, -98); g.lineTo(-18, -58); g.stroke(); }
    }
    g.restore();
  }
  function rosto(g, l, o) {
    const r = l.rosto;
    g.fillStyle = '#26222b';
    if (o.fechado) { caixa(g, -19, -121, 12, 4, 2); caixa(g, 7, -121, 12, 4, 2); }
    else { elip(g, -13, -119, 5.5, 7.5); elip(g, 13, -119, 5.5, 7.5); g.fillStyle = '#fff'; elip(g, -11.5, -122, 2, 2.4); elip(g, 14.5, -122, 2, 2.4); }
    g.fillStyle = 'rgba(240,110,120,.38)'; elip(g, -22, -108, 6, 4); elip(g, 22, -108, 6, 4);
    const abre = o.fala ? 3 + o.fala * 5 : 3;
    g.fillStyle = '#8b3440';
    if (r === 1) { g.beginPath(); g.moveTo(-12, -109); g.quadraticCurveTo(0, -107, 12, -109); g.quadraticCurveTo(9, -96 + abre * .6, 0, -96 + abre * .6); g.quadraticCurveTo(-9, -96 + abre * .6, -12, -109); g.fill(); g.fillStyle = '#fff'; caixa(g, -8, -108, 16, 4, 2); }
    else {
      elip(g, 0, -105, 6.5, abre);
      if (r === 4) { g.fillStyle = '#ff7f96'; caixa(g, -5, -105, 10, 9 + abre * .5, 5); }
      if (r === 5) { g.fillStyle = '#3a2a22'; elip(g, -7, -110, 9, 3.6, -.25); elip(g, 7, -110, 9, 3.6, .25); }
    }
    if (r === 2) { g.strokeStyle = '#26222b'; g.lineWidth = 3; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 13, -119, 11, 0, 6.2832); g.stroke(); } g.beginPath(); g.moveTo(-3, -120); g.lineTo(3, -120); g.stroke(); }
    if (r === 3) { g.fillStyle = '#15161d'; caixa(g, -26, -127, 23, 15, 6); caixa(g, 3, -127, 23, 15, 6); g.fillRect(-4, -124, 8, 3); g.fillStyle = 'rgba(255,255,255,.35)'; caixa(g, -22, -124, 8, 3, 1.5); caixa(g, 7, -124, 8, 3, 1.5); }
  }
  function pufe(g, i) { g.fillStyle = esfera(g, PUFES[i % PUFES.length], 0, -26, 66); elip(g, 0, -24, 66, 38); }
  /* Desenha o boneco com os pés em (0,0). Opções: frente, sobe (0..1, braço que joga), resp (respiração em px),
     fechado (olhos), fala (0..1, boca). Quem quiser desenhar por cima da cabeça passa "naCabeca". */
  function desenhar(g, l, o = {}) {
    const pele = PELES[l.pele], cor = CORES[NOMES_COR[l.cor]], sobe = o.sobe || 0, claro = l.cor === 8 ? '#aab1c2' : '#eef0f4';
    g.save();
    g.lineCap = 'round'; g.lineWidth = 17; g.strokeStyle = l.roupa === 3 ? claro : tom(cor, .82);
    for (const d of [-1, 1]) {
      const s = d === 1 ? sobe : 0, mx = d * (40 + s * 8), my = -52 - s * 82;
      g.beginPath(); g.moveTo(d * 25, -80); g.quadraticCurveTo(d * 45, -72 - s * 28, mx, my); g.stroke();
      g.fillStyle = pele; elip(g, mx, my, 9, 9);
    }
    corpo(g, l, o.frente);
    if (o.frente) { g.fillStyle = l.roupa === 4 ? '#3f5f9e' : '#343849'; caixa(g, -29, -46, 25, 30, 11); caixa(g, 4, -46, 25, 30, 11); g.fillStyle = '#f4f5f8'; elip(g, -17, -14, 15, 9); elip(g, 17, -14, 15, 9); }
    g.translate(0, o.resp || 0);
    g.fillStyle = esfera(g, pele, 0, -126, 38); elip(g, 0, -124, 36, 35);
    g.fillStyle = pele; elip(g, -36, -121, 7, 9); elip(g, 36, -121, 7, 9);
    if (o.frente) rosto(g, l, o);
    cabelo(g, l, o.frente); acessorio(g, l, o.frente);
    if (o.naCabeca) o.naCabeca();
    g.restore();
  }
  window.AVATAR = { CORES, NOMES_COR, PELES, CABELOS, OPCOES, CAMPOS, codigo, ler, doNome, hash, tom, esfera, pufe, desenhar };
})();
