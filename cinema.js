/* CINEMA: a introdução da live. Um telão com vídeo e a plateia ampliada, sentada de frente para ele.
   Fica dentro do plateia.html. Quando a introdução acaba, a cortina fecha, a plateia volta para o lugar de sempre e a cortina abre na live. */
(function () {
  'use strict';
  const LAMPS = 46, TELA = { x: 440, y: 78, w: 1040, h: 585 };
  const css = `
    #sala { position:absolute; inset:0; overflow:hidden; visibility:hidden; }
    #sala.on { visibility:visible; }
    #sala .fundo { position:absolute; inset:0; background:
      radial-gradient(900px 420px at 960px 700px, #7a3fe055, transparent 70%),
      radial-gradient(1200px 700px at 960px 330px, #5b2fc0 0, #35197d 45%, #1a0c45 100%); }
    #sala .parede { position:absolute; left:0; right:0; top:0; height:742px; background:repeating-linear-gradient(90deg, #ffffff08 0 2px, transparent 2px 120px); }
    #sala .chao { position:absolute; left:0; right:0; top:742px; bottom:0; background:radial-gradient(1100px 300px at 960px 0, #6b38d6 0, #2c1569 60%, #170a3d 100%); }
    #sala .palco { position:absolute; left:300px; width:1320px; top:716px; height:58px; border-radius:14px 14px 8px 8px; background:linear-gradient(#5a2fc2, #2b1566); box-shadow:0 14px 34px #0008; }
    #sala .palco::before { content:''; position:absolute; left:0; right:0; top:0; height:9px; border-radius:14px 14px 0 0; background:linear-gradient(90deg, #ffb52e, #ffe08a 50%, #ffb52e); }
    #sala .telao { position:absolute; left:${TELA.x - 30}px; top:${TELA.y - 30}px; width:${TELA.w + 60}px; height:${TELA.h + 60}px; border-radius:26px; background:linear-gradient(#3a1a86, #220e58); box-shadow:0 0 0 4px #ffcf33, 0 0 90px #a56bff88, 0 26px 60px #0009; }
    #sala video, #sala .espera { position:absolute; left:30px; top:30px; width:${TELA.w}px; height:${TELA.h}px; border-radius:6px; background:#08040f; object-fit:cover; }
    #sala .espera { display:grid; place-items:center; color:#ffe9b0; font:700 64px "Segoe UI",Arial,sans-serif; background:radial-gradient(circle, #43208f, #160a38); }
    #sala .luz { position:absolute; width:14px; height:14px; margin:-7px; border-radius:50%; background:#fff3c4; box-shadow:0 0 12px 3px #ffc94d; animation:pisca 1.2s infinite steps(1); }
    @keyframes pisca { 0%,49% { opacity:1; } 50%,100% { opacity:.28; } }
    #sala .lateral { position:absolute; top:-20px; width:300px; height:800px; }
    #sala .lateral.e { left:-24px; border-radius:0 0 220px 0; } #sala .lateral.d { right:-24px; border-radius:0 0 0 220px; transform:scaleX(-1); border-radius:0 0 220px 0; }
    .pano { background:repeating-linear-gradient(90deg, #6e1238 0, #c22a5e 22px, #e8467c 34px, #b12453 48px, #6e1238 74px); box-shadow:inset 0 -60px 80px #3a062066, 0 0 40px #0009; }
    #sala .sanefa { position:absolute; left:-10px; right:-10px; top:-34px; height:78px; border-radius:0 0 40px 40px; }
    #cortina { position:absolute; inset:0; overflow:hidden; visibility:hidden; }
    #cortina i { position:absolute; top:0; bottom:0; width:51%; transition:transform 1.15s cubic-bezier(.55,.05,.3,1); }
    #cortina i::after { content:''; position:absolute; left:0; right:0; bottom:0; height:26px; background:linear-gradient(#ffd766, #c98412); }
    #cortina i:first-child { left:0; transform:translateX(-104%); } #cortina i:last-child { right:0; transform:translateX(104%); }
    #cortina.fechada i { transform:none; } #cortina.vista { visibility:visible; } #cortina.ja i { transition:none; }`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const el = (c, pai, tag = 'div') => { const d = document.createElement(tag); d.className = c; pai.append(d); return d; };
  const sala = document.createElement('div'), cortina = document.createElement('div'); sala.id = 'sala'; cortina.id = 'cortina';
  let telao, espera, video = null, fade = 0;
  function montar() {
    if (telao) return; for (const c of ['fundo', 'parede', 'chao', 'palco', 'lateral pano e', 'lateral pano d']) el(c, sala);
    telao = el('telao', sala); espera = el('espera', telao); espera.textContent = 'Já vai começar'; el('sanefa pano', sala);
    const W = TELA.w + 60, H = TELA.h + 60, P = 2 * (W + H); for (let i = 0; i < LAMPS; i++) { let d = i / LAMPS * P, x, y; if (d < W) { x = d; y = 0; } else if (d < W + H) { x = W; y = d - W; } else if (d < 2 * W + H) { x = 2 * W + H - d; y = H; } else { x = 0; y = P - d; } const m = 15, l = el('luz', telao); l.style.left = Math.min(W - m, Math.max(m, x)) + 'px'; l.style.top = Math.min(H - m, Math.max(m, y)) + 'px'; l.style.animationDelay = i % 2 ? '-.6s' : '0s'; }
    cortina.className = 'ja'; el('pano', cortina, 'i'); el('pano', cortina, 'i');
  }
  const pausa = ms => new Promise(r => setTimeout(r, ms)); let vez = 0;
  function tocar(o, fim) {
    parar(); if (!o.video) return; const v = video = document.createElement('video'); v.src = o.video; v.loop = !!o.repetir; v.playsInline = true; v.volume = Math.pow(Math.min(100, Math.max(0, o.volume ?? 70)) / 100, 2);
    v.onended = () => { if (v === video) fim(); }; v.onerror = () => { if (v === video) { video = null; v.remove(); } }; espera.after(v);
    v.play().catch(() => { v.muted = true; return v.play(); }).catch(() => {});   // navegador comum não deixa tocar com som sozinho; o OBS deixa
  }
  function parar() { clearInterval(fade); if (video) { const v = video; video = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } }
  function baixar() { const v = video; if (!v) return; const a = v.volume, t0 = Date.now(); clearInterval(fade); fade = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / 1100); v.volume = a * (1 - k); if (k === 1) clearInterval(fade); }, 50); }
  /* lugares do cinema: quatro fileiras, as do fundo menores. peso = quem chega primeiro senta no meio */
  const FILAS = [[9, 1066, .9, 206], [10, 984, .78, 178], [11, 912, .68, 154], [12, 850, .6, 134]];
  const lugares = () => FILAS.flatMap(([n, y, s, passo], f) => Array.from({ length: n }, (_, i) => { const u = (i - (n - 1) / 2) * passo; return { x: 960 + u, y: y - (u / 960) ** 2 * 16, s, fila: f, peso: Math.abs(u) / 620 + [.35, 0, .12, .5][f] }; }));
  window.CINEMA = {
    lugares, sala, cortina, TELA,
    async abrir(o, aoTrocar, fim) { const eu = ++vez; montar(); cortina.className = 'vista'; void cortina.offsetWidth; cortina.className = 'vista fechada'; await pausa(1250); if (eu !== vez) return; sala.className = 'on'; aoTrocar(true); await pausa(700); if (eu !== vez) return; cortina.className = 'vista'; tocar(o, fim); await pausa(1200); if (eu === vez) cortina.className = ''; },
    async fechar(aoTrocar) { const eu = ++vez; montar(); baixar(); cortina.className = 'vista'; void cortina.offsetWidth; cortina.className = 'vista fechada'; await pausa(1250); if (eu !== vez) return; parar(); sala.className = ''; aoTrocar(false); await pausa(1350); if (eu !== vez) return; cortina.className = 'vista'; await pausa(1200); if (eu === vez) cortina.className = ''; },
    ja(o, fim) { ++vez; montar(); sala.className = 'on'; tocar(o, fim); }, volume(x) { if (video) video.volume = Math.pow(x / 100, 2); }, get tocando() { return video; }
  };
})();
