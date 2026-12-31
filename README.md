# Painel de memes para live (grátis, sem limites)

Um painel na internet onde o streamer e os moderadores colocam **GIFs, imagens, vídeos e sons na live**. Funciona como o Poltergeist, mas é seu e é grátis.

Os alertas aparecem no OBS por uma **Fonte de Navegador**. Os mods **não** precisam de acesso ao seu OBS.

- **Sem limite** de mods, alertas, sons, cenas, posições salvas, animações e automáticos.
- **Bits da Twitch:** o público escolhe o alerta pelo chat (`Cheer100 susto1`).
- **StreamElements:** tip (Pix), sub, sub de presente, follow e raid também podem disparar alertas e roletas.
- **Fila:** um alerta por vez, na ordem em que chegaram, ou todos juntos.
- **Histórico** de quem fez o quê.

Custo: **R$ 0**. Usa o plano grátis do [Supabase](https://supabase.com) (banco + arquivos) e do [GitHub Pages](https://pages.github.com) (o site).

---

## Quem faz o quê

| Quem | O que faz | Onde |
|---|---|---|
| 👑 **Dono** (o streamer) | Instala uma vez, libera os mods, liga a Twitch e o StreamElements | Painel, todas as abas |
| 🛡️ **Mod** | Envia arquivos, monta os alertas (imagem + som + tempo) e dispara durante a live | Painel: 🎮 Ao vivo, 🎬 Alertas e 📁 Arquivos |
| 👀 **Público** | Manda bits no chat com o nome do alerta | Chat da Twitch + página do cardápio |

---

## Preciso pedir acesso a este repositório?

**Não.** Você não precisa ser adicionado aqui nem pedir permissão. Cada streamer tem **a sua própria cópia**, com o seu banco e os seus arquivos, e não vê nada dos outros.

Você precisa de:
- uma conta grátis no **GitHub**;
- uma conta grátis no **Supabase**;
- o **OBS**.

---

## INSTALAÇÃO DO DONO (uma vez só, ~20 min)

### Passo 1: copiar o projeto para o seu GitHub
1. Entre no GitHub com a sua conta.
2. Nesta página do repositório, clique em **Fork** (canto de cima) e depois em **Create fork**. Pronto: você tem uma cópia sua chamada `painel-memes`.
   - Se aparecer o botão **Use this template**, também serve: clique nele, escolha **Create a new repository**, dê o nome `painel-memes`, marque **Public** e crie.
   - Sem fork: use **Code → Download ZIP**, crie um repositório novo **Public** no seu GitHub e envie os arquivos por **Add file → Upload files**.

### Passo 2: criar o banco no Supabase
1. Em https://supabase.com/dashboard, clique em **New project**.
2. Dê um nome, crie uma senha do banco e guarde, escolha a região mais perto e clique em **Create**. Espere uns 2 minutos.
   - O plano grátis permite 2 projetos. Se você já usa um para outra coisa, pode instalar nele: tudo daqui usa nomes que começam com `meme_` e não mexe no resto.
3. Abra o arquivo `setup.sql` do seu repositório e copie tudo.
4. No Supabase, vá em **SQL Editor → New query** e cole.
5. **Crie o seu código de dono:** aperte Ctrl+F, procure `TROQUE_CODIGO_DONO` e troque por um código que só você sabe, por exemplo `Dono-8472-Pipoca`. Anote esse código.
6. Clique em **Run**. Se aparecer um aviso de "destructive operations", confirme com **Run query**. No fim deve aparecer: *"Painel de memes instalado"*.

> **O que é o código de dono?** É a senha que você mesmo inventa no passo 5. Ela serve **uma única vez**, para criar a sua conta de dono no painel (passo 6). Ninguém te manda esse código: é você que escolhe.

### Passo 3: publicar a função de arquivos (Edge Function)
Essa função libera o envio e a exclusão de arquivos. Ela confere o código do mod antes de deixar.
1. No Supabase, vá em **Edge Functions → Deploy a new function → Via Editor**.
2. Nome: `meme-arquivos` (exatamente assim).
3. Apague o código de exemplo, cole todo o conteúdo do arquivo `edge-meme-arquivos.ts` e clique em **Deploy**.
4. Abra a função, vá em **Settings** (ou Details), **desligue** "Verify JWT" / "Enforce JWT verification" e salve.
   - O painel não usa login do Supabase. Quem confere o mod é a própria função.

### Passo 4: ligar o site ao seu banco (`config.js`)
1. No Supabase, vá em **Project Settings → API Keys** e copie a **Publishable key** (começa com `sb_publishable_`).
2. Em **Project Settings → Data API** (ou na página inicial do projeto), copie a **Project URL** (`https://xxxx.supabase.co`).
3. No GitHub, abra o `config.js`, clique no ✏️ e deixe assim:
   ```js
   window.MEMES_CFG = {
     SUPABASE_URL: 'https://SEU-PROJETO.supabase.co',
     SUPABASE_KEY: 'sb_publishable_SUA_CHAVE',
     CANAL: ''   // opcional: nome que aparece no título do painel
   };
   ```
4. Clique em **Commit changes**.

> Essa chave é **pública** de propósito: ela só deixa *ver* os memes. Para mudar qualquer coisa é preciso o código de um mod. **Nunca** coloque a `service_role` / `secret key` aqui.

### Passo 5: colocar o site no ar (GitHub Pages)
1. No seu repositório, vá em **Settings → Pages**.
2. Em Source escolha **Deploy from a branch**, depois Branch **main** e pasta **/ (root)**, e clique em **Save**.
   - Se o GitHub pedir para ativar o Actions (acontece em fork), vá na aba **Actions** e clique em **I understand… enable**.
3. Espere 1 a 2 minutos. Seus links serão:
   - Painel (você e os mods): `https://SEU-USUARIO.github.io/painel-memes/painel.html`
   - Overlay (só no OBS): `https://SEU-USUARIO.github.io/painel-memes/overlay.html`
   - Cardápio (público): `https://SEU-USUARIO.github.io/painel-memes/cardapio.html`

### Passo 6: virar dono
1. Abra o link do **painel** e clique em **"Sou o dono e é a primeira vez"**.
2. Preencha:
   - **código de dono:** o que você criou no passo 2;
   - **seu nome:** como vai aparecer no histórico;
   - **seu código pessoal:** mínimo 6 caracteres. É com ele que você entra daqui pra frente.
3. Clique em **Criar dono e entrar**. A partir daí o código de dono não serve mais: o painel já tem dono.

### Passo 7: OBS
1. Na cena da live, clique em **+ → Navegador** e dê o nome `Memes`.
2. Desmarque **Arquivo local**. Em URL, cole o link do **overlay**. Largura **1920**, Altura **1080**.
3. Marque **Controlar áudio pelo OBS**.
4. Deixe **"Desligar fonte quando não estiver visível" desmarcado**. Se ficar marcado, a fila, os bits e os automáticos param.
5. Coloque a fonte **acima** do jogo e da câmera.
6. Para ouvir os alertas no seu fone: abra **Propriedades avançadas de áudio** e coloque a fonte Memes em **Monitorar e enviar**.
7. Abra o overlay **só no OBS**. Duas cópias abertas (OBS + navegador) criam duas filas.

**Teste:** coloque `?teste=1` no fim do link do overlay. Aparece uma borda verde e o status. Depois tire.

**Se a fonte ficar preta**, isso depende do PC e da placa de vídeo de cada um. Tente nesta ordem:
1. Botão direito na fonte → **Propriedades → Atualizar cache da página atual**.
2. **Arquivo → Configurações → Avançado** → desmarque **Ativar aceleração de hardware da fonte de navegador** → feche e abra o OBS.
3. Use arquivos leves: GIF ou WebM até 720p e até 10 MB.

### Passo 8: liberar os mods
1. No painel, vá em **⚙️ Configurações → Moderadores**.
2. Digite o nome do mod, clique em **gerar código** e depois em **Liberar**.
3. Mande para o mod, no privado: o link do **painel**, o **nome** e o **código**.
   - Para tirar alguém, use **remover**.
   - Para trocar o código de alguém, libere de novo com o mesmo nome.

---

## USO NO DIA A DIA

### 📁 Arquivos (dono e mods)
- Arraste imagens, GIFs, vídeos (WebM/MP4) e sons (MP3/OGG/WAV), até 15 MB cada.
- Imagens PNG/JPG/WebP têm o **fundo tirado automaticamente**, e você ajusta antes de salvar.
  - Na primeira vez a IA demora (baixa o modelo). Depois fica rápido.
- ▶/⏸ ouve um som, ✂️ recorta o fundo de novo, 🗑 apaga.

### 🎬 Alertas (dono e mods)
Um **alerta** é: imagem/GIF + som + tempo na tela + nome.
1. Dê um nome curto, por exemplo `susto1`. Esse é o nome que o público digita.
2. Escolha a imagem (ou "só som") e o som.
3. **Tempo na tela:** no automático, é a duração do áudio + 1 s, para não cortar a última palavra. Desmarque para digitar.
4. **Bits:** o preço para o público (ex.: 100). Vazio = só os mods disparam.
5. Use ⚡ testar, ⏹ parar, ✏️ editar e 🗑 remover.

### 🎮 Ao vivo (dono e mods)
- **▶ fila:** entra na fila e toca quando o anterior acabar.
- **⚡ agora:** fura a fila e toca na hora.
- **📌:** o alerta fica fixo na tela até você tirar.
- **⏹:** tira o alerta da tela na hora (e da fila).
- **Fila da live:**
  - mostra o que está tocando, quem mandou e quem está esperando;
  - ✖ tira um alerta da fila, ⏭ pula o atual, 🧹 limpa a fila;
  - modo 🧍 **um por vez** ou 👯 **todos juntos**.
- **🎧 ouvir aqui no painel:** você escuta no seu fone o mesmo som que está tocando na live.
- **● Na live agora / 📺 Tela da live:**
  - mostra só o que está aparecendo de verdade;
  - para mudar a posição de um alerta, escolha ele em **Posicionar**. Ele aparece tracejado só no painel. Arraste para mover; a bolinha azul ou a roda do mouse mudam o tamanho.
- **⛔ ESCONDER TUDO** é a emergência. **↩️ TRAZER DE VOLTA** desfaz.
- **Cenas, posições salvas e animação (keyframes)** ficam ao lado da tela.

### 🎡 Roleta de prêmios (dono e mods)
> **Quem mexe em quê:** mod gira e adiciona/tira itens. Chance, limite, o que faz girar sozinha, pausas, tamanho, posição, apagar roleta e liberar pausa são só do dono.

1. Na aba **🎡 Roleta**, dê um nome e adicione os itens (**➕ item** ou Enter). As cores vêm sozinhas.
2. Em cada item:
   - **Chance**: normal, alta (2x), baixa ou bem baixa. O item continua na roda, só cai menos.
   - **Limite**: "cai **2**x → descansa **3**" quer dizer que, depois de cair 2 vezes, o item fica apagado (💤) por 3 rodadas e não pode cair. É bom para "dose" em live alcoólica.
3. **Prévia na tela da live**: arraste a roleta até onde ela deve aparecer. A bolinha verde ou o controle **Tamanho** mudam o tamanho.
4. **O que faz girar sozinha** (opcional): 💎 bits, 💰 Pix/doação, ⭐ sub, 🎁 sub de presente, ❤️ follow e 🚀 raid, cada um com um valor mínimo.
5. **Pausas** (opcional):
   - "Depois de cada giro automático, pausar X min".
   - "Se chegar Pix de R$80 ou mais → pausar 20 min".
   - "🎯 Meta: quando os Pix somarem R$100 → pausar a roleta 30 min" (a soma recomeça depois e aparece no painel).
   - **Pausa por item**: "se cair **Dose** **3** vezes em **20** min → pausar esse item por 30 min" (fica na roda, mas não cai) ou "→ diminuir a chance dele". Sem os minutos da janela, conta desde o começo da live (ou o último ↺ zerar). O card mostra a contagem (🔢 Dose: 2 de 3).
   - Durante a pausa da roleta, os giros automáticos ficam **guardados** e o dono solta depois com **girar 1 guardado**. Também dá para **liberar agora** a pausa.
6. **▶ girar** entra na fila. **⚡ girar agora** gira na hora. O giro manual de mod funciona mesmo com a roleta em pausa.
- O sorteio é feito no servidor (respeita chance, limite e pausa). A roleta gira 2 a 3 s e para no item sorteado. O resultado fica 4,5 s na live e aparece no painel.
- **↺ zerar** limpa contagens, descansos e pausa (bom no começo de cada live).
- Os gatilhos automáticos usam o widget do StreamElements (seção abaixo). Para bits na roleta, o público manda `Cheer100 nome-da-roleta`.
- Pix só chega se a sua plataforma de Pix aparecer como **tip** no StreamElements (o Pix do próprio StreamElements aparece). Se você usa LivePix ou outra, confira se ela manda o evento para o StreamElements.

### 🧲 Modo ímã: imagem segue o rosto (dono e mods)
1. No formulário do alerta, escolha uma imagem/GIF e marque **🧲 Seguir rosto**.
2. Use os botões (🎩 na cabeça, 🕶 no rosto, ➡️ do lado…) ou **arraste a imagem** na prévia. A roda do mouse muda o tamanho.
3. **📷 testar com a minha câmera**: qualquer mod com câmera vê a IA achando o rosto e a imagem grudando. Sem câmera, aparece um rosto de exemplo.
4. **📺 Onde a câmera aparece na live**: arraste o quadro verde até onde a câmera fica na cena (ou use canto/tela inteira) e clique em **salvar câmera**. Mude quando trocar de cena.
5. Salve o alerta. Quando ele aparecer, o overlay liga a câmera, acha o rosto e a imagem acompanha a pessoa. A câmera é solta 20 s depois que o último alerta com ímã sai da tela.

**No OBS (uma vez só):**
- O overlay precisa poder abrir a câmera. Feche o OBS, clique com o botão direito no atalho → **Propriedades** → em **Destino**, depois das aspas, acrescente ` --enable-media-stream --use-fake-ui-for-media-stream`. Abra o OBS por esse atalho.
- No Windows, quase toda webcam só pode ser usada por **um programa por vez**. Se o painel mostrar "câmera em uso pelo OBS", ligue a **Câmera Virtual** do OBS (botão "Iniciar câmera virtual") e escreva `OBS Virtual Camera` em **câmera usada no OBS**. Nesse caso, a câmera virtual é a tela inteira da live: deixe o quadro em **tela inteira**.
- O status ("câmera OK", "rosto achado", quadros/s) aparece no próprio formulário quando um alerta com 🧲 está na tela.
- A IA roda no PC da live (grátis, nada é enviado para fora). 15 quadros/s ou mais já fica bom.

### 💬 Texto no alerta
No formulário do alerta, preencha **Texto na tela** e escolha cor, tamanho e posição (embaixo, em cima ou no meio da imagem). Num alerta só de som, o texto aparece sozinho no meio.

### 💎 Bits do público (Twitch), só o dono configura
1. Vá em **⚙️ Configurações → Twitch**. Em Canal, digite o seu canal na Twitch, marque **Ligado** e **Bits** e clique em **Salvar**.
2. O público manda no chat `Cheer100 susto1`. Se o valor for **igual ou maior** que o preço, o alerta entra na fila.
3. Cheer sem nome usa a regra de **valor automático** (ex.: bits ≥ 500 → "explosão"), se você criar uma.
4. Divulgue o **cardápio** (link público com os preços) num painel da Twitch ou no bot.
- O overlay lê o chat sozinho, sem bot e sem login, mas precisa estar aberto no OBS.

### 🟣 Login e eventos direto da Twitch (opcional, recomendado)
Com isso o dono e os mods entram com a conta da Twitch (sem código), e a Twitch manda **bits, subs, subs de presente, follows, raids e resgates de pontos** direto para o painel.
1. Entre em **dev.twitch.tv/console** (com a sua conta da Twitch; precisa ter a verificação em duas etapas ligada) → **Register Your Application**.
   - Name: qualquer nome único (ex.: `paineldememes-seunome`).
   - OAuth Redirect URLs: o link do seu painel, exatamente: `https://SEU-USUARIO.github.io/painel-memes/painel.html`.
   - Category: **Broadcaster Suite**. Client Type: **Confidential**. Clique em **Create**.
2. Clique em **Manage**: copie o **Client ID** e clique em **New Secret** para gerar o **Client Secret**. Não mande o secret para ninguém.
3. No Supabase: **Edge Functions → Secrets** → adicione `TWITCH_CLIENT_ID` e `TWITCH_CLIENT_SECRET` com esses valores.
4. **Edge Functions → Deploy a new function → Via Editor**: nome `meme-twitch`, cole o conteúdo de `edge-meme-twitch.ts`, **Deploy**. Depois, em **Details**, desligue **Verify JWT** (a Twitch chama essa função direto) e salve.
5. No painel, **⚙️ Configurações → 🟣 Canal da Twitch → Conectar o canal** (logado na Twitch com a conta do canal). Pronto.
6. Cada pessoa: entra uma vez com nome e código, clica em **🟣 ligar Twitch** no topo, e daí em diante usa **🟣 Entrar com a Twitch**. O dono também pode liberar o login da Twitch de um mod em **👥 Moderadores → 🟣 Twitch**.
7. Com o canal conectado, copie de novo o widget do StreamElements (ele passa a mandar só Pix/tip, para não duplicar).
8. Pontos do canal: crie a recompensa na Twitch com o **mesmo nome** de uma roleta (gira a roleta) ou de um alerta (dispara o alerta).

### Tip / sub / sub de presente / follow / raid / bits da roleta (StreamElements), opcional
1. Em **⚙️ Configurações → Valor automático**, crie as regras (ex.: sub → "festa").
2. Abra **Código do widget do StreamElements** e copie.
3. No StreamElements, vá em **Overlays**, abra o seu overlay e clique em **+ → Custom widget → Open editor**.
4. Na aba **JS**, cole o código. Na aba **Fields**, cole `{}`. Depois clique em **Done** e **Save**.
5. A chave dentro desse código é **secreta**: não mostre na live.
6. **Já tinha colado o widget antes?** Copie o código de novo e substitua. A versão nova manda também os bits (para a roleta) e separa **sub de presente** de sub normal. Para alertas de presente, crie uma regra "sub de presente".

### ⏰ Automáticos
Em **⚙️ Configurações → Automáticos**, escolha um alerta para aparecer sozinho a cada X minutos. Ele entra na fila.

---

## Problemas comuns

| Problema | O que fazer |
|---|---|
| "Código de dono errado" | Use exatamente o que você colocou no lugar de `TROQUE_CODIGO_DONO`. |
| "O painel já tem dono" | O dono já foi criado. Entre com o nome + código pessoal. Para trocar de dono, veja abaixo. |
| Esqueci o código de dono | Ele só serve antes de existir dono. Veja "Trocar o dono" abaixo. |
| Painel fica em "entrando…" | Desative AdBlock e bloqueadores para o site e confira a internet. |
| Não ouço o teste | Marque 🎧 no Ao vivo. Para ouvir pelo OBS, coloque a fonte em **Monitorar e enviar**. |
| "O overlay do OBS não está aberto" | Abra o OBS com a fonte Memes ativa. |
| Projeto do Supabase pausou | O plano grátis pausa após 7 dias sem uso. Vá em supabase.com/dashboard → **Restore**. |

### Trocar o dono / criar um novo código de dono
No **SQL Editor** do Supabase, troque `NOVO-CODIGO` pelo código que quiser e rode:
```sql
-- remove o dono atual (os mods e os alertas continuam)
delete from public.meme_mods where papel = 'dono';
-- define um novo código de dono
update public.meme_segredo set codigo_dono_hash = extensions.crypt('NOVO-CODIGO', extensions.gen_salt('bf')) where id = 1;
```
Depois, no painel, use **"Sou o dono e é a primeira vez"** de novo.

---

## Arquivos do projeto

| Arquivo | Para que serve |
|---|---|
| `painel.html` | Painel do dono e dos mods (PC ou celular). |
| `overlay.html` | Vai no OBS (Fonte de Navegador 1920x1080). Mostra os alertas, toca os sons e cuida da fila. |
| `plateia.html` | 🪑 Plateia do chat: quem fala no chat vira um boneco na parte de baixo da live. O overlay abre sozinho; liga na aba **Plateia** do painel. |
| `avatar.html` | Página do `!avatar`: o público monta o boneco, digita o nick da Twitch e salva. O dono escolhe no painel quem pode usar (ninguém, só nicks de teste ou todo mundo). |
| `avatar-opcoes.js` | Listas de opções do boneco 3D. Para criar uma opção nova, coloque no **fim** da lista: a posição fica gravada nos bonecos salvos. |
| `avatar-base.js`, `avatar-rosto.js`, `avatar-cabelo.js`, `avatar-roupa.js`, `avatar-coisas.js` | O desenho em 3D de cada opção. |
| `avatar.js` | Junta tudo, ilumina e tira as fotos do boneco que a página e a plateia usam. |
| `avatar-foto.js` | "Usar minha foto": lê o rosto no próprio aparelho (a foto não é enviada) e monta um boneco parecido. |
| `avatar-reserva.webp` | Bonecos prontos, para computador sem placa de vídeo. |
| `vendor/three-avatar.min.js` | [three.js](https://threejs.org/) (licença MIT), só com o que o boneco usa. |
| `avatar-pecas.js` | Peças do boneco modeladas com IA ([TripoSG](https://github.com/VAST-AI-Research/TripoSG), licença MIT) a partir de desenhos nossos. |
| `cardapio.html` | Página pública com os alertas e os preços em bits. |
| `config.js` | Endereço do **seu** Supabase + chave pública. |
| `setup.sql` | Cria tudo no banco (rode uma vez). No fim tem como desinstalar. |
| `edge-meme-arquivos.ts` | Função do servidor que libera o envio e a exclusão de arquivos. |
| `edge-meme-twitch.ts` | Função do servidor do login pela Twitch e dos eventos do canal (opcional). |

## Segurança
- Mods **não** têm conta no Supabase: entram com nome + código que o dono cria.
- Toda alteração passa por funções que conferem o código e gravam no histórico.
- A chave pública só deixa ver os memes. Escrita direta, leitura de mods/códigos/histórico e upload direto são bloqueados.
- O código de dono e a chave do StreamElements ficam só no banco. O código de dono é salvo embaralhado (hash).

## Limites do plano grátis do Supabase
- 1 GB de arquivos e 5 GB/mês de download. Prefira GIFs e vídeos leves.
- Tempo real: 200 conexões ao mesmo tempo e 2 milhões de mensagens/mês.
- O projeto pausa após 7 dias sem uso (é só clicar em **Restore**).

## Licença das peças usadas
- Recorte de fundo: [@imgly/background-removal](https://github.com/imgly/background-removal-js) (AGPL-3.0), carregado direto da CDN.
- Banco/arquivos: [supabase-js](https://github.com/supabase/supabase-js) (MIT).
