// =====================================================================
// CONFIGURAÇÃO DO PAINEL DE MEMES
// Endereço do projeto Supabase e a chave PÚBLICA (publishable).
// A chave pública PODE ficar no site: quem protege os dados são as regras
// do banco (RLS + funções meme_* que conferem o código do mod).
// NUNCA coloque aqui a chave "secret" ou "service_role".
// =====================================================================
window.MEMES_CFG = {
  SUPABASE_URL: 'https://orhuxmsrdnugpogvtnbg.supabase.co',
  SUPABASE_KEY: 'sb_publishable_Hu4Ns0jDTesWzDmVseAl_Q_ubCJa5wL',
  AVATAR_URL: 'https://plateia-live.github.io/',   // endereço público da página do !avatar, se ela estiver em outro lugar (vazio = avatar.html daqui mesmo)
  CANAL: ''   // nome que aparece no topo do painel (deixe vazio para não mostrar)
};
