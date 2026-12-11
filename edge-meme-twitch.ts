// Edge Function "meme-twitch" (Supabase) — deploy SEM verificação de JWT (a Twitch chama aqui direto).
// 1) Login pela Twitch (o mod/dono clica em "Entrar com a Twitch").
// 2) Conectar o canal: a streamer autoriza e a Twitch passa a mandar bits, subs, follow, raid
//    e resgates de pontos para cá (EventSub por webhook). Daqui vira meme_evento (mesma lógica do StreamElements).
// Segredos (Edge Functions → Secrets): TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET. Nada disso vai para o site.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CID = Deno.env.get("TWITCH_CLIENT_ID") ?? "";
const CSEC = Deno.env.get("TWITCH_CLIENT_SECRET") ?? "";
const CALLBACK = `${URL_SB}/functions/v1/meme-twitch`;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sala",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const adm = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });
const anon = createClient(URL_SB, ANON, { auth: { persistSession: false } });

// permissões pedidas à streamer (só leitura) — https://dev.twitch.tv/docs/authentication/scopes/
export const ESCOPOS_CANAL = ["bits:read", "channel:read:subscriptions", "moderator:read:followers", "channel:read:redemptions"];
// eventos assinados (tipo, versão, condição)
const EVENTOS = (b: string) => [
  ["channel.cheer", "1", { broadcaster_user_id: b }],
  ["channel.subscribe", "1", { broadcaster_user_id: b }],
  ["channel.subscription.message", "1", { broadcaster_user_id: b }],
  ["channel.subscription.gift", "1", { broadcaster_user_id: b }],
  ["channel.follow", "2", { broadcaster_user_id: b, moderator_user_id: b }],
  ["channel.raid", "1", { to_broadcaster_user_id: b }],
  ["channel.channel_points_custom_reward_redemption.add", "1", { broadcaster_user_id: b }],
] as const;

async function trocarCodigo(code: string, redirect: string) {
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CID, client_secret: CSEC, code, grant_type: "authorization_code", redirect_uri: redirect }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.message || "a Twitch recusou o login");
  return d as { access_token: string; scope?: string[] };
}
async function usuario(tok: string) {
  const r = await fetch("https://api.twitch.tv/helix/users", { headers: { Authorization: `Bearer ${tok}`, "Client-Id": CID } });
  const d = await r.json();
  if (!r.ok || !d.data?.[0]) throw new Error("não deu para ler a conta da Twitch");
  return d.data[0] as { id: string; login: string; display_name: string };
}
async function tokenApp() {
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CID, client_secret: CSEC, grant_type: "client_credentials" }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.message || "token do app recusado");
  return d.access_token as string;
}
async function helix(tok: string, metodo: string, caminho: string, corpo?: unknown) {
  const r = await fetch(`https://api.twitch.tv/helix/${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${tok}`, "Client-Id": CID, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const t = await r.text();
  let d: any = null; try { d = t ? JSON.parse(t) : null; } catch { /* */ }
  return { ok: r.ok, status: r.status, d };
}
async function conta() {
  const r = await adm.from("meme_twitch_conta").select("*").eq("sala", "principal").eq("id", 1).maybeSingle();
  return r.data as any;
}
async function hmac(segredo: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return "sha256=" + [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const igual = (a: string, b: string) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

// apaga as assinaturas deste app e cria de novo para o canal
async function assinarEventos(b: string, segredo: string) {
  const app = await tokenApp();
  const lista = await helix(app, "GET", "eventsub/subscriptions");
  for (const s of lista.d?.data ?? []) await helix(app, "DELETE", `eventsub/subscriptions?id=${s.id}`);
  const res: Record<string, string> = {};
  for (const [tipo, versao, cond] of EVENTOS(b)) {
    const r = await helix(app, "POST", "eventsub/subscriptions", {
      type: tipo, version: versao, condition: cond, transport: { method: "webhook", callback: CALLBACK, secret: segredo },
    });
    res[tipo] = r.ok ? "ok" : (r.d?.message || `erro ${r.status}`);
  }
  return res;
}

// evento da Twitch → meme_evento (mesma chave do StreamElements, lida aqui no servidor)
async function evento(tipo: string, e: any) {
  const seg = await adm.from("meme_segredo").select("chave_eventos").eq("sala", "principal").eq("id", 1).single();
  const chave = seg.data?.chave_eventos;
  const ev = (evt: string, valor: number, user: string | null, texto: string | null = null) =>
    adm.rpc("meme_evento", { p_chave: chave, p_evento: evt, p_valor: valor, p_usuario: user, p_texto: texto });
  const nome = (x: any) => x?.user_name || x?.user_login || null;
  if (tipo === "channel.cheer") return ev("bits", Number(e.bits) || 1, e.is_anonymous ? "anônimo" : nome(e), e.message || null);
  if (tipo === "channel.subscribe") { if (e.is_gift) return; return ev("sub", 1, nome(e)); }
  if (tipo === "channel.subscription.message") return ev("sub", 1, nome(e), e.message?.text || null);
  if (tipo === "channel.subscription.gift") return ev("subgift", Number(e.total) || 1, e.is_anonymous ? "anônimo" : nome(e));
  if (tipo === "channel.follow") return ev("follow", 1, nome(e));
  if (tipo === "channel.raid") return ev("raid", Number(e.viewers) || 1, e.from_broadcaster_user_name || e.from_broadcaster_user_login);
  if (tipo === "channel.channel_points_custom_reward_redemption.add")
    return adm.rpc("meme__pontos_twitch", { p_usuario: nome(e), p_recompensa: e.reward?.title ?? "", p_texto: e.user_input || null, p_custo: Number(e.reward?.cost) || 0 });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  // ---------- chamadas da Twitch (EventSub webhook) ----------
  const tipoMsg = req.headers.get("Twitch-Eventsub-Message-Type");
  if (tipoMsg) {
    const corpoTxt = await req.text();
    const c = await conta();
    if (!c?.eventsub_segredo) return new Response("sem segredo", { status: 403 });
    const id = req.headers.get("Twitch-Eventsub-Message-Id") ?? "";
    const ts = req.headers.get("Twitch-Eventsub-Message-Timestamp") ?? "";
    const assinatura = req.headers.get("Twitch-Eventsub-Message-Signature") ?? "";
    if (!igual(await hmac(c.eventsub_segredo, id + ts + corpoTxt), assinatura)) return new Response("assinatura inválida", { status: 403 });
    if (Math.abs(Date.now() - Date.parse(ts)) > 10 * 60 * 1000) return new Response("velho", { status: 403 });
    const msg = JSON.parse(corpoTxt);
    if (tipoMsg === "webhook_callback_verification") return new Response(msg.challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
    if (tipoMsg === "revocation") { await adm.from("meme_twitch_conta").update({ eventos_status: { revogado: msg.subscription?.type, motivo: msg.subscription?.status } }).eq("sala", "principal").eq("id", 1); return new Response("ok"); }
    // notificação: ignora repetida (a Twitch pode reenviar)
    const dup = await adm.from("meme_twitch_msgs").insert({ id });
    if (dup.error) return new Response("ok");
    try { await evento(msg.subscription?.type, msg.event ?? {}); } catch (e) { console.error(e); }
    adm.from("meme_twitch_msgs").delete().lt("quando", new Date(Date.now() - 86400000).toISOString()).then(() => {});
    return new Response("ok");
  }

  if (req.method !== "POST") return json({ erro: "use POST" }, 405);
  let corpo: any; try { corpo = await req.json(); } catch { return json({ erro: "json inválido" }, 400); }
  const acao = corpo?.acao;

  // dados públicos para o botão de login
  if (acao === "config") return json({ client_id: CID || null, escopos_canal: ESCOPOS_CANAL });
  if (!CID || !CSEC) return json({ erro: "Falta configurar TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET no Supabase (Edge Functions → Secrets)." }, 400);

  // modo "entrar": login pela Twitch (conta já ligada a alguém do painel)
  // modo "vincular": quem já está logado liga a própria conta da Twitch
  // modo "canal": o dono (logado) pede à streamer para autorizar o canal → eventos direto da Twitch
  if (acao === "login") {
    try {
      const modo = String(corpo.modo || "entrar");
      const t = await trocarCodigo(String(corpo.code || ""), String(corpo.redirect || ""));
      const u = await usuario(t.access_token);
      if (modo === "entrar") {
        const s = await adm.rpc("meme__sessao_twitch", { p_twitch_id: u.id, p_login: u.login });
        if (s.error) return json({ erro: s.error.message }, 403);
        return json({ ...(s.data as any), twitch: u.login });
      }
      const eu = await anon.rpc("meme_eu", { p_token: corpo?.token });
      if (eu.error) return json({ erro: "Entre no painel primeiro (" + eu.error.message + ")" }, 401);
      const me = eu.data as any;
      if (modo === "vincular") {
        const v = await adm.rpc("meme__vincular_twitch", { p_token: corpo.token, p_twitch_id: u.id, p_login: u.login });
        if (v.error) return json({ erro: v.error.message }, 400);
        return json({ ok: true, twitch: u.login });
      }
      if (modo === "canal") {
        if (me.papel !== "dono") return json({ erro: "Só o dono conecta o canal." }, 403);
        const tem = new Set(t.scope ?? []);
        const faltam = ESCOPOS_CANAL.filter((x) => !tem.has(x));
        if (faltam.length) return json({ erro: "Faltou autorizar: " + faltam.join(", ") }, 400);
        const segredo = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
        await adm.from("meme_twitch_conta").upsert({ sala: "principal", id: 1, broadcaster_id: u.id, broadcaster_login: u.login, conectado_por: me.nome, conectado_em: new Date().toISOString(), eventsub_segredo: segredo, eventos_status: null });
        const canal = await assinarEventos(u.id, segredo);
        await adm.from("meme_twitch_conta").update({ eventos_status: canal }).eq("sala", "principal").eq("id", 1);
        await adm.from("meme_twitch").update({ eventsub: true }).eq("sala", "principal").eq("id", 1);
        await adm.rpc("meme__log_srv", { q: me.nome, a: "conectou o canal da Twitch", d: u.login });
        return json({ ok: true, twitch: u.login, canal });
      }
      return json({ erro: "modo desconhecido" }, 400);
    } catch (e) { return json({ erro: String((e as Error).message || e) }, 400); }
  }

  // dono: ver/desligar a conexão do canal
  const eu = await anon.rpc("meme_eu", { p_token: corpo?.token });
  if (eu.error) return json({ erro: eu.error.message }, 401);
  if ((eu.data as any)?.papel !== "dono") return json({ erro: "Só o dono" }, 403);

  if (acao === "status") {
    const c = await conta();
    let ativos: unknown = null;
    if (c?.broadcaster_id) {
      try { const app = await tokenApp(); const l = await helix(app, "GET", "eventsub/subscriptions"); ativos = (l.d?.data ?? []).map((s: any) => ({ tipo: s.type, status: s.status })); } catch { /* */ }
    }
    return json({ conectado: !!c?.broadcaster_id, canal: c?.broadcaster_login ?? null, por: c?.conectado_por ?? null, em: c?.conectado_em ?? null, ativos });
  }
  if (acao === "desconectar") {
    try { const app = await tokenApp(); const l = await helix(app, "GET", "eventsub/subscriptions"); for (const s of l.d?.data ?? []) await helix(app, "DELETE", `eventsub/subscriptions?id=${s.id}`); } catch { /* */ }
    await adm.from("meme_twitch_conta").update({ broadcaster_id: null, broadcaster_login: null, eventsub_segredo: null, eventos_status: null }).eq("sala", "principal").eq("id", 1);
    await adm.from("meme_twitch").update({ eventsub: false }).eq("sala", "principal").eq("id", 1);
    await adm.rpc("meme__log_srv", { q: (eu.data as any).nome, a: "desconectou o canal da Twitch", d: null });
    return json({ ok: true });
  }
  return json({ erro: "ação desconhecida" }, 400);
});
