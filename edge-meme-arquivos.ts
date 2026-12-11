// Edge Function "meme-arquivos" (Supabase)
// Confere o token do mod e: (a) gera link assinado para upload no bucket "memes";
// (b) apaga meme (linha + arquivo); (c) apaga cena (linhas + arquivos).
// A chave service_role fica SÓ aqui no servidor (variável de ambiente), nunca no site.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sala",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const TIPOS = /^(image\/(gif|png|webp|jpeg|apng)|video\/(webm|mp4)|audio\/(mpeg|mp3|ogg|wav|x-wav|webm|aac|mp4))$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erro: "use POST" }, 405);
  let corpo: any;
  try { corpo = await req.json(); } catch { return json({ erro: "json inválido" }, 400); }
  const { token, acao } = corpo ?? {};
  // sala (painel) de quem chamou: vai junto para o banco conferir o token na sala certa
  const sala = String(req.headers.get("x-sala") || "principal").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30) || "principal";
  const anon = createClient(URL_SB, ANON, { auth: { persistSession: false }, global: { headers: { "x-sala": sala } } });
  const adm = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });

  // valida o mod
  const eu = await anon.rpc("meme_eu", { p_token: token });
  if (eu.error) return json({ erro: eu.error.message }, 401);

  if (acao === "assinar") {
    const tipo = String(corpo.tipo || "");
    if (!TIPOS.test(tipo)) return json({ erro: "tipo de arquivo não permitido" }, 400);
    const ext = String(corpo.ext || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
    const caminho = `${sala === "principal" ? "" : sala + "/"}${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const r = await adm.storage.from("memes").createSignedUploadUrl(caminho);
    if (r.error) return json({ erro: r.error.message }, 500);
    const url = adm.storage.from("memes").getPublicUrl(caminho).data.publicUrl;
    return json({ caminho, tokenUpload: r.data.token, url });
  }

  if (acao === "apagar_item") {
    const r = await anon.rpc("meme_item_del", { p_token: token, p_id: corpo.id });
    if (r.error) return json({ erro: r.error.message }, 400);
    if (r.data) await adm.storage.from("memes").remove([r.data]);
    return json({ ok: true });
  }

  if (acao === "apagar_cena") {
    const r = await anon.rpc("meme_cena_del", { p_token: token, p_cena: corpo.id });
    if (r.error) return json({ erro: r.error.message }, 400);
    if (Array.isArray(r.data) && r.data.length) await adm.storage.from("memes").remove(r.data);
    return json({ ok: true });
  }

  return json({ erro: "ação desconhecida" }, 400);
});
