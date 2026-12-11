// SALAS: o mesmo site atende vários streamers. Cada um tem a sua sala no banco.
// overlay/cardápio: a sala vem do link (?s=nome). Sem ?s= = sala "principal".
// painel: a sala vem do link ou fica guardada depois do login (o código do mod diz a sala).
(function () {
  const limpa = v => String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
  let s = limpa(new URLSearchParams(location.search).get('s'));
  if (!s && /painel\.html$|\/$/.test(location.pathname)) { try { s = limpa(localStorage.getItem('meme_sala')); } catch {} }
  const C = window.MEMES_CFG = window.MEMES_CFG || {};
  C.SALA = s || 'principal';
  C.PRINCIPAL = C.SALA === 'principal';
  // cabeçalho que o banco usa para saber a sala (funções e uploads)
  C.CAB = { 'x-sala': C.SALA };
  // complemento para links (?s=nome) — vazio na sala principal
  C.QS = C.PRINCIPAL ? '' : 's=' + encodeURIComponent(C.SALA);
  // nome do canal de tempo real (fila/telinha) — separado por sala
  C.CANAL_FILA = C.PRINCIPAL ? 'memes-fila' : 'memes-fila-' + C.SALA;
  // tempo real: ignora mudanças de outras salas (o banco manda tudo; aqui filtra pela coluna sala)
  C.prenderSala = sb => {
    const ch0 = sb.channel.bind(sb);
    sb.channel = (...a) => {
      const c = ch0(...a), on0 = c.on.bind(c);
      c.on = (tipo, filtro, cb) => on0(tipo, filtro, tipo === 'postgres_changes'
        ? (p => { const r = p && p.new; if (r && r.sala && r.sala !== C.SALA) return; cb(p); })
        : cb);
      return c;
    };
    return sb;
  };
})();
