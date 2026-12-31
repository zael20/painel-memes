// 🟩 Tirar fundo verde (ou de outra cor) de vídeo, direto no navegador.
// Usa ffmpeg.wasm (@ffmpeg/ffmpeg 0.12.15 em vendor/ffmpeg, MIT; núcleo @ffmpeg/core 0.12.10 do jsdelivr, ~32 MB, fica no cache).
// Lê MP4 (inclusive HEVC/H.265, que o Chrome muitas vezes não abre), WebM, MOV… e gera WebM VP8 com transparência (VP9 e Opus do ffmpeg.wasm derrubam a aba); o áudio vira um MP3 separado em arquivo.som.
import { FFmpeg } from './vendor/ffmpeg/index.js';

const CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/';
let ff = null, carregando = null, logs = [];

async function blobURL(url, tipo) {
  const b = await (await fetch(url)).blob();
  return URL.createObjectURL(new Blob([b], { type: tipo }));
}
async function ffmpeg(msg) {
  if (ff) return ff;
  if (!carregando) carregando = (async () => {
    msg('⏳ baixando o editor de vídeo (só na 1ª vez, ~32 MB)…');
    const f = new FFmpeg();
    f.on('log', ({ message }) => { logs.push(message); if (logs.length > 400) logs.shift(); });
    await f.load({ coreURL: await blobURL(CORE + 'ffmpeg-core.js', 'text/javascript'), wasmURL: await blobURL(CORE + 'ffmpeg-core.wasm', 'application/wasm') });
    ff = f; return f;
  })().catch(e => { carregando = null; throw e; });
  return carregando;
}
async function rodar(f, args) {
  logs = [];
  const r = await f.exec(args);
  return r;
}
const hex = c => '0x' + c.replace('#', '').toUpperCase();
const css = `
#vf{position:fixed;inset:0;background:#000c;z-index:210;display:flex;align-items:center;justify-content:center;padding:14px}
#vf .card{max-width:1000px;width:100%;max-height:95vh;overflow:auto}
#vf .duas{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#vf .q{background:repeating-conic-gradient(#1b1e28 0 25%,#2a2f3d 0 50%) 0 0/20px 20px;border-radius:8px;text-align:center;padding:4px;min-height:120px;display:flex;align-items:center;justify-content:center}
#vf .q img,#vf .q video{max-width:100%;max-height:38vh;display:block}
#vf #vfOrig{cursor:crosshair}
#vf .linha{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
#vf .barra{height:10px;background:#2a2f3d;border-radius:6px;overflow:hidden;margin-top:8px}
#vf .barra i{display:block;height:100%;width:0;background:#3fb950;transition:width .3s}
#vf label{font-size:14px}
#vf input[type=number]{width:64px}
@media (max-width:700px){#vf .duas{grid-template-columns:1fr}}`;
const html = `
<div class="card">
  <h2>🟩 Tirar o fundo do vídeo</h2>
  <p class="sub" id="vfMsg">Abrindo…</p>
  <div class="duas">
    <div><div class="sub">Original — <b>clique no fundo</b> para pegar a cor</div><div class="q"><img id="vfOrig" alt=""></div></div>
    <div><div class="sub">Como fica (xadrez = transparente)</div><div class="q" id="vfRes"><img id="vfPrev" alt=""></div></div>
  </div>
  <div class="linha"><span class="sub">ver o momento:</span><input id="vfT" type="range" min="0" max="10" step="0.1" value="1" style="flex:1"><span class="sub" id="vfTT">1,0 s</span></div>
  <div class="linha">
    <label>cor do fundo <input id="vfCor" type="color" value="#00ff00"></label>
    <label title="Mais = tira mais cor (se sobrar verde, aumente; se furar a pessoa, diminua)">força <input id="vfForca" type="range" min="0.03" max="0.45" step="0.01" value="0.14"></label>
    <label title="Borda mais macia">borda <input id="vfBorda" type="range" min="0" max="0.3" step="0.01" value="0.06"></label>
    <label title="Tira o reflexo verde da roupa e do cabelo"><input id="vfSpill" type="checkbox" checked> tirar reflexo verde</label>
  </div>
  <div class="linha">
    <label title="Apaga a marca d'água do canto de baixo à direita (Vidu, Kling…)"><input id="vfMarca" type="checkbox"> apagar marca d'água (canto ↘)</label>
    <label title="Corta faixas que não são fundo (ex.: parede branca na borda)">cortar esquerda <input id="vfCE" type="number" min="0" max="45" value="0">%</label>
    <label>direita <input id="vfCD" type="number" min="0" max="45" value="0">%</label>
    <label>tamanho <select id="vfLarg"><option value="640">pequeno (640)</option><option value="960" selected>médio (960)</option><option value="1280">grande (1280)</option></select></label>
  </div>
  <div class="linha">
    <label title="Depois de terminar, o vídeo para no último quadro e volta ao contrário (ex.: fecha a cortina, espera e abre de novo)"><input id="vfVolta" type="checkbox"> 🔁 no fim, esperar <input id="vfPausa" type="number" min="0" max="30" step="0.5" value="2"> s e voltar ao contrário</label>
  </div>
  <div class="linha" id="vfSomLinha">
    <label>🔊 som do vídeo <select id="vfSom">
      <option value="separar" selected>separar num arquivo de som (para escolher no alerta)</option>
      <option value="dentro">deixar o som dentro do vídeo</option>
      <option value="sem">sem som</option>
    </select></label>
    <span class="sub" id="vfSomInfo"></span>
  </div>
  <div class="barra"><i id="vfBar"></i></div>
  <div class="linha" style="justify-content:flex-end">
    <button id="vfCancelar">Cancelar</button>
    <button id="vfSem" title="Envia o vídeo como está, sem tirar o fundo">Enviar sem tirar o fundo</button>
    <button id="vfVer">👁 ver prévia</button>
    <button id="vfOk" class="pri">✅ Gerar sem fundo e usar</button>
  </div>
</div>`;

function filtros(o, w, h, comVolta) {
  const f = [];
  if (o.marca && w && h) {
    const lw = Math.round(w * 0.16), lh = Math.round(h * 0.075);
    f.push(`delogo=x=${w - lw - Math.round(w * 0.008)}:y=${h - lh - Math.round(h * 0.02)}:w=${lw}:h=${lh}`);
  }
  if ((o.ce || o.cd) && w) {
    const x = Math.round(w * o.ce / 100), cw = Math.round(w * (100 - o.ce - o.cd) / 100);
    f.push(`crop=${cw - (cw % 2)}:ih:${x}:0`);
  }
  f.push(`chromakey=${hex(o.cor)}:${o.forca}:${o.borda}`);
  if (o.spill) f.push('despill=type=' + (corDominante(o.cor) === 'b' ? 'blue' : 'green'));
  if (o.larg) f.push(`scale='min(${o.larg},iw)':-2`);
  f.push('format=yuva420p');
  return f.join(',');
}
function corDominante(c) { const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return b > g && b > r ? 'b' : 'g'; }

export async function abrirVideoFundo(arquivo) {
  if (!document.getElementById('vfCss')) { const s = document.createElement('style'); s.id = 'vfCss'; s.textContent = css; document.head.appendChild(s); }
  const box = document.createElement('div'); box.id = 'vf'; box.innerHTML = html; document.body.appendChild(box);
  const $ = id => box.querySelector('#' + id);
  const msg = t => { $('vfMsg').textContent = t; };
  const bar = p => { $('vfBar').style.width = Math.max(0, Math.min(100, p * 100)) + '%'; };
  let ocupado = false, w = 0, h = 0, dur = 0, temAudio = false, urls = [];
  const limpar = () => { if (box._prog && ff) ff.off('progress', box._prog); urls.forEach(u => URL.revokeObjectURL(u)); box.remove(); };
  const opcoes = () => ({ cor: $('vfCor').value, forca: $('vfForca').value, borda: $('vfBorda').value, spill: $('vfSpill').checked, marca: $('vfMarca').checked,
    ce: Number($('vfCE').value) || 0, cd: Number($('vfCD').value) || 0, larg: Number($('vfLarg').value), volta: $('vfVolta').checked, pausa: Math.max(0, Number($('vfPausa').value) || 0) });
  const botoes = on => box.querySelectorAll('button,input,select').forEach(b => { if (b.id !== 'vfCancelar') b.disabled = !on; });

  return new Promise(resolve => {
    const fim = v => { limpar(); resolve(v); };
    $('vfCancelar').onclick = () => { if (ocupado && ff) { try { ff.terminate(); } catch {} ff = null; carregando = null; } fim(null); };
    const separarSom = async base => {
      msg('⏳ separando o som do vídeo…');
      await rodar(f, ['-i', 'in', '-vn', '-c:a', 'libmp3lame', '-b:a', '160k', '-y', 'som.mp3']);
      const a = await f.readFile('som.mp3');
      if (!a || a.length < 1000) throw new Error('não consegui separar o som desse vídeo');
      return new File([a], base + ' (som).mp3', { type: 'audio/mpeg' });
    };
    const nomeBase = () => (arquivo.name || 'video').replace(/\.[^.]+$/, '');
    $('vfSem').onclick = async () => {
      if (ocupado) return;
      const modo = $('vfSom').value;
      if (!temAudio || modo === 'dentro') return fim('original');
      if (modo === 'sem') return fim({ original: true, semSom: true });
      ocupado = true; botoes(false);
      try { const som = await separarSom(nomeBase()); ocupado = false; fim({ original: true, som }); }
      catch (e) { ocupado = false; botoes(true); msg('❌ ' + (e.message || e)); }
    };
    let f;
    const quadro = async () => {
      const t = Math.min(Number($('vfT').value), Math.max(0, dur - 0.05));
      await rodar(f, ['-ss', String(t), '-i', 'in', '-frames:v', '1', '-y', 'o.png']);
      const d = await f.readFile('o.png'); const u = URL.createObjectURL(new Blob([d], { type: 'image/png' })); urls.push(u); $('vfOrig').src = u;
      return u;
    };
    const previa = async () => {
      if (ocupado) return; ocupado = true; botoes(false); msg('⏳ gerando a prévia…');
      try {
        await quadro();
        const t = Math.min(Number($('vfT').value), Math.max(0, dur - 0.05));
        await rodar(f, ['-ss', String(t), '-i', 'in', '-frames:v', '1', '-vf', filtros(opcoes(), w, h).replace('format=yuva420p', 'format=rgba'), '-y', 'p.png']);
        const d = await f.readFile('p.png'); const u = URL.createObjectURL(new Blob([d], { type: 'image/png' })); urls.push(u);
        $('vfRes').innerHTML = '<img id="vfPrev" alt="">'; $('vfPrev').src = u;
        msg('Sobrou verde? aumente a força. Furou a pessoa? diminua. Clique no fundo do original para pegar a cor certa.');
      } catch (e) { msg('❌ ' + (e.message || e)); }
      ocupado = false; botoes(true);
    };
    $('vfVer').onclick = previa;
    $('vfT').oninput = () => { $('vfTT').textContent = Number($('vfT').value).toFixed(1).replace('.', ',') + ' s'; };
    $('vfT').onchange = previa;
    $('vfOrig').onclick = ev => {
      const img = ev.target; if (!img.naturalWidth) return;
      const r = img.getBoundingClientRect(), c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const x = Math.round((ev.clientX - r.left) / r.width * c.width), y = Math.round((ev.clientY - r.top) / r.height * c.height);
      const p = g.getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data; let R = 0, G = 0, B = 0, n = p.length / 4;
      for (let i = 0; i < p.length; i += 4) { R += p[i]; G += p[i + 1]; B += p[i + 2]; }
      $('vfCor').value = '#' + [R, G, B].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('');
      previa();
    };
    $('vfOk').onclick = async () => {
      if (ocupado) return; ocupado = true; botoes(false);
      const modo = temAudio ? $('vfSom').value : 'sem';
      const o = opcoes(), dentro = modo === 'dentro' && !o.volta;   // com volta ao contrário o som não acompanha: vira arquivo separado
      const enc = ['-c:v', 'libvpx', '-pix_fmt', 'yuva420p', '-b:v', '3M', '-crf', '10', '-deadline', 'realtime', '-cpu-used', '8', '-auto-alt-ref', '0',
        ...(dentro ? ['-c:a', 'libvorbis', '-b:a', '128k'] : ['-an'])];   // Opus derruba a aba; Vorbis funciona
      try {
        const partes = o.volta ? 2 : 1; let parte = 0;
        const prog = ({ progress }) => bar((parte + Math.max(0, Math.min(1, progress))) / partes);
        f.on('progress', prog); box._prog = prog;
        msg(`⏳ tirando o fundo… (pode levar 1-3 min, não feche a página)`);
        await rodar(f, ['-i', 'in', '-vf', filtros(o, w, h), ...enc, '-y', 'a.webm']);
        let saida = 'a.webm';
        if (o.volta) {
          parte = 1; msg('⏳ montando a volta ao contrário…');
          await rodar(f, ['-c:v', 'libvpx', '-i', 'a.webm', '-vf', `reverse${o.pausa ? `,tpad=start_mode=clone:start_duration=${o.pausa}` : ''},format=yuva420p`, ...enc, '-y', 'b.webm']);
          await f.writeFile('l.txt', new TextEncoder().encode("file 'a.webm'\nfile 'b.webm'\n"));
          await rodar(f, ['-f', 'concat', '-safe', '0', '-i', 'l.txt', '-c', 'copy', '-y', 'ab.webm']);
          saida = 'ab.webm';
        }
        const d = await f.readFile(saida);
        if (!d || d.length < 1000) throw new Error('não saiu nada — veja se o vídeo abre normalmente');
        const base = (arquivo.name || 'video').replace(/\.[^.]+$/, '');
        const vid = new File([d], base + '.webm', { type: 'video/webm' });
        if (temAudio && (modo === 'separar' || (modo === 'dentro' && !dentro))) vid.som = await separarSom(base);
        bar(1); ocupado = false;
        fim(vid);
      } catch (e) {
        ocupado = false; botoes(true); bar(0);
        msg('❌ Não consegui: ' + (e.message || e) + (/memory|memória|OOM/i.test(String(e)) ? ' — vídeo grande demais: escolha tamanho pequeno ou corte o vídeo.' : ''));
      }
    };
    (async () => {
      botoes(false);
      try {
        f = await ffmpeg(msg);
        msg('⏳ lendo o vídeo…');
        await f.writeFile('in', new Uint8Array(await arquivo.arrayBuffer()));
        await rodar(f, ['-i', 'in', '-frames:v', '1', '-y', 'o.png']);
        const L = logs.join('\n');
        temAudio = /Stream #\S+.*Audio:/.test(L);
        const md = L.match(/Duration:\s*(\d+):(\d+):([\d.]+)/); if (md) dur = (+md[1]) * 3600 + (+md[2]) * 60 + parseFloat(md[3]);
        const ms = L.match(/Video:.*?\b(\d{2,5})x(\d{2,5})\b/); if (ms) { w = +ms[1]; h = +ms[2]; }
        if (!w) throw new Error('não consegui abrir esse vídeo');
        $('vfT').max = Math.max(0.1, dur - 0.1).toFixed(1); $('vfT').value = Math.min(1, dur / 2).toFixed(1); $('vfT').oninput();
        // cor automática: média dos 4 cantos de cima (onde quase sempre é fundo)
        const d = await f.readFile('o.png'); const u = URL.createObjectURL(new Blob([d], { type: 'image/png' })); urls.push(u);
        const img = new Image(); img.src = u; await img.decode();
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const pts = [[0.5, 0.03], [0.97, 0.05], [0.03, 0.05], [0.97, 0.5]].map(([a, b]) => g.getImageData(Math.round(a * c.width), Math.round(b * c.height), 1, 1).data);
        const verdes = pts.filter(p => p[1] > p[0] + 30 && p[1] > p[2] + 30), azuis = pts.filter(p => p[2] > p[0] + 30 && p[2] > p[1] + 30);
        const usar = verdes.length >= azuis.length ? verdes : azuis;
        if (usar.length) $('vfCor').value = '#' + [0, 1, 2].map(i => Math.round(usar.reduce((s, p) => s + p[i], 0) / usar.length).toString(16).padStart(2, '0')).join('');
        if (/vidu|kling|hailuo|pika|runway/i.test(arquivo.name || '')) $('vfMarca').checked = true;
        $('vfSomInfo').innerHTML = temAudio ? '✅ este vídeo tem som' : '<b style="color:#f85149">⚠️ este vídeo veio SEM som (o site de download tirou o áudio) — envie o som separado em 📁 Arquivos</b>';
        $('vfSom').disabled = false; if (!temAudio) { $('vfSom').value = 'sem'; }
        botoes(true); ocupado = false; if (!temAudio) $('vfSom').disabled = true;
        msg(`${w}x${h}, ${dur.toFixed(1).replace('.', ',')} s`);
        await previa();
        msg(`${w}x${h}, ${dur.toFixed(1).replace('.', ',')} s — confira a prévia. Clique no fundo do original para pegar a cor; sobrou verde → mais força.`);
      } catch (e) { msg('❌ ' + (e.message || e)); $('vfSem').disabled = false; }
    })();
  });
}
