// Lê as URLs dos itens (tabela meme_itens, leitura pública) e baixa para midia/ o que ainda não existe.
const fs = require('fs'), path = require('path');
const cfg = fs.readFileSync('config.js', 'utf8');
const URL_SB = cfg.match(/SUPABASE_URL:\s*'([^']+)'/)[1], KEY = cfg.match(/SUPABASE_KEY:\s*'([^']+)'/)[1];
const PASTA = 'midia', MARCA = '/storage/v1/object/public/memes/';
(async () => {
  fs.mkdirSync(PASTA, { recursive: true });
  const r = await fetch(URL_SB + '/rest/v1/meme_itens?select=url', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
  if (!r.ok) throw new Error('meme_itens: HTTP ' + r.status);
  const urls = [...new Set((await r.json()).map(x => x.url).filter(u => u && u.includes(MARCA)))];
  let novos = 0;
  for (const u of urls) {
    const nome = decodeURIComponent(u.split(MARCA)[1].split('?')[0]);
    if (!/^[\w.\-]+$/.test(nome)) { console.log('nome ignorado:', nome); continue; }
    const dest = path.join(PASTA, nome);
    if (fs.existsSync(dest)) continue;
    const a = await fetch(u);
    if (!a.ok) { console.log('falhou', nome, a.status); continue; }
    const buf = Buffer.from(await a.arrayBuffer());
    if (buf.length > 50 * 1024 * 1024) { console.log('grande demais, fica no Supabase:', nome); continue; }
    fs.writeFileSync(dest, buf); novos++; console.log('copiado', nome, buf.length);
  }
  const lista = fs.readdirSync(PASTA).filter(n => n !== 'lista.json').sort();
  fs.writeFileSync(path.join(PASTA, 'lista.json'), JSON.stringify(lista));
  console.log('novos:', novos, 'total:', lista.length);
})().catch(e => { console.error(e); process.exit(1); });
