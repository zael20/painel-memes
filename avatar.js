/* BONECO 3D, parte 7: monta o boneco, ilumina e tira as "fotos" que a plateia e o editor usam.
   Como fica leve: o 3D só trabalha uma vez por boneco. Depois a plateia copia imagens prontas. */
(function () {
  'use strict';
  const B = window.AV3, { T, PI, G, mix, lim, acaso, rgb, de, v, cor, Malha } = B, { sin, cos, max, min, sqrt } = Math;
  const CAB_Y = 2.1;   // centro da cabeça, com o quadril em 0

  // ---------- luz e câmera ----------
  let R = null, cena, cam, luzes, soma, foto1, foto2, quad, camQ, matSoma, matFim, mats, erro = false;
  const MAX = 1280, SOMBRA = 1024;
  function ligar() {
    if (R || erro) return !erro;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      R = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
      R.setPixelRatio(1); R.setClearColor(0, 0); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace;
      const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); B.lento = /swiftshader|llvmpipe|software|basic render/i.test(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '');
      c.addEventListener('webglcontextrestored', () => B.aoVoltar && B.aoVoltar());
    } catch (e) { erro = true; console.warn('boneco 3D: sem WebGL', e); return false; }
    cena = new T.Scene(); cam = new T.PerspectiveCamera(20, 1, 1, 60);
    // brilho dos materiais: um estúdio desenhado, com janela de luz em cima e nos lados
    const e = B.tela(256, 128), g = e.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#d9d6ff'); q.addColorStop(.5, '#6f68a8'); q.addColorStop(1, '#2b2145'); g.fillStyle = q; g.fillRect(0, 0, 256, 128);
    g.filter = 'blur(3px)'; g.fillStyle = '#ffffff'; g.fillRect(40, 18, 46, 30); g.fillRect(150, 24, 26, 26); g.fillStyle = '#ffd6ef'; g.fillRect(222, 30, 26, 44); const et = new T.CanvasTexture(e); et.mapping = T.EquirectangularReflectionMapping; et.colorSpace = T.SRGBColorSpace; cena.environment = et; cena.environmentIntensity = .34;
    const sol = new T.DirectionalLight('#fff3e4', 1), ceu = new T.DirectionalLight('#ffffff', 1), l1 = new T.DirectionalLight('#8f9dff', .9), l2 = new T.DirectionalLight('#ff8fd8', .6);
    for (const l of [sol, ceu]) { l.castShadow = true; l.shadow.mapSize.set(SOMBRA, SOMBRA); const c = l.shadow.camera; c.left = c.bottom = -3.1; c.right = c.top = 3.1; c.near = 1; c.far = 24; l.shadow.bias = -.0012; l.shadow.normalBias = .035; l.shadow.radius = 1.5; }
    cena.add(sol, sol.target, ceu, ceu.target, l1, l1.target, l2, l2.target, luzes = new T.HemisphereLight('#cfd2ff', '#7d5c8c', .42)); luzes = { sol, ceu, l1, l2, hemi: luzes };
    const alvo = () => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: true, magFilter: T.LinearFilter, minFilter: T.LinearFilter });
    foto1 = alvo(); soma = alvo();
    camQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2));
    const vs = 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
    matSoma = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;varying vec2 q;void main(){vec4 c=texture2D(t,q);gl_FragColor=vec4(min(c.rgb,vec3(6.)),c.a);}', blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false, transparent: true });
    // revelação: média das passadas, contraste suave e cor de tela
    matFim = new T.ShaderMaterial({ uniforms: { t: { value: null }, n: { value: 1 }, ex: { value: 1 } }, vertexShader: vs, blending: T.NoBlending, depthTest: false, depthWrite: false, fragmentShader: `uniform sampler2D t;uniform float n,ex;varying vec2 q;
      vec3 curva(vec3 x){vec3 a=min(x,vec3(.62)),b=max(x-.62,vec3(0.));return a+.38*(1.-exp(-b/.38));}
      void main(){vec4 c=texture2D(t,q)/n;float a=clamp(c.a,0.,1.);if(a<.002){gl_FragColor=vec4(0.);return;}vec3 r=curva(c.rgb/a*ex);float l=dot(r,vec3(.2126,.7152,.0722));r=clamp(mix(vec3(l),r,1.1),0.,1.);r=mix(r*12.92,1.055*pow(r,vec3(1./2.4))-.055,step(.0031308,r));gl_FragColor=vec4(r*a,a);}` });
    const M = (o) => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...o });
    mats = { f: M({ roughness: .72 }), p: M({ roughness: .46 }), b: M({ roughness: .22, envMapIntensity: 1.5 }), m: M({ roughness: .24, metalness: .55, envMapIntensity: 3.2 }), v: M({ roughness: .06, transparent: true, opacity: .2, envMapIntensity: 2.4, depthWrite: false }), o: M({ roughness: .05, transparent: true, opacity: .09, envMapIntensity: 1.5, depthWrite: false }), l: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), r: o => M({ roughness: .78, ...o }), rb: o => M({ roughness: .3, envMapIntensity: 1.3, ...o }), rm: o => M({ roughness: .26, metalness: .5, envMapIntensity: 3, ...o }), cara: o => M({ roughness: .5, ...o }) };
    return true;
  }
  const direcao = (az, el) => [sin(az * G) * cos(el * G), sin(el * G), cos(az * G) * cos(el * G)];

  // ---------- boneco ----------
  function paraGrupo(m, telas, nao) {
    const g = new T.Group(); for (const k in m.b) {
      const b = m.b[k]; if (!b.i.length) continue; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); q.setIndex(b.i);
      let mt = mats[k]; if (typeof mt === 'function') mt = mt({ map: telas[k[0] === 'r' ? 'r' : k] }); const o = new T.Mesh(q, mt); o.castShadow = !'vol'.includes(k); o.receiveShadow = k !== 'l'; if (k === 'v' || k === 'o') o.renderOrder = 5; o.name = k; g.add(o);
    }
    return g;
  }
  const textura = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = T.RepeatWrapping; return t; };
  // o que precisa ser refeito quando um campo muda: rosto pintado, corpo, assento ou cabeça
  const SO_CARA = new Set('olhos,corOlhos,tamOlhos,abreOlhos,giroOlhos,cilios,sombra,sobrancelha,corSobr,tamSobr,grossSobr,distSobr,altSobr,giroSobr,marcas,pintura'.split(',')), SO_CORPO = new Set('peso,corRoupa,corRoupa2,estampa,roupa,baixo,corBaixo,calcado,corCalcado,costas,corCostas,pescoco,corPescoco,mao,corMao'.split(',')), SO_BANCO = new Set(['assento', 'corAssento', 'corAssento2']), GERAL = new Set(['pele', 'bicho', 'corBicho', 'lugarBicho']);
  const limpaGrupo = g => g && g.traverse(x => { if (x.geometry) { x.geometry.dispose(); if (x.material.map) x.material.dispose(); } });
  class Modelo {   // o boneco em 3D de um código. Guarda as partes prontas e refaz só a que mudou
    constructor(l) { this.l = l; this.poses = {}; this.caras = {}; }
    troca(l) {
      const a = this.l; this.l = l; let cara, corpo, banco, cab;
      for (const c of B.CAMPOS) if (a[c] !== l[c]) { if (SO_CARA.has(c)) cara = 1; else if (SO_CORPO.has(c)) { corpo = 1; if (B.capuzBicho(a) || B.capuzBicho(l)) cab = 1; } else if (SO_BANCO.has(c)) banco = 1; else if (GERAL.has(c)) cara = corpo = cab = 1; else if (c !== 'altura' && c !== 'cabeca') cab = cara = 1; }
      if (cara) { for (const t of Object.values(this.caras)) t.dispose(); this.caras = {}; }
      if (cab) { limpaGrupo(this.cab); this.cab = null; } if (corpo) { for (const g of Object.values(this.poses)) limpaGrupo(g); this.poses = {}; if (this.tRoupa) this.tRoupa.dispose(); this.tRoupa = null; } if (banco) { limpaGrupo(this.bc); this.bc = null; }
      return this;
    }
    get sc() { return 1 + .16 * v('cabeca', this.l); } get alt() { return 1 + .1 * v('altura', this.l); }
    cabeca() {
      if (this.cab) return this.cab;
      const l = this.l, m = new Malha(), C = this.C = B.cabeca(l, de('forma', l)), H = { l, C, pele: rgb(cor('pele', l)) }, K = 1 / 2.3, pt = (u, w, a, b) => C.P(mix(a, b, u), mix(PI / 2 - .004, -PI / 2 + .004, w));
      const rel = B.relevo(C, l), aperta = x => x < .5 ? .5 - .5 * Math.pow(1 - 2 * x, .72) : .5 + .5 * Math.pow(2 * x - 1, .72), sai = p => { const t = rel(p), k = t / Math.hypot(...p); return p.map(x => x + x * k); };   // mais pontos no meio, onde fica o nariz
      m.sup((u, w) => sai(pt(aperta(u), w, -PI / 2, PI / 2)), 88, 96, '#ffffff', { mat: 'cara', uv: (u, w, p) => [p[0] * K + .5, p[1] * K + .5] }); m.sup((u, w) => pt(u, w, PI / 2, PI * 1.5), 44, 40, H.pele);
      const tampa = B.tampaDe(l, H); if (tampa !== 'tudo') B.orelha(m, H, l); B.nariz(m, H, l); B.cabelo(m, H, l, tampa); if (tampa !== 'tudo') B.brinco(m, H, l);
      B.chapeu(m, H, l); B.oculos(m, H, l); B.boca3d(m, H, l); if (de('bicho', l).n !== 'nenhum' && !l.lugarBicho) B.bichoNaCabeca(m, H, l);
      return this.cab = paraGrupo(m, { cara: this.cara('normal') });
    }
    cara(n) { if (!this.caras[n]) this.caras[n] = textura(B.rosto(this.l, { fechado: n === 'fechado', fala: n === 'fala' }, this.C || B.cabeca(this.l, de('forma', this.l)))); return this.caras[n]; }
    corpo(nome) { for (const _ of this.passosCorpo(nome)); return this.poses[nome]; }
    *passosCorpo(nome) {   // monta o corpo aos poucos
      if (this.poses[nome]) return;
      const m = new Malha(); m.adiar = []; const l = this.l, r = B.corpo(m, l, nome); B.costas(m, r, l); B.pescoco(m, r, l); B.mao(m, r, l, nome); if (de('bicho', l).n !== 'nenhum' && l.lugarBicho) B.bichoNoOmbro(m, r, l);
      for (const g of m.adiar) { yield; yield* g; } yield;
      this.tRoupa = this.tRoupa || textura(B.telaRoupa(l)); this.poses[nome] = paraGrupo(m, { r: this.tRoupa });
    }
    banco() { if (!this.bc) { const m = new Malha(); B.assento(m, this.l); this.bc = paraGrupo(m, {}); } return this.bc; }
    /* o: pose (pe, sentado, aceno, pulo), cara (normal, fechado, fala), banco (mostra o assento), so ('cabeca', 'corpo' ou 'banco'), giro, ny (cabeça virada) */
    grupo(o = {}) {
      const g = new T.Group(), pose = o.pose || 'pe', sent = pose === 'sentado';
      if (o.banco || o.so === 'banco') { const b = this.banco(); b.rotation.y = o.giroBanco == null ? o.giro || 0 : o.giroBanco; g.add(b); if (o.so === 'banco') return g; }
      const p = new T.Group();
      if (o.so !== 'corpo') { const c = this.cabeca(); c.traverse(x => { if (x.name === 'cara') x.material.map = this.cara(o.cara || 'normal'); }); c.scale.setScalar(this.sc); c.position.y = CAB_Y * this.alt + (this.sc - 1) * .85; c.rotation.set(o.nx || 0, o.ny || 0, o.nz || 0); p.add(c); }
      if (o.so !== 'cabeca') { const c = this.corpo(pose); c.scale.set(1, this.alt, 1); p.add(c); }
      const A = B.lugarAssento(this.l), a = o.giro || 0; if (sent) p.position.set(sin(a) * A[1], A[0], cos(a) * A[1]); else p.position.y = 1.3 * this.alt + (o.y || 0); p.rotation.y = a; g.add(p); return g;
    }
    solta() { limpaGrupo(this.cab); limpaGrupo(this.bc); for (const g of Object.values(this.poses)) limpaGrupo(g); for (const t of [...Object.values(this.caras), this.tRoupa]) t && t.dispose(); this.poses = {}; this.caras = {}; this.cab = this.bc = this.tRoupa = null; }
  }

  // ---------- fotografia ----------
  /* q = { w, h, az, el, x, y, z (para onde olha), alto (altura do mundo que cabe na foto) }. Uma foto é a média de várias passadas, cada uma com a luz num lugar um pouco diferente: daí a sombra macia */
  function preparar(q) {
    const w = min(MAX, Math.round(q.w)), h = min(MAX, Math.round(q.h)); if (foto1.width !== w || foto1.height !== h) { foto1.setSize(w, h); soma.setSize(w, h); }
    const c = R.domElement; if (c.width !== w || c.height !== h) R.setSize(w, h, false);
    const dist = q.dist || 17, d = direcao(q.az || 0, q.el == null ? 9 : q.el); cam.fov = 2 * Math.atan(q.alto / 2 / dist) / G; cam.aspect = w / h; cam.position.set((q.x || 0) + d[0] * dist, q.y + d[1] * dist, (q.z || 0) + d[2] * dist); cam.lookAt(q.x || 0, q.y, q.z || 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    R.setRenderTarget(soma); R.clear();
  }
  function passada(g, q, i, N) {
    // luz principal: em cima, um pouco à esquerda de quem olha; anda junto com a câmera
    const az = q.az || 0, h = [acaso(i * 1.7 + .3), acaso(i * 2.9 + 5.1)], j = (i + .5) / N, a = i * 2.39996, r = sqrt(j) * 15, d = direcao(az - 32 + cos(a) * r, 46 + sin(a) * r);
    const alvo = [q.x || 0, q.meio == null ? q.y : q.meio, q.z || 0], poe = (l, d, k) => { l.position.set(alvo[0] + d[0] * k, alvo[1] + d[1] * k, alvo[2] + d[2] * k); l.target.position.set(...alvo); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
    poe(luzes.sol, d, 12); luzes.sol.intensity = 2.05;
    const u = (i * .61803 + .37) % 1, el = Math.asin(sqrt((i + .5) / N)) / G, e2 = max(6, el), k = (e2 - 40) / 60; poe(luzes.ceu, direcao(az + u * 360, e2), 12); luzes.ceu.color.setRGB(.80 + k * .12, .80 + k * .1, 1); luzes.ceu.intensity = 1.55;
    poe(luzes.l1, direcao(az - 142, 22), 10); poe(luzes.l2, direcao(az + 138, 12), 10); luzes.l1.intensity = 1.15; luzes.l2.intensity = .8;
    const jx = (h[0] - .5) * 2 / foto1.width * 1.1, jy = (h[1] - .5) * 2 / foto1.height * 1.1, e = cam.projectionMatrix.elements; cam.updateProjectionMatrix(); e[8] += jx; e[9] += jy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cena.add(g); R.setRenderTarget(foto1); R.clear(); R.render(cena, cam); cena.remove(g);
    quad.material = matSoma; matSoma.uniforms.t.value = foto1.texture; R.setRenderTarget(soma); R.render(quad, camQ);
  }
  function revelar(n) { quad.material = matFim; matFim.uniforms.t.value = soma.texture; matFim.uniforms.n.value = n; matFim.uniforms.ex.value = 1.16; R.setRenderTarget(null); R.clear(); R.render(quad, camQ); return R.domElement; }
  const fora = (i, N) => N < 8 ? i : (i * 7) % N;   // ordem embaralhada: a foto já fica boa antes de terminar
  function fotografar(g, q, N = 16) { preparar(q); for (let i = 0; i < N; i++) passada(g, q, i, N); return revelar(N); }

  // ---------- plateia ---------- medidas: 1 unidade do boneco = U pixels da live quando a escala é 1. O ponto (0, 0) é o chão, no meio do assento
  const U = 43, EL = 11, QUADRO = { x: 2.35, baixo: .75, alto: 6.7 }, FRENTE = 1.5;   // FRENTE = quanto ele anda para a frente quando levanta
  const VISTAS = {
    costas: d => ({ pose: 'sentado', banco: 1, giro: PI + d.vira, giroBanco: PI, ny: d.olha }), banco: () => ({ so: 'banco', giro: PI }),
    frente: () => ({ pose: 'pe' }), fala: () => ({ pose: 'pe', cara: 'fala' }), fechado: () => ({ pose: 'pe', cara: 'fechado' }), aceno: () => ({ pose: 'aceno' }), aceno2: () => ({ pose: 'aceno2', nz: -.05 }), gesto: () => ({ pose: 'gesto', nz: .05 }), gestoFala: () => ({ pose: 'gesto', cara: 'fala', nz: .05 }), pousa: () => ({ pose: 'pousa', y: -.24, nx: .1 }), acenoFala: () => ({ pose: 'aceno', cara: 'fala' }),
    // no giro a cabeça vai na frente do corpo
    ...Object.fromEntries([.86, .66, .46, .27, .1].map((a, i) => ['giro' + (i + 1), d => ({ pose: 'pulo', giro: d.lado * PI * a, ny: -d.lado * min(.5, a * 1.1) })]))
  };
  const ORDEM = ['costas', 'banco', 'giro1', 'giro2', 'giro3', 'giro4', 'giro5', 'pousa', 'frente', 'fala', 'fechado', 'gesto', 'gestoFala', 'aceno', 'aceno2', 'acenoFala'];   // reserva.webp tem uma coluna por nome
  let fila = [], ritmo = { n: 10, ms: 0 }, atual = null; const bancos = new Map();
  const pxDe = escala => max(12, Math.ceil(escala * U * 1.5 / 4) * 4);   // nitidez das imagens: pixels por unidade
  function guardaFoto(px, im) { const c = B.tela(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); c.px = px; return c; }
  const quadroDe = px => ({ w: QUADRO.x * 2 * px, h: (QUADRO.baixo + QUADRO.alto) * px, az: 0, el: EL, y: (QUADRO.alto - QUADRO.baixo) / 2, alto: QUADRO.baixo + QUADRO.alto, meio: 2 });
  // faz um pedaço do trabalho por vez, para a live nunca engasgar. ms = tempo que pode gastar agora
  let pausa = 0;
  function trabalhar(ms = 5) {
    if (!fila.length && !atual) return false; if (!ligar()) { fila = []; return false; } if (B.lento) { if (performance.now() < pausa) return true; if (atual && !atual.monta || !atual) ms = 1; } let pesou = false;
    const fim = performance.now() + ms;
    do {
      if (!atual) {
        fila.sort((a, b) => a.peso - b.peso); const j = fila.shift(); if (!j) return false; if (j.b.morto) continue;
        const k = j.vista === 'banco' && [j.b.look.assento, j.b.look.corAssento, j.b.look.corAssento2, j.px].join(); if (k && bancos.has(k)) { j.b.fotos.banco = bancos.get(k); continue; }
        const t0 = performance.now(); j.k = k; j.b.modelo = j.b.modelo || new Modelo(j.b.look); const o = VISTAS[j.vista](j.b.jeito); j.monta = o.so ? null : j.b.modelo.passosCorpo(o.pose || 'pe'); j.i = 0; j.t = 0; atual = j; if (performance.now() - t0 > ms) return true;   // montar já gastou a vez
      }
      const j = atual, t1 = performance.now(); if (j.monta) { if (j.monta.next().done) j.monta = null; continue; }
      if (!j.g) { j.g = j.b.modelo.grupo(VISTAS[j.vista](j.b.jeito)); j.q = quadroDe(j.px); j.N = ritmo.n; preparar(j.q); if (B.lento) break; continue; } pesou = true; passada(j.g, j.q, fora(j.i, j.N), j.N); j.i++;
      if (j.i >= j.N) {
        const im = guardaFoto(j.px, revelar(j.N)); j.b.fotos[j.vista] = im; if (j.k) { if (bancos.size > 60) bancos.clear(); bancos.set(j.k, im); } atual = null; j.t += performance.now() - t1;
        ritmo.ms = ritmo.ms ? ritmo.ms * .7 + j.t / j.N * .3 : j.t / j.N; ritmo.n = B.lento || ritmo.ms > 25 ? 4 : ritmo.ms > 12 ? 6 : 12;   // computador fraco: menos passadas por foto
        if (!fila.some(f => f.b === j.b)) { j.b.modelo && j.b.modelo.solta(); j.b.modelo = null; }
      } else j.t += performance.now() - t1;
    } while (performance.now() < fim);
    if (B.lento && pesou) pausa = performance.now() + 220;   // sem placa de vídeo cada passada é cara: espaça para não travar os memes
    return true;
  }
  class Boneco {
    constructor(look, semente = 1, proprio = true) {   // proprio = a pessoa montou; o sorteado pode usar a reserva quando não há placa de vídeo
      this.look = look; this.fotos = {}; this.px = 0; const s = k => acaso(semente % 997 + k); this.jeito = { vira: (s(1) - .5) * .5, olha: (s(2) - .5) * .7, lado: s(3) < .5 ? -1 : 1 }; this.alt = 1 + .1 * v('altura', look); this.hip = B.lugarAssento(look);
      if (!ligar() || (B.lento && !proprio)) { this.reserva = vagoRes(B.hash(B.codigo(look)) % RES.n); pedeReserva(); }
    }
    // pede as imagens no tamanho certo. Se o tamanho mudou, as antigas continuam valendo até as novas ficarem prontas
    prepara(escala, urgente, so = ORDEM) {   // so = lista de fotos, quando não precisa de todas
      if (this.reserva != null) return; const px = pxDe(escala);
      if (this.px !== px) { this.px = px; fila = fila.filter(f => f.b !== this); so.forEach((vista, i) => fila.push({ b: this, vista, px, peso: (i < 2 ? 0 : 100) + i })); }
      if (urgente) for (const f of fila) if (f.b === this && f.peso >= 20) f.peso = 10 + f.peso % 100;
    }
    foto(v) { return this.reserva != null ? RES.fotos[this.reserva] && RES.fotos[this.reserva][v] : this.fotos[v]; }
    get pronto() { return !!(this.foto('costas') && this.foto('banco')); }
    get prontoFrente() { return ORDEM.slice(2, 11).every(v => this.foto(v)); }
    // altura do desenho, do chão até a ponta de cima, em pixels na escala 1
    topo(vista) {
      const f = this.foto(vista); if (!f) return 0; if (f.topo) return f.topo; const w = f.width, h = f.height, d = f.getContext('2d').getImageData(0, 0, w, h).data; let y = 0; while (y < h && !linhaCheia(d, y, w)) y++;
      return f.topo = (chaoDe(f) - y) / f.px * U;
    }
    // desenha com o chão em (0, 0). dy e dz: quanto ele está para cima e para a frente, em unidades do boneco
    desenha(g, vista, dy = 0, dz = 0) { const f = this.foto(vista); if (!f) return; const k = U / f.px; g.drawImage(f, -f.width / 2 * k, -chaoDe(f) * k - dy * U + dz * sin(EL * G) * U, f.width * k, f.height * k); }
    solta() { if (this.reserva != null && !this.morto) RES.uso[this.reserva]--; this.morto = true; fila = fila.filter(f => f.b !== this); if (atual && atual.b === this) atual = null; if (this.modelo) this.modelo.solta(); this.modelo = null; this.fotos = {}; }
  }
  const linhaCheia = (d, y, w) => { for (let i = y * w * 4 + 3, f = (y + 1) * w * 4; i < f; i += 4) if (d[i] > 60) return true; return false; };
  // onde o chão (0, 0, 0) cai dentro da foto
  const chaoDe = f => f.height / 2 + (QUADRO.alto - QUADRO.baixo) / 2 * cos(EL * G) * f.px;

  // ---------- reserva: OBS sem placa de vídeo ---------- bonecos já fotografados, numa imagem só
  const RES = { n: 12, fotos: [], pedida: false, uso: Array(12).fill(0) };
  // evita dois bonecos iguais enquanto houver um da reserva sem uso
  const vagoRes = i => { const u = RES.uso, m = min(...u); while (u[i] > m) i = (i + 1) % RES.n; u[i]++; return i; };
  function pedeReserva() {
    if (RES.pedida) return; RES.pedida = true; const im = new Image(); im.onload = () => { const w = im.width / ORDEM.length, h = im.height / RES.n, px = w / QUADRO.x / 2; for (let i = 0; i < RES.n; i++) RES.fotos[i] = Object.fromEntries(ORDEM.map((v, j) => { const c = B.tela(w, h); c.getContext('2d').drawImage(im, j * w, i * h, w, h, 0, 0, w, h); c.px = px; return [v, c]; })); }; im.src = (window.AVATAR_BASE || '') + 'avatar-reserva.webp?v=11';
  }

  // sombreado redondo, usado nos objetos arremessados
  const rgbDe = (c, f) => B.css(B.tom(c, f)), esfera = (g, c, x, y, raio) => { const q = g.createRadialGradient(x - raio * .35, y - raio * .45, raio * .1, x, y, raio * 1.15); q.addColorStop(0, rgbDe(c, 1.3)); q.addColorStop(.6, c); q.addColorStop(1, rgbDe(c, .42)); return q; };
  const { OPCOES, CAMPOS, TIPO, REGUAS, NEUTRO, NOMES_COR, codigo, ler, doNome, sortear, hash, semAcento } = B;
  Object.assign(B, { ligar, Modelo, preparar, passada, revelar, fotografar, fora, trabalhar, Boneco, CAB_Y, ORDEM, VISTAS, quadroDe, RES, ritmo });
  window.AVATAR = { OPCOES, CAMPOS, TIPO, REGUAS, NEUTRO, NOMES_COR, codigo, ler, doNome, sortear, hash, semAcento, esfera, Boneco, trabalhar, U, FRENTE, CABECA: -(1.14 + CAB_Y) * U, tem3d: ligar };
})();
