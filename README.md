# Painel de memes ZAEL_BR (grátis, sem limites)

Alternativa própria ao Poltergeist. Você e os mods controlam memes (GIF, PNG, WebP, WebM, MP4) e sons pela internet; eles aparecem na live por uma **Fonte de Navegador** do OBS. Mod **não** tem acesso ao seu OBS.

**Sem limite** de mods, elementos na tela, sons, cenas, presets, keyframes, gatilhos e regras de bits/tip/sub. O único teto é o do plano grátis do Supabase (fim do arquivo).

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `overlay.html` | Vai no OBS (Fonte de Navegador 1920x1080). Só mostra. |
| `painel.html` | Onde você e os mods controlam tudo (PC ou celular). |
| `config.js` | Endereço do Supabase + chave **pública**. Já preenchido. |
| `setup.sql` | Banco (já aplicado). Backup e instruções para remover. |
| `edge-meme-arquivos.ts` | Função do servidor que libera upload/apaga arquivos (já publicada). |

## Como funciona

```
Mod (painel.html) ──▶ funções meme_* (conferem o código do mod) ──▶ Supabase (banco + arquivos)
StreamElements (widget) ──▶ meme_evento (chave secreta) ──────────────┘        │ tempo real
OBS (overlay.html, Fonte de Navegador) ◀───────────────────────────────────────┘
```

**Segurança:** fica no projeto Supabase que você já tem, mas isolado (tabelas `meme_*`, bucket `memes`). Mods **não** ganham conta no Supabase: entram com **nome + código** que você cria. Sem código válido, ninguém altera nada; a chave pública só deixa *ver* os memes. Testado: escrita direta, leitura de mods/log/segredos e upload direto são bloqueados.

---

## PASSO A PASSO DO ZAEL (uma vez só)

### 1. Colocar o painel num link (GitHub Pages, grátis)
1. https://github.com/new → nome `painel-memes` → **Public** → **Create repository**.
2. **uploading an existing file** → arraste `overlay.html`, `painel.html`, `config.js` → **Commit changes**.
3. **Settings → Pages** → Branch `main`, pasta `/ (root)` → **Save**. Espere 1-2 min.
4. Links:
   - Painel: `https://zael20.github.io/painel-memes/painel.html`
   - Overlay: `https://zael20.github.io/painel-memes/overlay.html`

> Precisa ser público para o Pages grátis. Esses 3 arquivos não têm senha nem chave secreta.

### 2. Virar dono
1. Abra o link do painel → clique **"Sou o dono e é a primeira vez"**.
2. Código de dono: o que o Claude te passou na conversa.
3. Seu nome (ex.: `ZAEL`) e crie seu código pessoal (mín. 6, guarde bem).
4. **Criar dono e entrar**. O código de dono só funciona uma vez.

### 3. Liberar mods (quantos quiser)
1. Seção **Moderadores** → nome do mod → **gerar código** → **Liberar**.
2. Mande para o mod, no privado: link do painel, nome e código.
3. Para tirar alguém: **remover**. Para trocar o código: libere de novo com o mesmo nome.

### 4. OBS
1. Cena do jogo → **+** → **Navegador** → nome `Memes`.
2. Desmarque **Arquivo local**. URL = link do **overlay**. Largura **1920**, Altura **1080**.
3. Marque **Controlar áudio pelo OBS** (som dos memes vai para o mixer).
4. Deixe **"Desligar fonte quando não visível" desmarcado** (senão gatilhos e bits param).
5. Coloque a fonte **acima** do jogo e da câmera.

### 5. Testar
1. No OBS, use o link do overlay com `?teste=1` no fim → borda verde + "tempo real: SUBSCRIBED".
2. No painel, envie um GIF → **MOSTRAR** → aparece no OBS em ~1 s.
3. Arraste o GIF na prévia → mexe no OBS.
4. Funcionou? Tire o `?teste=1`.

### Se a fonte ficar PRETA (já aconteceu no seu PC)
Teste depois de cada passo:
1. Botão direito na fonte → **Propriedades** → **Atualizar cache da página atual**.
2. **Arquivo → Configurações → Avançado** → desmarque **Ativar aceleração de hardware da fonte de navegador** → OK → **feche e abra o OBS**. (Mais provável na GTX 750.)
3. Use memes leves: GIF/WebM até 720p e até 10 MB.
4. Continuou? Mande print + log (**Ajuda → Arquivos de log → Enviar o log atual**).

A overlay é leve de propósito: só imagem, vídeo e áudio, sem blur/sombra/efeitos, fundo transparente.

### 6. Bits com o público escolhendo o meme (Twitch)
1. No painel, selecione um meme → **Preço em bits** (ex.: 100). Vazio = não está à venda.
2. Card **Twitch** → Canal = seu canal na Twitch → marque **Ligado** e **Bits** → **Salvar Twitch**.
3. O público manda no chat: `Cheer100 risada` (cheer + nome do meme). Se o valor for igual ou maior que o preço, o meme aparece na live.
4. Cheer sem nome de meme usa as **regras de bits** (card "Bits / tip / sub"), se você criar alguma.
5. Divulgue o **cardápio** (lista pública com preços): `https://zael20.github.io/painel-memes/cardapio.html` (coloque num painel da Twitch ou no comando do bot).
6. Extra: comando `!meme nome` no chat (você escolhe quem pode: só mods, VIPs, subs ou todos) e pontos do canal (recompensa com texto).
O overlay lê o chat sozinho, sem bot e sem login. Ele precisa estar aberto no OBS.

### 7. Tip / sub / follow / raid (StreamElements)
1. No painel (só o dono vê): **Bits / tip / sub** → escolha o evento, valor mínimo, meme e duração → **Criar regra**.
   Ex.: bits ≥ 100 → "risada" 6 s; bits ≥ 1000 → "explosão" 10 s. Vale a de **maior mínimo alcançado**.
2. Abra **Código do widget para o StreamElements** e copie o JS.
3. StreamElements → **Streaming tools → Overlays** → abra o overlay que já está no seu OBS (ou crie um 1920x1080).
4. **+ (Add widget) → Static / Custom → Custom widget** → **Open editor**.
5. Aba **JS**: apague tudo e cole. Aba **Fields**: cole `{}`. Abas HTML e CSS: podem ficar vazias. **Done** → **Save**.
6. Teste: no editor do SE, **Emulate → Cheer** (100 bits) → o meme aparece no overlay de memes.
7. A chave dentro desse JS é secreta: não mostre na live nem mande para ninguém.

---

## PASSO A PASSO DO MOD

1. Abra o link do painel que o ZAEL mandou (PC ou celular).
2. Digite **nome** e **código** que ele te passou → **Entrar**.
3. **Enviar meme:** arraste GIF/PNG/WebM/MP3 em "Enviar memes". Ele entra **escondido**.
4. **Posicionar:** arraste na prévia. Bolinha azul ou roda do mouse = tamanho. Sliders = rotação, opacidade, volume.
5. **MOSTRAR / ESCONDER** coloca e tira da live.
6. **⚡ mostrar por X s**: aparece e some sozinho.
7. **Sons:** ▶ toca na live, ■ para.
8. **Cenas:** seletor "Cena na live" no topo. Memes "(todas as cenas)" aparecem sempre.
9. **Presets:** salve posições com um nome; **aplicar** volta tudo como estava.
10. **Animação:** grave keyframes (posição/tamanho/rotação/opacidade em cada tempo) → ▶ prévia. Roda na live enquanto o meme estiver visível.
11. **Gatilhos:** meme ou som "a cada X min por Y s", sozinho.
12. **ESCONDER TUDO** (vermelho): emergência.
13. **Histórico:** quem fez o quê.

Nada de conteúdo que quebre as regras da Twitch/YouTube/TikTok. A responsabilidade da live é do ZAEL.

---

## Limites do plano grátis do Supabase (o mesmo projeto do trabalho divide isso)
- 1 GB de arquivos e 5 GB/mês de download de arquivos (o OBS baixa cada meme uma vez; prefira GIFs pequenos).
- Tempo real: 200 conexões simultâneas, 2 milhões de mensagens/mês.
- Projeto grátis **pausa após 7 dias sem uso**. Se pausar: supabase.com/dashboard → **Restore**.

## Remover tudo um dia
Veja o bloco "DESINSTALAR" no fim do `setup.sql`. Só afeta o que começa com `meme`.

## Fila de alertas e papéis (atualizado 10/12)

- **Mods** usam 🎮 Ao vivo, 🎬 Alertas e 📁 Arquivos (enviam, juntam imagem + som + tempo, editam e apagam). Só a aba ⚙️ Configurações é do dono.
- **▶ fila**: o alerta entra na fila e toca quando o anterior terminar. Vale para mods, bits, automáticos e StreamElements.
- **⚡ agora**: fura a fila e toca na hora, por cima.
- Modo **🧍 um por vez** (padrão) ou **👯 todos juntos** na caixa "Fila da live". ✖ tira um da fila, ⏭ pula o atual, 🧹 limpa.
- **⛔ ESCONDER TUDO** tira tudo, para os sons e limpa a fila. **↩️ TRAZER DE VOLTA** mostra de novo o que estava 📌 fixo.
- A fila vive no overlay do OBS: deixe o overlay aberto **só no OBS** (duas cópias abertas = duas filas).
