// avatar-foto.js — "Usar minha foto": lê o rosto da foto e monta o boneco parecido. Usado só pelo avatar.html.
// IA: MediaPipe (grátis, roda no navegador). A foto NUNCA sai do aparelho: nada é enviado nem guardado.
const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', M = 'https://storage.googleapis.com/mediapipe-models/';
const B = window.AV3, { rgb, lim, mix } = B, O = B.OPCOES, NOME = (c, n) => O[c].findIndex(o => o.n === n);
let ia = null;
export function carregar() {
  if (!ia) ia = (async () => {
    const { FaceLandmarker, ImageSegmenter, FilesetResolver } = await import(V + '/vision_bundle.mjs'), fs = await FilesetResolver.forVisionTasks(V + '/wasm');
    const [rosto, partes] = await Promise.all([
      FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: M + 'face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 4, outputFaceBlendshapes: true, minFaceDetectionConfidence: .4 }),
      ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: M + 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false }).catch(() => null)   // sem as partes ainda dá para fazer o rosto
    ]);
    return { rosto, partes };
  })().catch(e => { ia = null; throw e; });
  return ia;
}

const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const luz3 = c => .3 * c[0] + .59 * c[1] + .11 * c[2];
const mediana = v => v.length ? v.sort((a, b) => a - b)[v.length >> 1] : 0;
// cor em um espaço parecido com o olho humano (OKLab), para achar a cor mais próxima da lista
const lab = ([r, g, b]) => { const f = x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; r = f(r); g = f(g); b = f(b); const l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b); return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s]; };
// como cada cor da lista fica no boneco pronto, já com a luz (medido no próprio boneco; refazer se mudar a luz ou as cores)
const VISTA = {
  pele: 'f5e7e2 f6dfc3 f4d3b3 f5c7b5 f1c299 eeb479 e8a47c e09162 d98b60 c46e48 a9644f 935e51 71504d 5f4a4a',
  corRoupa: 'ce3c46 d86123 d8a400 268e5b 0b9bba 375cdf 7d4edf d34e93 d0c7d7 33323c 7b7a92 7d4f3b c2a28c 802944 2f3768 ac91dd e098bb 8fb320 c7890d aba7bf e2685d dfac90 ddcabb a5740c 6e6d33 29513c 8dc5b0 00a89d 89aee2 2543e6 4934a6 9e3fda c91d7e a3482f 484758 a21c26',
  corCabelo: '60595f 715e63 8f6665 bd725d df5b52 cc9368 eabf73 eedfd1 afa9ba ebe6ef e75666 f48cc9 986af0 618ff3 4dc2bd 65b770 f49950 d4aff5 a0d8f7 afe6d7 f98f86 f6caae 97566b dd9a60 c0685a 706f80 5b6090 bc61f3 ee51a5 f6d942 b6dd57 d6d3e5 7d5f5d f6cde7 576bfc fa5657'
};
for (const c in VISTA) VISTA[c] = VISTA[c].split(' '); VISTA.corAcessorio = VISTA.corRoupa;
const hexLab = h => lab([0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
const perto = (campo, c, quais, multa = () => 0) => { let m = 1e9, r = 0; const p = lab(c), pb = cinza ? .1 : 1; for (const i of quais) { const q = hexLab(VISTA[campo] ? VISTA[campo][i] : O[campo][i].cor.slice(1)), d = Math.hypot((p[0] - q[0]) * 1.1, (p[1] - q[1]) * 1.6 * pb, (p[2] - q[2]) * 1.6 * pb) + multa(i); if (d < m) { m = d; r = i; } } return r; };
let cinza = false;   // foto em preto e branco: compara quase só o claro e escuro
const ate = n => Array.from({ length: n }, (_, i) => i);

const LADO = 512;
// acha o rosto maior e devolve um recorte quadrado, com o rosto em pé e no meio
function recorte(rosto, img) {
  const W = img.naturalWidth || img.videoWidth || img.width, H = img.naturalHeight || img.videoHeight || img.height;
  const tenta = (x, y, w, h) => { const k = Math.min(1, 1024 / Math.max(w, h)), c = tela(Math.round(w * k), Math.round(h * k)); c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, c.width, c.height); const fs = rosto.detect(c).faceLandmarks; if (!fs.length) return null; const p = fs.map(f => f.map(q => [x + q.x * w, y + q.y * h])); return p.sort((a, b) => alt(b) - alt(a))[0]; };
  const alt = f => Math.hypot(f[10][0] - f[152][0], f[10][1] - f[152][1]);
  let f = tenta(0, 0, W, H); if (!f) for (const [x, y] of [[.2, 0], [0, 0], [.4, 0], [.2, .3]]) if (f = tenta(W * x, H * y, W * .6, Math.min(H * .6, W * .6))) break;   // rosto pequeno: procura por pedaços
  if (!f) return null;
  const a = Math.atan2(f[263][1] - f[33][1], f[263][0] - f[33][0]), h = alt(f), cx = (f[10][0] + f[152][0]) / 2, cy = (f[10][1] + f[152][1]) / 2, k = LADO / (h * 2.7);
  const c = tela(LADO, LADO), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, LADO, LADO); g.imageSmoothingQuality = 'high'; g.translate(LADO / 2, LADO * .46); g.rotate(-a); g.scale(k, k); g.drawImage(img, -cx, -cy); return { c, pixels: h };
}

export async function medir(img) {
  const { rosto, partes } = await carregar(), rec = recorte(rosto, img); if (!rec) return null; const c = rec.c, r = rosto.detect(c); if (!r.faceLandmarks.length) return null;
  const P = r.faceLandmarks[0].map(p => [p.x * LADO, p.y * LADO, p.z * LADO]), D = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]), bs = Object.fromEntries((r.faceBlendshapes[0]?.categories || []).map(b => [b.categoryName, b.score]));
  const px = c.getContext('2d').getImageData(0, 0, LADO, LADO).data; let mapa = null;
  if (partes) { const s = partes.segment(c), m = s.categoryMask; if (m) { const w = m.width, h = m.height, a = m.getAsUint8Array(); const fora = (x, y) => { const i = (Math.round(lim(y, 0, LADO - 3)) * LADO + Math.round(lim(x, 0, LADO - 3))) * 4; return [i, i + 8, i + LADO * 8].every(j => px[j] === 128 && px[j + 1] === 128 && px[j + 2] === 128); };   // fora da foto (o recorte é completado com cinza)
    mapa = (x, y) => x < 0 || y < 0 || x >= LADO || y >= LADO || fora(x, y) ? 0 : a[Math.floor(y / LADO * h) * w + Math.floor(x / LADO * w)]; } s.close(); }
  const cor = (x, y) => { const i = (Math.round(lim(y, 0, LADO - 1)) * LADO + Math.round(lim(x, 0, LADO - 1))) * 4; return [px[i], px[i + 1], px[i + 2]]; }, luz = c => .3 * c[0] + .59 * c[1] + .11 * c[2];
  const media = v => v.length ? [0, 1, 2].map(k => mediana(v.map(c => c[k]))) : null;
  const caixa = (x, y, r, se = () => true) => { const v = []; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) if (se(x + i, y + j)) v.push(cor(x + i, y + j)); return v; };
  const Hf = D(10, 152), Wf = D(234, 454), u = Wf / 10;   // u = um décimo da largura do rosto
  // pele: bochechas, testa e nariz (o meio da claridade: nem brilho, nem sombra)
  const claras = [50, 280, 101, 330, 36, 266, 151, 69, 299, 9].flatMap(i => caixa(P[i][0], P[i][1], Math.round(u * .5), (x, y) => !mapa || mapa(x, y) === 3)); claras.sort((a, b) => luz(a) - luz(b));
  const pele = media(claras.slice(claras.length * .25 | 0, claras.length * .7 | 0)) || cor(P[4][0], P[4][1]), luzPele = luz(pele);
  const m = { Hf, Wf, u, pele, luzPele, pixels: rec.pixels, bs };
  m.prop = Wf / Hf; m.mand = D(172, 397) / Wf; m.queixo = D(17, 152) / Hf; m.pontaQ = D(149, 378) / Wf; m.testa = D(10, 9) / Hf; m.topo = D(54, 284) / Wf;
  m.olhoL = (D(33, 133) + D(263, 362)) / 2 / Wf; m.olhoA = (D(159, 145) + D(386, 374)) / 2 / ((D(33, 133) + D(263, 362)) / 2); m.olhoD = D(133, 362) / Wf; m.olhoY = ((P[159][1] + P[145][1] + P[386][1] + P[374][1]) / 4 - P[10][1]) / (P[152][1] - P[10][1]);
  m.olhoG = Math.atan2(P[133][1] - P[33][1], P[133][0] - P[33][0]) + Math.atan2(P[362][1] - P[263][1], P[263][0] - P[362][0]);
  m.sobA = ((D(105, 52) + D(334, 282)) / 2) / Wf; m.sobY = (D(105, 159) + D(334, 386)) / 2 / Hf; const arco = (a, b, c) => (P[b][1] - (P[a][1] + P[c][1]) / 2) / Wf; m.sobArco = -(arco(70, 105, 107) + arco(300, 334, 336)) / 2; m.sobG = (P[107][1] - P[70][1] + P[336][1] - P[300][1]) / 2 / Wf;
  m.narL = D(129, 358) / Wf; m.narC = D(168, 2) / Hf; m.narY = (P[2][1] - P[10][1]) / (P[152][1] - P[10][1]);
  m.bocL = D(61, 291) / Wf; m.labio = (D(0, 13) + D(14, 17)) / Wf; m.bocAberta = D(13, 14) / Wf; m.bocY = ((P[13][1] + P[14][1]) / 2 - P[10][1]) / (P[152][1] - P[10][1]); m.sorri = ((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) / 2;
  m.corLabio = media([[0, 13], [14, 17]].flatMap(([a, b]) => caixa((P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2, 2)));
  // olhos: anel da íris, sem o brilho e sem a pupila
  m.iris = media([468, 473].flatMap(i => { const r = Math.hypot(P[i + 1][0] - P[i + 3][0], P[i + 1][1] - P[i + 3][1]) / 2, v = []; for (let a = -40; a <= 40; a += 10) for (const s of [0, 180]) for (const k of [.55, .7, .8]) v.push(cor(P[i][0] + Math.cos((a + s) / 57.3) * r * k, P[i][1] + Math.sin((a + s) / 57.3) * r * k)); return v; }).sort((a, b) => luz(a) - luz(b)).slice(8, -30));
  // branco dos olhos: diz quanta luz havia na foto. Sem isso, pele clara no escuro pareceria pele escura
  const dentro = [[33, 159, 133, 145], [362, 386, 263, 374]].flatMap(([a, c, b, d]) => { const v = [], cx = (P[a][0] + P[b][0]) / 2, cy = (P[c][1] + P[d][1]) / 2, rx = Math.abs(P[b][0] - P[a][0]) / 2, ry = Math.abs(P[d][1] - P[c][1]) / 2; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 < .8) v.push(luz(cor(cx + x, cy + y))); return v; }).sort((a, b) => a - b); m.branco = dentro[dentro.length * .9 | 0] || 200; m.claridade = m.luzPele / m.branco;
  m.corSobr = media([52, 105, 282, 334, 53, 283].flatMap(i => caixa(P[i][0], P[i][1] + 1, 2)).sort((a, b) => luz(a) - luz(b)).slice(0, 26));
  // óculos: linha escura (ou clara) atravessando o nariz entre os olhos, e aro embaixo dos olhos
  const contraste = (x0, y0, x1, y1) => { const v = ate(25).map(i => luz(cor(mix(x0, x1, i / 24), mix(y0, y1, i / 24)))), b = mediana([...v]); return Math.max(...v.map(l => Math.abs(l - b))) / Math.max(30, b); };
  m.ponte = mediana([-3, -1.5, 0, 1.5, 3].map(d => contraste(P[168][0] + d, P[168][1] - u * .5, P[6][0] + d, P[195][1]))); m.aro = mediana([[111, 1], [117, 1], [118, 1], [340, 1], [346, 1], [347, 1]].map(([i]) => contraste(P[i][0], P[i][1] - u * .9, P[i][0], P[i][1] + u * .9)));
  m.lente = media([[159, 145], [386, 374]].flatMap(([a, b]) => caixa((P[a][0] + P[b][0]) / 2, P[b][1] + u * .45, 3)));
  // barba: pele mais escura que a bochecha no bigode, no queixo e na mandíbula
  const pelo = (ids, r = .3) => { const t = media(ids.flatMap(i => caixa(P[i][0], P[i][1], Math.max(2, Math.round(u * r))))); return 1 - luz(t) / luzPele; };
  const meio = (a, b, k = .5) => { P.push([mix(P[a][0], P[b][0], k), mix(P[a][1], P[b][1], k), 0]); return P.length - 1; };
  m.bigode = pelo([meio(2, 0), meio(167, 165), meio(393, 391)], .22); m.cavanha = pelo([meio(17, 152, .45), meio(17, 152, .7)], .3); m.lados = pelo([meio(58, 61, .28), meio(288, 291, .28), meio(172, 61, .35), meio(397, 291, .35)], .35); m.mandib = pelo([meio(136, 61, .25), meio(365, 291, .25), meio(150, 17, .3), meio(379, 17, .3)], .3);
  if (mapa) {
    const cx = (P[10][0] + P[152][0]) / 2, y0 = P[10][1], yq = P[152][1], h = yq - y0, conta = (x0, y0, x1, y1, q) => { let n = 0, t = 0; for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) { t++; if (mapa(x, y) === q) n++; } return t ? n / t : 0; };
    const cab = []; let cimaY = 1e9, embaixo = 0; const lin = {};
    for (let y = 0; y < LADO; y += 2) { let e = 0, d = 0, n = 0; for (let x = 0; x < LADO; x += 2) if (mapa(x, y) === 1) { n++; if (cab.length < 9000) cab.push(cor(x, y)); if (x < cx) e = Math.max(e, cx - x); else d = Math.max(d, x - cx); } if (n > 3) { cimaY = Math.min(cimaY, y); embaixo = y; } lin[y] = [e, d, n * 2]; }
    const larg = y => { y = Math.round(y / 2) * 2; return lin[y] ? (lin[y][0] + lin[y][1]) / Wf : 0; };
    cab.sort((a, b) => luz(a) - luz(b)); m.cabelo = cab.length > 60 ? media(cab.slice(cab.length * .55 | 0, cab.length * .93 | 0)) : null; m.areaCab = cab.length * 4 / (Wf * h);
    m.altoCab = (y0 - cimaY) / h; m.larguraTopo = larg(y0); m.larguraOlho = larg(P[168][1]); m.larguraQueixo = larg(yq - 2);
    // comprimento: até onde o cabelo desce dos lados do rosto (0 = olhos, 1 = queixo)
    const desce = s => { let ult = P[168][1]; for (let y = P[168][1]; y < LADO; y += 3) { const a = s < 0 ? P[234][0] : P[454][0]; if (conta(Math.min(a, a + s * u * 3.2), y, Math.max(a, a + s * u * 3.2), y + 3, 1) > .12) ult = y; else if (y - ult > h * .12) break; } return (ult - P[168][1]) / (yq - P[168][1]); };
    m.desce = [desce(-1), desce(1)]; m.testaCab = conta(P[54][0], mix(y0, P[9][1], .15), P[284][0], mix(y0, P[9][1], .7), 1); m.testaPele = conta(P[103][0], y0 - h * .1, P[332][0], y0 + 2, 3); m.ladosCab = (conta(P[234][0] - u * 1.2, P[54][1], P[234][0] + u * .4, P[234][1], 1) + conta(P[454][0] - u * .4, P[54][1], P[454][0] + u * 1.2, P[454][1], 1)) / 2; m.topoCab = conta(cx - u * 2.5, y0 - h * .3, cx + u * 2.5, y0 - h * .06, 1);
    // linha da franja: em 7 colunas da testa, até onde o cabelo desce (0 = alto da testa, 1 = sobrancelha)
    const ys = P[9][1]; m.franja = ate(7).map(i => { const x = mix(P[54][0], P[284][0], (i + .5) / 7); let n = 0, t = 0; for (let y = y0; y < ys + u; y += 2) { t++; if (mapa(x, y) === 1 || mapa(x - 3, y) === 1) n = t; } return n * 2 / (ys - y0); });
    // cor de cima e das pontas: serve para achar luzes, mechas e pontas claras
    const corCab = (a, b) => { const v = []; for (let y = a; y < b; y += 4) for (let x = 0; x < LADO; x += 4) if (mapa(x, y) === 1) v.push(cor(x, y)); v.sort((a, b) => luz(a) - luz(b)); return v.length > 40 ? media(v.slice(v.length * .4 | 0, v.length * .92 | 0)) : null; };
    m.corRaiz = corCab(0, y0); m.corPonta = corCab(yq, LADO);
    let borda = LADO; for (let y = yq | 0; y < LADO - 3; y += 2) { const i = (y * LADO + Math.round(cx)) * 4; if (px[i] === 128 && px[i + 1] === 128 && px[i + 2] === 128 && px[i + LADO * 16] === 128) { borda = y; break; } } m.cortado = borda < yq + h * .75; m.ateBorda = Math.max(...m.desce) > (borda - P[168][1]) / (yq - P[168][1]) - .14;   // a foto acaba logo abaixo do queixo
    m.barbaBaixo = conta(cx - u * 2, yq + h * .02, cx + u * 2, yq + h * .3, 1);   // barba comprida, abaixo do queixo
    // decote, ombro de fora e gola
    const pescoco = P[152][1] + h * .06; let dec = 0; for (let y = pescoco; y < LADO; y += 3) if ([2, 3].includes(mapa(cx, y))) dec = y - pescoco; m.decote = dec / h; m.ombro = conta(cx - Wf * 1.15, yq + h * .55, cx + Wf * 1.15, LADO - 4, 2);
    const panoEm = (a, b) => { const v = []; for (let y = yq + h * .5; y < LADO; y += 5) for (let x = cx + a * Wf; x < cx + b * Wf; x += 5) if (mapa(x, y) === 4) v.push(cor(x, y)); return v.length > 12 ? media(v) : null; }; m.panoMeio = panoEm(-.14, .14); m.panoLado = panoEm(-1.1, -.55) || panoEm(.55, 1.1);
    // liso ou crespo: em cada pedacinho, os fios seguem uma direção só (liso) ou várias (crespo)?
    let t = 0, n = 0; for (let y = 6; y < yq; y += 6) for (let x = 6; x < LADO - 12; x += 6) { let ok = true, xx = 0, yy = 0, xy = 0; for (const [i, j] of [[-4, -4], [10, -4], [-4, 10], [10, 10]]) if (mapa(x + i, y + j) !== 1) ok = false; if (!ok) continue;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const gx = luz(cor(x + i + 1, y + j)) - luz(cor(x + i - 1, y + j)), gy = luz(cor(x + i, y + j + 1)) - luz(cor(x + i, y + j - 1)); xx += gx * gx; yy += gy * gy; xy += gx * gy; } const e = xx + yy; if (e < 60) continue; t += Math.hypot(xx - yy, 2 * xy) / e; n++; } m.liso = n > 25 ? t / n : .6;
    m.outros = conta(P[54][0], y0 - h * .35, P[284][0], y0 + h * .05, 5); m.outrosOlho = conta(P[127][0], P[105][1], P[356][0], P[117][1], 5); { let a = 0, b = 0; for (let y = P[105][1] | 0; y < P[2][1]; y += 2) { const k = conta(P[33][0], y, P[263][0], y + 2, 5); if (k > .4) { a = a || y; b = y; } } m.alturaOculos = (b - a) / Wf; }   // óculos escuro: baixinho (esportivo) ou grande
    m.pano = conta(P[54][0], y0 - h * .35, P[284][0], y0, 4);
    const chap = []; for (let y = y0 - h * .4; y < y0; y += 4) for (let x = P[54][0]; x < P[284][0]; x += 4) if (y > 0 && [4, 5].includes(mapa(x, y))) chap.push(cor(x, y)); m.corChapeu = media(chap);
    const rp = []; for (let y = yq + h * .15; y < LADO; y += 5) for (let x = cx - Wf; x < cx + Wf; x += 5) { const c = cor(x, y); if (mapa(x, y) === 4 && !(c[0] === 128 && c[1] === 128 && c[2] === 128)) rp.push(c); } rp.sort((a, b) => luz(a) - luz(b)); m.roupa = rp.length > 40 ? media(rp.slice(rp.length * .3 | 0, rp.length * .9 | 0)) : null;
  }
  m.recorte = c; return m;
}

// ---------- das medidas para as opções do boneco ----------
// z: quanto a medida foge da média das pessoas (em desvios; médias de 170 rostos). As réguas exageram de propósito, como uma caricatura:
// é o que cada um tem de diferente que faz a pessoa ser reconhecida em um boneco pequeno
const z = (v, media, dp) => lim((v - media) / dp, -2.6, 2.6), regua = (x, k = 3, normal = 10) => Math.round(lim(normal + x * k, 0, 20));
export function montar(m, base) {
  const l = { ...base }; for (const c of B.REGUAS) l[c] = 10; for (const c of ['marcas', 'pintura', 'cilios', 'sombra', 'barba', 'mecha', 'acessorio', 'oculos', 'bicho', 'mao', 'costas', 'franja', 'brinco', 'pescoco', 'estampa']) l[c] = 0;
  const p = z(m.prop, .823, .043), s = z(m.mand, .798, .027), q = z(m.queixo, .221, .02), t = z(m.testa, .2, .017), w = z(m.pontaQ, .448, .025);
  cinza = Math.max(...m.pele) - Math.min(...m.pele) < 9;
  // tom da pele: metade o que a foto mostra, metade comparando com o branco dos olhos (desconta foto escura ou estourada)
  const calor = cinza ? 1.6 : m.pele[0] / Math.max(1, m.pele[2]), olho = 115 + lim(m.claridade - .7, 0, .6) * 160 - (calor - 1.6) * 25, L = (m.luzPele * 1.08 + olho) / 2 * 1.07, kp = L / m.luzPele;
  l.pele = perto('pele', m.pele.map(x => Math.min(250, x * kp)), ate(14));
  l.forma = NOME('forma', p > .8 ? s > .3 ? 'quadrado' : 'redondo' : p < -.9 ? s < -.6 ? 'fino' : 'comprido' : s > .8 || w > 1.1 ? 'quadrado' : s < -.8 ? 'coração' : 'oval');
  l.larguraRosto = regua(p, 3.4, 5); l.mandibula = regua(s, 1.8, 9); l.queixo = regua(q - p * .25, 3, 12); l.testa = regua(t, 2.6); l.bochecha = regua(p - w * .5, 2.2, 9); l.peso = regua(p + w * .4, 1.5);
  // olhos
  // a cor da íris é comparada com a da pele, para descontar a luz colorida do lugar
  const e = lim(m.pele[2] / m.pele[0] / .66, .8, 1.6), r = m.iris[0], g = m.iris[1], b = m.iris[2] / e, li = luz3(m.iris), clara = li > 46 && m.luzPele > 90 && Math.max(...m.iris) - Math.min(...m.iris) > 7;
  l.corOlhos = NOME('corOlhos', clara && b > r * 1.02 ? 'azul-claro' : clara && b > r * .9 && g > r * .95 ? 'azul' : clara && g > r * .96 ? 'verde' : li > 66 ? 'mel' : li > 36 ? 'castanho' : 'castanho escuro');
  const oA = z(m.olhoA + m.sorri * .04, .33, .042), oG = z(m.olhoG, .183, .085), oL = z(m.olhoL, .202, .012);
  l.olhos = NOME('olhos', oA > .5 ? 'redondo' : oA < -.5 && oG > .7 ? 'puxado' : oG < -1.2 ? 'caído' : 'amendoado'); l.tamOlhos = regua(oL + oA * .4, 2.6, 7); l.abreOlhos = regua(oA, 2.6); l.distOlhos = regua(z(m.olhoD, .25, .017), 3); l.altOlhos = regua(z(m.olhoY, .31, .019), 2.6); l.giroOlhos = regua(oG, 2.8);
  // nariz e boca
  const n = z(m.narL, .305, .023), nc = z(m.narC, .295, .014); l.nariz = NOME('nariz', n > 1.6 ? 'batata' : n > .7 ? 'largo' : nc > 1 ? 'comprido' : n < -.7 ? nc < -.6 ? 'arrebitado' : 'fino' : 'normal'); l.largNariz = regua(n, 2.6, 11); l.tamNariz = regua(nc + n * .4, 2.6, 12); l.altNariz = regua(z(m.narY, .595, .031), 2);
  // batom: lábio bem mais vermelho do que a pele
  const labio = z(m.labio, .145, .022), verm = c => (c[0] - c[1]) / Math.max(1, c[0]), batom = !cinza && m.corLabio && verm(m.corLabio) - verm(m.pele) > .24, ri = m.sorri > .5;
  l.boca = NOME('boca', ri ? batom ? 'sorriso com batom' : m.bocAberta > .045 ? 'dentes' : 'sorriso' : batom ? labio > .9 ? 'lábios carnudos' : 'lábios' : m.sorri > .15 ? 'sorrisinho' : labio > 1 ? 'lábios carnudos' : labio > -.2 ? 'lábios' : 'meio sorriso');
  l.largBoca = regua(z(m.bocL, .375 + m.sorri * .1, .035), 2.8); l.tamBoca = regua(labio, 1.8, ri ? 13 : 10); l.altBoca = regua(z(m.bocY, .728, .023), 2);
  l.corBoca = batom ? perto('corBoca', m.corLabio.map((x, i) => Math.min(250, x * [1.35, 1.2, 1.2][i])), [1, 2, 3, 5, 6, 4], i => i === 4 ? .06 : 0) : 0; if (batom) l.cilios = NOME('cilios', 'longos');
  // cabelo
  const semSeg = !('areaCab' in m), chapeu = !semSeg && (m.outros > .35 || m.pano > .5) && m.topoCab < .2; let cab = 'curto', vol = 0, comp = 0, longo = false;
  if (!semSeg) {
    const desce = Math.max(...m.desce), min = Math.min(...m.desce), f = m.franja || [0, 0, 0, 0, 0, 0, 0], E = Math.max(f[1], (f[0] + f[1] + f[2]) / 3), D = Math.max(f[5], (f[4] + f[5] + f[6]) / 3), meioF = f[3], cheia = Math.min(...f.slice(1, 6)) > .3 || f.slice(1, 6).filter(x => x > .45).length > 3;
    const fr = cheia ? 'reta' : E > .4 && D > .4 && meioF < .25 ? 'cortina' : D > .4 && D > E + .15 ? 'de lado' : E > .4 && E > D + .15 ? 'para o outro lado' : f.slice(1, 6).filter(x => x > .15).length > 2 ? 'bagunçada' : '', lisura = m.liso;
    longo = desce > .55;
    if (m.areaCab < .06) cab = chapeu ? 'curto' : 'careca'; else if (m.topoCab < .1 && !chapeu && desce < .6) cab = 'careca com lados';
    else if (longo) {
      // o tamanho sai da régua do comprimento: até onde o cabelo desce na foto
      const cheio = m.larguraOlho > 1.55 || m.larguraQueixo > 1.9, ate1 = m.ateBorda && desce > .9 ? Math.max(desce, 1.8) : desce;   // cabelo cortado pela borda da foto: deve ser maior do que aparece
     
      if (ate1 > 1.35) { cab = lisura < .45 ? 'cacheado longo' : lisura < .6 || cheio && lisura < .7 ? 'ondulado longo' : 'liso longo repartido'; comp = (.12 + ate1 * .98) / 2 - 1; }
      else { cab = lisura < .47 ? 'cacheado' : fr === 'reta' ? 'chanel com franja' : 'chanel'; comp = lisura < .47 ? (.05 + ate1 * .95) / .95 - 1 : (.12 + ate1 * .8) / .82 - 1; }
      comp *= comp > 0 ? 20 : 18; vol = (m.larguraOlho - 1.42) * 14;
    }
    else if (m.altoCab > .66 && m.larguraTopo < 1.4) cab = 'coque';
    else if (lisura < .34) { cab = m.altoCab > .54 && m.larguraTopo > 1.28 ? 'black power' : m.altoCab > .47 ? 'cachinhos curtos' : m.altoCab < .34 ? 'raspado' : 'crespo curto'; vol = cab === 'black power' ? -4 + (m.larguraTopo - 1.3) * 12 : (m.altoCab - .42) * 25; }
    else if (m.altoCab < .3) cab = 'raspado';
    else { const lados = m.ladosCab > .5; cab = m.altoCab > .5 && fr !== 'reta' ? lisura < .46 && m.larguraTopo > 1.3 ? 'bagunçado' : 'topete' : lisura < .41 ? lados ? 'ondulado curto' : 'cachinhos curtos' : fr === 'reta' || lados ? lisura < .48 ? 'ondulado curto' : 'curto arredondado' : 'curto'; comp = cab === 'topete' ? -7 + (m.altoCab - .5) * 50 : cab === 'bagunçado' ? -5 + (m.altoCab - .5) * 30 : (m.altoCab - .38) * 40; vol = (m.larguraTopo - 1.1) * (cab === 'bagunçado' ? 6 : 12); }
    if (batom && !longo && !fr && !chapeu && ['curto', 'curto arredondado', 'ondulado curto', 'raspado'].includes(cab) && m.altoCab < .46 && m.areaCab > .06) { cab = 'rabo de cavalo'; comp = vol = 0; }   // puxado para trás
    if (fr && !['careca', 'raspado', 'careca com lados', 'black power', 'chanel com franja', 'coque', 'crespo curto', 'cachinhos curtos'].includes(cab) && !(cab === 'chanel' && fr === 'de lado') && !(cab === 'topete' && fr === 'bagunçada')) l.franja = NOME('franja', fr);
    if (chapeu) { l.acessorio = NOME('acessorio', m.pano > .5 ? 'gorro com pompom' : 'boné'); l.corAcessorio = perto('corAcessorio', m.corChapeu || [40, 40, 50], ate(36)); }
    // roupa: cor, gola e tipo
    if (m.roupa) {
      l.corRoupa = perto('corRoupa', m.roupa, ate(36)); l.corRoupa2 = B.claro(O.corRoupa[l.corRoupa].cor) ? 9 : 8; const a = m.panoMeio, b = m.panoLado, dif = a && b ? luz3(a) - luz3(b) : 0;
      l.roupa = NOME('roupa', dif > 75 && luz3(b) < 95 ? 'blazer com camisa' : m.ombro > .3 ? 'regata' : m.decote < .09 && !m.cortado ? 'suéter com gola' : m.decote > .42 && !m.cortado && m.ombro > .02 ? 'camiseta gola V' : 'camiseta'); if (dif > 75 && luz3(b) < 95) { l.corRoupa = perto('corRoupa', b, ate(36)); l.corRoupa2 = perto('corRoupa', a, ate(36)); }
    }
  }
  l.cabelo = NOME('cabelo', cab); l.volume = regua(vol, 1); l.compCabelo = regua(comp, 1);
  const tinge = c => c.map(x => Math.min(250, x * mix(mix(1.12, 1.35, lim((luz3(c) - 45) / 40, 0, 1)), 1.02, lim((luz3(c) - 140) / 40, 0, 1)))), natural = i => cinza ? ([0, 1, 2, 8, 9].includes(i) ? 0 : 1) : i > 9 ? .05 : 0, escurece = c => c.map((x, i) => Math.max(0, x - (m.pele[i] - x) * .45)); const cSobr = perto('corSobr', escurece(m.corSobr), ate(9));
  l.corCabelo = m.cabelo && m.areaCab > .06 ? perto('corCabelo', tinge(m.cabelo), ate(36), natural) : cSobr; l.corMecha = l.corCabelo;
  // pontas de outra cor (luzes, mechas, cabelo pintado)
  if (longo && m.corRaiz && m.corPonta && !cinza) { const a = lab(m.corRaiz), b = lab(m.corPonta), d = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.5, (a[2] - b[2]) * 1.5), r = perto('corCabelo', tinge(m.corRaiz), ate(36), natural), k = perto('corCabelo', tinge(m.corPonta), ate(36), natural); if (d > .13 && r !== k && b[0] > a[0] - .02) { l.corCabelo = r; l.corMecha = k; l.mecha = NOME('mecha', 'pontas'); } }
  // sobrancelha e barba
  const forte = 1 - luz3(m.corSobr) / m.luzPele, sA = z(m.sobA, .0405, .003), arco = z(m.sobArco, .041, .0055); l.sobrancelha = NOME('sobrancelha', sA > 1 && forte > .5 ? 'grossa' : arco > .8 ? 'arqueada natural' : arco < -1 ? 'reta' : 'natural'); l.corSobr = l.corCabelo < 8 && l.corCabelo !== 5 ? l.corCabelo : cSobr; l.grossSobr = regua(sA + z(forte, .5, .16) * .8, 2.4); l.altSobr = regua(-z(m.sobY, .128, .016), 2.6); l.giroSobr = regua(z(m.sobG, -.038, .02), 2.2);
  const bg = m.bigode > .42, cv = m.cavanha, ld = m.lados, md = m.mandib;
  l.barba = NOME('barba', bg ? cv > .42 ? ld > .5 && md > .5 ? ld > .75 ? 'barba cheia' : 'barba rala' : 'cavanhaque' : ld > .75 ? 'barba cheia' : cv > .15 && (ld + md) / 2 > .42 && m.claridade > .95 ? 'barba rala' : 'bigode' : cv > .5 && ld > .5 && md > .5 ? 'barba rala' : 'sem barba'); l.corBarba = l.corCabelo < 10 ? l.corCabelo : cSobr;
  if (l.barba && !longo && m.barbaBaixo > .12) { l.barba = NOME('barba', m.barbaBaixo > .4 ? 'barbão' : 'barba cheia'); l.compBarba = regua(Math.min(m.barbaBaixo, .5), 8); }
  if (batom && !bg) l.barba = 0; if (l.barba) { l.cilios = 0; if (O.boca[l.boca].labio) l.boca = NOME('boca', ri ? 'sorriso' : 'meio sorriso'); }
  // óculos
  if (m.outrosOlho > .045 && !chapeu || m.outrosOlho > .2) { const e = m.lente && luz3(m.lente) < m.luzPele * .42; if (l.corOlhos > 2) l.corOlhos = 0; l.oculos = NOME('oculos', e ? m.alturaOculos < .3 ? 'juliet escuro' : 'escuro grande' : m.aro > .42 ? 'quadrado' : 'redondo'); l.corOculos = 9; if (!e) l.tamOculos = 12; }
  return l;
}
