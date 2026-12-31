/* BONECO 3D, parte 2: as listas que aparecem no editor, o código do boneco e os bonecos sorteados.
   O desenho de cada opção fica nos outros arquivos, sempre com o mesmo nome escrito aqui.
   IMPORTANTE: opção nova só no FIM da lista (no máximo 36) e campo novo só no FIM de CAMPOS. Mudar a ordem troca o boneco de quem já editou. */
(function () {
  'use strict';
  const B = window.AV3, REGUA = 21, NEUTRO = 10;   // réguas vão de 0 a 20; 10 é o normal

  // ---------- cores ----------
  const pares = s => s.trim().split(/\s*;\s*/).map(x => { const i = x.lastIndexOf(' '); return { n: x.slice(0, i), cor: x.slice(i + 1) }; });
  const CORES = pares(`vermelho #e5484d; laranja #f2762e; amarelo #f5c518; verde #2fa866; ciano #22b8cf; azul #3b6cf6; roxo #8b5cf6; rosa #ec5fa3; branco #eef0f4; preto #2b2d36; cinza #8a90a2; marrom #8a5a3b;
    bege #dcc3a0; vinho #8c2543; azul-marinho #26366e; lilás #c3aef7; rosa claro #ffb8d2; verde-limão #a5d63a; dourado #e0a526; prata #c3c9d6; coral #ff7f6b; pêssego #ffcfa6; creme #fff3d6; mostarda #b98a14;
    oliva #7a7f35; verde-escuro #1f5b3a; menta #a6ecc8; turquesa #1ec7b0; azul-claro #9fd0ff; azul vivo #1f4bff; índigo #4b35b5; violeta #b04bf0; magenta #e0218a; terracota #b5532f; grafite #4a4e5c; vermelho-sangue #b3121d`);
  const PELES = pares(`porcelana #ffe8d6; bem clara #ffdbb4; clara #f6cba4; rosada #f7bfa5; média clara #edb98a; dourada #e6ab6b; média #d99a6c; bronzeada #cd8650; morena #c47f4c; morena escura #ae5d29; escura #935030; bem escura #7c4730; retinta #573226; ébano #40241d;
    verde alien #8fd17a; azul #7fb6ee; lilás #b9a2ee; vermelho diabinho #e4574f; cinza zumbi #a9b8a0; rosa chiclete #f79ac0; dourado robô #e2b13c; prata robô #b9c1cf`);
  const CABELOS = pares(`preto #2c2220; castanho escuro #4a312c; castanho #724133; castanho claro #a55728; ruivo #c93305; loiro escuro #b58143; loiro #dfb35a; platinado #ecdcbf; grisalho #9a9aa2; branco #e8e8ee;
    vermelho #d42a3a; rosa #f27bb1; roxo #7d4be0; azul #3a7be8; turquesa #22b5a6; verde #46a84f; laranja #f28a1f; lilás #c0a3f5; azul-claro #8fd0ff; menta #9fe6c4; coral #ff7f6b; pêssego #ffc09a; vinho #7a1f3d; mel #c98a3a;
    cobre #a8481f; grafite #4b4f5c; azul-marinho #22346f; violeta #a43fe8; magenta #e0218a; amarelo vivo #ffd21f; verde-limão #a5d63a; prata #c5cad6; chocolate #5b3420; rosa bebê #ffc4da; azul vivo #1f4bff; vermelho-fogo #ff2d1f`);
  const IRIS = pares(`castanho escuro #3d2417; castanho #6b3f22; mel #a8702a; verde #3f8f4f; verde-água #35a99a; azul #3d7fd6; azul-claro #7cc0f2; cinza #7d8796; preto #1c1a20; violeta #8a4fd8; vermelho #d3232e; rosa #ee5fa6; dourado #e2a81c; laranja #f07a1c; branco #dfe4ee; verde neon #45f03a`);
  const LABIOS = pares(`natural #c9727a; rosado #e58a98; rosa #e8588f; vermelho #cf1f35; vinho #7f1c3a; coral #f2705a; nude #c08a72; marrom #7a4334; roxo #7a3fb5; preto #25202a; azul #3566d8; verde #3c9a55; dourado #d9a325; magenta #d6197f`);

  // ---------- desenhos ----------
  // "nome", "nome:cor" ou "nome:cor/cor2" (a cor boa para começar, pelo número dela em CORES); depois do | vêm as marcas
  const lista = s => s.split(',').map(x => { const [t, marcas] = x.trim().split('|'), [n, cs] = t.split(':'), o = { n }; if (cs) { const [a, b] = cs.split('/'); o.cor = +a; if (b) o.det = +b; } for (const k of (marcas || '').split(' ')) if (k) o[k] = true; return o; });
  // b = bochecha, m = mandíbula, t = testa, q = queixo, a = altura
  const FORMA = [['oval', .06, -.02, 0, 0], ['redondo', .08, .05, .02, -.04], ['quadrado', .07, .17, .03, 0], ['coração', .07, -.12, .06, .05], ['comprido', -.02, -.02, -.02, .15, .07], ['bochechudo', .14, .07, -.03, -.03], ['fino', -.06, -.12, -.02, .1, .03], ['queixo marcado', .02, .06, 0, .2], ['triangular', -.02, -.22, .08, .12], ['pera', .13, .14, -.12, 0]].map(([n, b, m, t, q, a]) => ({ n, b, m, t, q, a: a || 0 }));
  const ORELHA = lista('normal, pequena, de abano, de elfo, comprida, escondida');
  const BRINCO = lista('sem brinco, pontinho, argola, argola grande, gota, coração, estrela, cruz, alargador, pena');
  const OLHOS = lista('ponto, redondo, amendoado, puxado, caído, grandão, anime, sonolento, felino, fininho, cansado, bravo, robô, botão, feliz, arregalado, desconfiado, de lado, piscando, piscadinha maluca, corações, revirando, tonto, chorando, fechado, estrelas, brilhando');
  const CILIOS = lista('nenhum, curtos, longos, delineado gatinho, boneca');
  const SOBR = lista('normal, natural, reta, arqueada, arqueada natural, brava, brava natural, triste, triste natural, uma levantada, uma levantada natural, monocelha, franzida, grossa, com risquinho, bolinha, sem sobrancelha');
  const NARIZ = lista('normal, botãozinho, redondo, fino, largo, arrebitado, pontudo, com ossinho, batata, comprido, só dois furinhos, de palhaço, de porquinho, de gatinho, com piercing, sem nariz');
  const BOCA = lista('sorriso, sorrisinho, aberta, séria, língua de fora, dentes, gritando, triste, preocupada, surpresa, mastigando, lábios|labio, lábios carnudos|labio, lábios finos|labio, sorriso com batom|labio, beijinho|labio, meio sorriso, de vampiro, com aparelho, chiclete, de gatinho, boquinha, chupeta, máscara');
  const BARBA = lista('sem barba, barba rala, barba cheia, barbão, bigode, bigode chique, cavanhaque, costeletas, por fazer, mosquinha, bigodinho, viking com trança');
  const MARCAS = lista('nenhuma, sardas, pinta, covinhas, rugas, olheiras, maçã do rosto, cicatriz no olho, cicatriz na bochecha, espinhas, vitiligo');
  const PINTURA = lista('nenhuma, blush, curativo, de jogo, estrelinha, coraçãozinho, bigode de gato, Brasil, arco-íris, palhaço, caveira, tigre, raio');
  const OCULOS = lista('sem óculos, redondo, de grau, de grau fino, escuro, escuro grande, kurt, tapa-olho, coração, pixel, aviador, gatinho, quadrado, estrela, viseira futurista, de mergulho, monóculo, 3D, VR, juliet:0, juliet escuro:9, lupa espelhada:5, máscara espelhada:6, esportivo:9, meia armação:9, hexagonal:18, oval fininho:19, sem aro:8, quadradão escuro:9, redondinho escuro:9, aviador espelhado:1, borboleta:13, flor:7, LED:7, 2027:18');
  const CABELO = lista('curto, curto arredondado, ondulado curto, cachinhos curtos, raspado, raspado com risca, topete, bagunçado, mullet, crespo curto, arrepiado, careca com lados, chanel, chanel com franja, médio, liso com franja|longo, liso longo|longo, liso longo repartido|longo, ondulado longo|longo, cacheado longo|longo, cacheado, black power, black com faixa, dreads longos|longo, lateral raspada, coque, frida com flores, careca, moicano, dois coques, rabo de cavalo, marias-chiquinhas|longo, tranças|longo, dois puffs crespos, espetado de anime, chamas');
  // segunda leva: a lista passa de 36, então o que sobra vai em mais uma letra no fim do código (ver MAIS)
  CABELO.push(...lista('social com risca, penteado para trás, degradê baixo, degradê alto, franjinha curta, tigelinha, repartido no meio, curto jogado, cacheado com degradê, surfista, comprido para trás, samurai, dreads curtos, trancinhas nagô, pixie, chanel repartido no meio, chanel ondulado, médio repartido no meio|longo, médio em camadas|longo, ondulado médio|longo, cacheado médio|longo, longo em camadas|longo, longuíssimo|longo, ondulado com franja|longo, cacheado com franja|longo, meio preso|longo, rabo de cavalo alto|longo, rabo de cavalo baixo|longo, rabo com franja, rabo cacheado, coque baixo, trança única|longo, trança de lado|longo, trancinhas longas|longo, puff alto'));
  const MECHA = lista('uma cor só, pontas, raiz, metade, mechas, arco-íris');
  const CABECA = lista('nada, boné:0, boné para trás:5, chapéu:9, gorro com pompom:0, gorro de gatinho:7, gorro andino:0, gorro de pelo:11, turbante:7, hijab:15, gorro de Natal:0, coroa:18, tiara:19, fone de ouvido:9, fone de gatinho:7, orelhas de gato:9, orelhas de coelho:8, laço:0, flor:7, coroa de flores:7, chifrinhos:0, auréola:18, chapéu de festa:6, cartola:9, viking:19, antena de ET:3, cowboy:11, de bruxa:6, de chef:8, capacete espacial:8, faixa ninja:0, pirata:9, hélice:0');
  const BICHO = lista('nenhum, dragão:3, gatinho:1, cachorrinho:11, pato:2, sapo:3, passarinho no ninho:5, polvo:6, coelhinho:8, fantasminha:8, slime:17, capivara:11, unicórnio:8, panda:8, macaquinho:11, dinossauro:17, ovo frito:8');
  const LUGAR = lista('na cabeça, no ombro');
  const COSTAS = lista('nada, asas de anjo:8, asas de dragão:0, asas de fada:28, asas de borboleta:1, capa de herói:0, mochila:5, jetpack:10, casco de tartaruga:3, espada nas costas:19, violão:1');
  const PESCOCO = lista('nada, corrente:18, colar com pingente:19, pérolas:8, gargantilha:9, gravata borboleta:0, gravata:0, cachecol:0, bandana:0, medalha:18, colar havaiano:7, crachá VIP:6, gola de babado:8');
  const MAO = lista('nada, pipoca:0, refrigerante:0, café:11, controle:9, celular:9, placa GG:2, placa coração:8, espada:19, sabre de luz:4, varinha mágica:2, balão:0, bandeira do Brasil:3, bandeira:0, rosa:0, sorvete:7, microfone:9, pizza:2, livro:5, ursinho de pelúcia:11, martelão:0, coração brilhante:7');
  const ROUPA = lista('camiseta, camiseta gola V, decote redondo, moletom com capuz, suéter com gola, blazer|semEstampa, blazer com camisa|semEstampa, macacão|semEstampa, regata, camisa e gravata|semEstampa, jaqueta college, jaqueta de couro|semEstampa, camisa de time, vestido|vestido, vestido de festa|vestido, super-herói|semEstampa, quimono, polo, camisa aberta, colete|semEstampa, casaco de pelo|semEstampa, armadura|semEstampa, astronauta|semEstampa, pijama de bichinho, cropped, babado');
  const ESTAMPA = lista('lisa, listras, listras em pé, bolinhas, xadrez, coraçõezinhos, estrelinhas, camuflado, florida, oncinha, metade, degradê, xadrez de corrida, chamas, coração, raio, estrela, controle, GG, número 7, carinha, Brasil, caveira, caveira riscada, urso, morcego, cervo, diamante, pizza, hola');
  const BAIXO = lista('calça, bermuda, saia, saia longa, calça rasgada, moletom, shortinho, boca de sino, jeans, cauda de sereia|semPe');
  const CALCADO = lista('tênis, bota, sapato, chinelo, salto, pantufa, patins, só meia, descalço');
  const FRANJA = lista('do penteado, reta, de lado, para o outro lado, cortina, bagunçada, curtinha, rala');
  const ASSENTO = lista('pufe:6/6, banquinho:0/11, poltrona:3/11, cadeira gamer:0/9, trono:13/18, cadeira de cinema:0/9, nuvem:8/2, caixote:11/12, cadeira de praia:5/8, cogumelo:0/8, boia de flamingo:7/9, trono de porcelana:8/19, melancia:3/0, bola de futebol:8/9, baú do tesouro:11/18, pilha de livros:5/0, abóbora:1/9, cavalinho:15/7, almofada quadrada:6/18, almofada redonda:7/18, almofada de coração:0/16, almofada de estrela:2/1, almofada de flor:16/2, rosquinha:7/11, gatinho:9/16, ursinho:11/22, sapinho:17/0, coelhinho:8/16, pinguim:14/1, pilha de almofadas:6/2, abacate:25/17, pneu:9/0, caixa de som:9/4, tora de madeira:11/22');
  const O = { CORES, PELES, CABELOS, IRIS, LABIOS, FORMA, ORELHA, BRINCO, OLHOS, CILIOS, SOBR, NARIZ, BOCA, BARBA, MARCAS, PINTURA, OCULOS, CABELO, MECHA, CABECA, BICHO, LUGAR, COSTAS, PESCOCO, MAO, ROUPA, ESTAMPA, BAIXO, CALCADO, ASSENTO, FRANJA };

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
    assento: O.ASSENTO, corAssento: O.CORES, corAssento2: O.CORES,
    compCabelo: r, franja: O.FRANJA, compBarba: r
  };
  ALVO.sombra = [{ n:'sem sombra' }, ...[7, 32, 6, 5, 27, 3, 18, 11, 9, 0].map(i => O.CORES[i])];
  const CAMPOS = Object.keys(ALVO), OPCOES = {}, TIPO = {};
  for (const c of CAMPOS) { TIPO[c] = ALVO[c] === r ? 'regua' : ALVO[c].some(o => o.cor && typeof o.cor === 'string') ? 'cor' : 'desenho'; OPCOES[c] = ALVO[c] === r ? Array.from({ length: REGUA }, (_, i) => ({ n: String(i - NEUTRO) })) : ALVO[c]; }
  const REGUAS = CAMPOS.filter(c => TIPO[c] === 'regua');
  const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), NOMES_COR = O.CORES.map(c => semAcento(c.n).replace(/ /g, '-'));

  // ---------- código ----------
  const digito = ns => ns.reduce((s, n, i) => s + (n + 1) * (i * 2 + 3), 7) % 36;
  const vazio = c => TIPO[c] === 'regua' ? NEUTRO : 0;
  /* cada campo é uma letra (0 a 35). Lista com mais de 36 opções usa mais uma letra, no lugar marcado com '+': 0 = vale a primeira, n = opção 35 + n.
     A do cabelo entrou depois dos 77 primeiros campos; campo novo do ALVO vem depois dela. Quando ela é a última e vale 0, nem é escrita. */
  const LETRAS = [...CAMPOS.slice(0, 77), '+cabelo', ...CAMPOS.slice(77)];
  function codigo(look) {
    const ns = LETRAS.map(c => { if (c[0] === '+') return Math.max(0, (look[c.slice(1)] ?? 0) - 35); const n = look[c] ?? vazio(c); return n > 35 ? 0 : n; });
    if (LETRAS[ns.length - 1][0] === '+' && !ns[ns.length - 1]) ns.pop();
    return 'b' + [...ns, digito(ns)].map(n => n.toString(36)).join('');
  }
  function ler(cod) {   // inválido = null; código antigo, com menos campos, completa com o normal
    if (typeof cod !== 'string' || !/^b[0-9a-z]{40,110}$/i.test(cod)) return null;
    const ns = [...cod.slice(1)].map(c => parseInt(c, 36)), conf = ns.pop();
    if (conf !== digito(ns) || ns.length > LETRAS.length) return null;
    const look = {};
    for (let i = 0; i < LETRAS.length; i++) {
      const mais = LETRAS[i][0] === '+', c = mais ? LETRAS[i].slice(1) : LETRAS[i]; if (mais && !ns[i]) continue;
      const n = mais ? 35 + ns[i] : i < ns.length ? ns[i] : vazio(c); if (n >= OPCOES[c].length) return null; look[c] = n;
    }
    return look;
  }

  // ---------- bonecos prontos ----------
  function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function semente(n) { return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const acha = (campo, ns) => ns.split(',').map(n => { const i = OPCOES[campo].findIndex(o => o.n === n.trim()); if (i < 0) throw new Error(`avatar-opcoes.js: não existe "${n}" em ${campo}`); return i; });
  const monta = o => Object.fromEntries(Object.entries(o).map(([c, ns]) => [c, acha(c, ns)]));
  const ELAS = monta({ cabelo: 'chanel,chanel com franja,médio,liso com franja,liso longo,liso longo repartido,ondulado longo,cacheado longo,cacheado,black power,black com faixa,dreads longos,coque,dois coques,rabo de cavalo,marias-chiquinhas,tranças,lateral raspada,dois puffs crespos,pixie,chanel repartido no meio,chanel ondulado,médio repartido no meio,médio em camadas,ondulado médio,cacheado médio,longo em camadas,longuíssimo,ondulado com franja,cacheado com franja,meio preso,rabo de cavalo alto,rabo de cavalo baixo,rabo com franja,rabo cacheado,coque baixo,trança única,trança de lado,trancinhas longas,puff alto',
    olhos: 'redondo,amendoado,grandão,anime,puxado,ponto,feliz,felino', cilios: 'curtos,longos,boneca,delineado gatinho', sobrancelha: 'normal,natural,arqueada,arqueada natural', boca: 'sorriso,sorrisinho,lábios,lábios finos,sorriso com batom,língua de fora', pintura: 'nenhuma,nenhuma,blush,coraçãozinho', marcas: 'nenhuma,nenhuma,sardas,pinta', oculos: 'sem óculos,sem óculos,sem óculos,sem óculos,redondo,de grau,gatinho,coração,hexagonal,borboleta',
    acessorio: 'nada,nada,nada,nada,laço,flor,tiara,orelhas de gato,orelhas de coelho,fone de gatinho,coroa de flores', brinco: 'sem brinco,argola,gota,pontinho', roupa: 'camiseta,camiseta gola V,decote redondo,moletom com capuz,suéter com gola,regata,vestido,vestido de festa,jaqueta college,cropped,babado,macacão', baixo: 'calça,saia,saia longa,jeans,shortinho,calça rasgada', calcado: 'tênis,sapato,bota,chinelo' });
  const ELES = monta({ cabelo: 'curto,curto arredondado,ondulado curto,cachinhos curtos,raspado,raspado com risca,topete,bagunçado,mullet,crespo curto,arrepiado,careca,moicano,black power,coque,dreads longos,espetado de anime,social com risca,penteado para trás,degradê baixo,degradê alto,franjinha curta,tigelinha,repartido no meio,curto jogado,cacheado com degradê,surfista,comprido para trás,samurai,dreads curtos,trancinhas nagô',
    olhos: 'ponto,redondo,amendoado,puxado,caído,fininho,feliz,desconfiado', cilios: 'nenhum', sobrancelha: 'normal,natural,reta,grossa,uma levantada natural', boca: 'sorriso,sorrisinho,séria,língua de fora,dentes,meio sorriso', pintura: 'nenhuma,nenhuma,nenhuma,curativo', marcas: 'nenhuma,nenhuma,sardas,cicatriz no olho', oculos: 'sem óculos,sem óculos,sem óculos,sem óculos,redondo,quadrado,escuro grande,aviador,pixel,juliet,lupa espelhada,meia armação',
    acessorio: 'nada,nada,nada,nada,boné,boné para trás,chapéu,gorro com pompom,fone de ouvido,cowboy,viking', brinco: 'sem brinco,sem brinco,sem brinco,pontinho', roupa: 'camiseta,camiseta gola V,moletom com capuz,suéter com gola,blazer com camisa,camisa e gravata,jaqueta college,jaqueta de couro,camisa de time,regata,polo,camisa aberta', baixo: 'calça,bermuda,calça rasgada,moletom,jeans', calcado: 'tênis,bota,sapato,chinelo' });
  const NARIZES = acha('nariz', 'normal,botãozinho,redondo,fino,largo,arrebitado,batata,com ossinho'), BANCOS = O.ASSENTO.map((_, i) => i).filter(i => O.ASSENTO[i].n !== 'trono de porcelana');
  // tipo: 'ela', 'ele', 'doido' (usa tudo, sem regra) ou nada. sorte: função que devolve 0..1
  function sortear(tipo, sorte = Math.random) {
    const ate = n => Math.floor(sorte() * n), um = v => v[ate(v.length)], l = {};
    if (tipo === 'doido') { for (const c of CAMPOS) l[c] = TIPO[c] === 'regua' ? 5 + ate(11) : ate(OPCOES[c].length); return l; }
    const T = tipo === 'ela' ? ELAS : tipo === 'ele' ? ELES : sorte() < .5 ? ELAS : ELES;
    for (const c of CAMPOS) l[c] = vazio(c);
    for (const c of ['larguraRosto', 'testa', 'bochecha', 'mandibula', 'queixo', 'tamOlhos', 'distOlhos', 'altOlhos', 'tamNariz', 'altNariz', 'tamBoca', 'altBoca', 'altura', 'peso', 'tamSobr', 'compCabelo']) l[c] = 7 + ate(7);
    for (const c in T) l[c] = um(T[c]);
    l.pele = ate(14); l.forma = ate(8); l.nariz = um(NARIZES); l.corOlhos = ate(9);
    l.corCabelo = sorte() < .78 ? ate(8) : 10 + ate(26); l.corSobr = l.corBarba = l.corCabelo; l.mecha = sorte() < .15 ? 1 + ate(4) : 0; l.corMecha = 10 + ate(10);
    l.barba = T === ELES && tipo && sorte() < .55 ? 1 + ate(OPCOES.barba.length - 1) : 0; l.corBoca = T === ELAS ? ate(6) : 0;
    l.corAcessorio = ate(10); l.corOculos = 9; l.corBrinco = 18; l.corRoupa = ate(36); l.corRoupa2 = B.claro(O.CORES[l.corRoupa].cor) ? 9 : 8; l.estampa = sorte() < .45 ? 1 + ate(OPCOES.estampa.length - 1) : 0;
    l.corBaixo = um([9, 14, 10, 5, 11, 12, 13, 34]); l.corCalcado = um([0, 8, 9, 5, 2, 7]); l.assento = tipo && sorte() < .3 ? um(BANCOS) : 0; const a = O.ASSENTO[l.assento]; l.corAssento = l.assento && sorte() < .6 ? a.cor : um([27, 5, 7, 2, 6, 4, 1, 17]); l.corAssento2 = l.assento ? a.det : l.corAssento;
    return l;
  }
  // quem não editou: boneco "aleatório", mas sempre o mesmo para cada nome (sem barba, porque não sabemos quem é)
  const doNome = login => sortear(null, semente(hash(login)));

  // de: a opção escolhida; v: régua de -1 a 1; cor: a cor do campo
  const de = (campo, l) => OPCOES[campo][l[campo]], v = (campo, l) => (l[campo] - NEUTRO) / NEUTRO, cor = (campo, l) => de(campo, l).cor;
  Object.assign(B, { O, OPCOES, CAMPOS, TIPO, REGUAS, NEUTRO, NOMES_COR, semAcento, codigo, ler, hash, semente, sortear, doNome, de, v, cor });
})();
