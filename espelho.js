/* Espelho dos arquivos de memes no GitHub Pages (pasta midia/).
   O upload continua indo para o Supabase; a cada 10 min um robô (GitHub Actions) copia os arquivos
   novos para midia/ e atualiza midia/lista.json. As telas mostram o arquivo daqui quando ele já foi
   copiado, o que não gasta o tráfego do Supabase (plano grátis = 5 GB/mês). Arquivo ainda não copiado
   continua vindo do Supabase, então nada quebra. */
(function () {
  const BASE = new URL('midia/', document.currentScript ? document.currentScript.src : location.href).href;
  const tem = new Set();
  window.U = function (u) {
    if (!u || typeof u !== 'string') return u;
    const i = u.indexOf('/storage/v1/object/public/memes/');
    if (i < 0) return u;
    const nome = decodeURIComponent(u.slice(i + 32).split('?')[0]);
    return tem.has(nome) ? BASE + encodeURIComponent(nome) : u;
  };
  function carregar() {
    return fetch(BASE + 'lista.json?t=' + Math.floor(Date.now() / 6e5), { cache: 'no-store' })
      .then(r => r.ok ? r.json() : []).then(a => { (a || []).forEach(n => tem.add(n)); }).catch(() => {});
  }
  window.MEMES_ESPELHO = carregar();
  setInterval(carregar, 10 * 60 * 1000);
})();
