// rosto.js — achar o rosto na câmera (modo ímã). Usado pelo painel (teste) e pelo overlay (live).
// IA: MediaPipe Face Detector (grátis, roda no navegador, sem enviar imagem para lugar nenhum).
const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELO = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
let detP = null;

export function carregarIA() {
  if (!detP) detP = (async () => {
    const { FaceDetector, FilesetResolver } = await import(V + '/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(V + '/wasm');
    return FaceDetector.createFromOptions(fs, {
      baseOptions: { modelAssetPath: MODELO, delegate: 'CPU' }, runningMode: 'VIDEO', minDetectionConfidence: 0.5
    });
  })().catch(e => { detP = null; throw e; });
  return detP;
}

// nome = pedaço do nome da câmera (ex.: "OBS Virtual Camera"); vazio = a padrão
export async function abrirCamera(nome = '') {
  let devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  const n = String(nome || '').trim().toLowerCase();
  let dev = n ? devs.find(d => (d.label || '').toLowerCase().includes(n)) : null;
  const pedir = id => navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id }, width: 640, height: 360 } : { width: 640, height: 360 }, audio: false });
  let stream = await pedir(dev && dev.deviceId);
  // depois da permissão os nomes aparecem: tenta de novo achar pelo nome
  devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  if (n && !dev) {
    dev = devs.find(d => (d.label || '').toLowerCase().includes(n));
    if (dev) { stream.getTracks().forEach(t => t.stop()); stream = await pedir(dev.deviceId); }
  }
  const label = stream.getVideoTracks()[0]?.label || 'câmera';
  return { stream, label, lista: devs.map(d => d.label).filter(Boolean), achouNome: !n || !!dev };
}

// Roda a detecção em loop. cb(rosto) recebe {x,y,w,h} de 0 a 1 (fração do vídeo), já suavizado, ou null.
export function rastrear(video, det, cb, espelho = () => false) {
  let ultimo = -1, suave = null, semRosto = 0, vivo = true, quadros = 0, t0 = performance.now();
  const info = { fps: 0 };
  function loop() {
    if (!vivo) return;
    if (video.readyState >= 2 && video.currentTime !== ultimo && video.videoWidth) {
      ultimo = video.currentTime; quadros++;
      let r = null;
      try { r = det.detectForVideo(video, performance.now()); } catch { r = null; }
      const b = r && r.detections && r.detections[0] && r.detections[0].boundingBox;
      if (b) {
        semRosto = 0;
        const W = video.videoWidth, H = video.videoHeight;
        let a = { x: b.originX / W, y: b.originY / H, w: b.width / W, h: b.height / H };
        if (espelho()) a.x = 1 - a.x - a.w;
        suave = suave ? { x: suave.x * .55 + a.x * .45, y: suave.y * .55 + a.y * .45, w: suave.w * .7 + a.w * .3, h: suave.h * .7 + a.h * .3 } : a;
        cb(suave);
      } else if (++semRosto > 20) { suave = null; cb(null); }   // ~1/3 s sem rosto: some
    }
    const dt = (performance.now() - t0) / 1000;
    if (dt > 2) { info.fps = Math.round(quadros / dt); quadros = 0; t0 = performance.now(); }
    requestAnimationFrame(loop);
  }
  loop();
  return { parar: () => { vivo = false; }, info };
}

// Rosto em pixels + ímã {ox, oy, tam} → centro e largura da imagem (em pixels).
// ox/oy/tam são medidos em "larguras de rosto": chega perto da câmera = tudo cresce junto.
export function posImagem(rostoPx, ima) {
  const fw = rostoPx.w;
  return { cx: rostoPx.x + fw / 2 + (Number(ima.ox) || 0) * fw, cy: rostoPx.y + rostoPx.h / 2 + (Number(ima.oy) || 0) * fw, w: Math.max(10, (Number(ima.tam) || 1) * fw) };
}
