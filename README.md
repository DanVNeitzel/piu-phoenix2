# PIUWeb · Phoenix 2

**Versão 0.8.253 · Atualizado em 11/12/2026**

Simulador de ritmo para navegador com interface inspirada no Pump It Up Phoenix 2, Basic Mode e Full Mode, perfis locais, seleção de músicas e dificuldades e controles por teclado ou toque. Inclui partidas online via WebRTC, BGA em vídeo, conquistas animadas e backup criptografado dos jogadores. O projeto usa a engine **PIURED** para carregar os charts e executar as partidas.

Nesta branch, `npm run build:hostinger` gera uma distribuição PHP separada, com arquivos criptografados fora da pasta pública e chave no servidor. Consulte a [instalação, os limites de proteção e os testes para Hostinger](docs/hostinger-php.md). O conteúdo recebido pelo navegador continua extraível; a variante não promete impedir toda cópia.

## Preview

Capturas da **versão 0.8.214**, geradas localmente em **08/12/2026** com um navegador isolado. A seleção, a gameplay e os resultados do Full Mode usam **Final Audition 2**, de **BanYa**, com a noteskin **PHOENIX 2**. O perfil **Jogador Phoenix** é criado somente na sessão de demonstração, começando com **0 pontos de Pumbility** e o título **BEGINNER**. A gameplay e o resultado usam **AUTOPLAY**, sem gravar recordes, histórico ou contador de partidas. A conquista de título é uma demonstração visual, sem conceder progresso ao perfil.

### Tela inicial

![Tela inicial do PIUWeb Phoenix com logo e botão para ativar](docs/images/tela-inicial.webp)

### Ready e jogador selecionado

![Tela Ready com o perfil local selecionado e entrada no jogo](docs/images/ready.webp)

### Seleção de perfis

![Seleção com avatar, nome, título e Pumbility do perfil criado; PIUWeb sem progressão](docs/images/selecao-perfis.webp)

### Criação de perfil

![Modal separada para criar perfil com nome e escolha entre 30 avatares iniciais](docs/images/criar-perfil.webp)

### Basic Mode no celular

![Basic Mode em retrato, com os rótulos EASY, NORMAL e HARD em uma linha](docs/images/basic-mode.webp)

### Seleção de música

![Carrossel de músicas com Final Audition 2 selecionada](docs/images/selecao-musica.webp)

### Perfil, Pumbility e títulos

![Perfil local com Pumbility, título equipado e acesso às abas de títulos, ranking, metas e Game Shop](docs/images/perfil-jogador.webp)

### Game Shop

![Game Shop com catálogo de avatares e saldo do perfil local](docs/images/game-shop.webp)

### Seleção de nível

![Seleção de dificuldade Single e Double com confirmação da partida](docs/images/selecao-nivel.webp)

### Jogando com BGA DARK

![Partida com vídeo PHOENIX 2 escurecido, notas, julgamento e barra de vida](docs/images/jogando.webp)

### BGA ON

![Gameplay com vídeo PHOENIX 2 e logo pulsante, sem a camada escura do modo DARK](docs/images/bga-on.webp)

### BGA OFF

![Gameplay com o banner estático de Final Audition 2 no fundo](docs/images/bga-off.webp)

### Score

![Resultado da partida com pontuação, julgamentos e comparação com recorde pessoal](docs/images/score.webp)

### Command Window e AUTOPLAY

![Opção AUTOPLAY no Command Window do celular](docs/images/command-window.webp)

### Gameplay no celular em paisagem

![Touchpads nas laterais, noteskin PHOENIX 2 e indicação de AUTOPLAY abaixo do combo](docs/images/jogando-mobile.webp)

### Resultado no celular em paisagem

![Pontuação, precisão, grade, julgamentos e ações visíveis sem rolagem](docs/images/score-mobile.webp)

### Novo título no desktop

![Apresentação NEW TITLE com título centralizado e personagem PHOENIX 2](docs/images/novo-titulo.webp)

### Novo título no celular

![Apresentação de novo título em retrato com personagem na parte inferior](docs/images/novo-titulo-mobile.webp)

As capturas são geradas por `python scripts/capture-readme.py` (requer Playwright, Chromium, Pillow e a biblioteca local `../piu-songs`). O script usa um perfil de navegador temporário e não grava recordes, histórico ou partidas. As imagens são salvas em WebP em `docs/images/`.

## Recursos

- Idioma da interface nas Configurações: **Português (Brasil)** por padrão, **English** e **Español**, com troca imediata e escolha salva no navegador.
- Abertura arcade com tela Ready, efeitos sonoros e seleção de jogadores.
- Perfis locais com nome e 30 avatares iniciais, além de avatares adicionais na Game Shop; criação em uma modal separada da seleção. Cada jogador mantém seus recordes, histórico, contador e conquistas.
- **PIUWeb** inicia em **Basic Mode**, com catálogo inicial PHOENIX 2 e até três dificuldades Single: **EASY**, **NORMAL** e **HARD**. Os orbs identificam as dificuldades por cor e o ajuste de velocidade começa em X2.
- Perfis criados entram diretamente no **Full Mode**. PIUWeb também pode desbloquear o Full Mode com a sequência **Z, Q, S, E, C, E, S, Q, Z** ou pelo botão de desbloqueio. Selecionar PIUWeb novamente reinicia o Basic Mode.
- Pumbility, emblemas, títulos equipáveis e ranking local são exclusivos dos perfis criados. PIUWeb não tem título inicial, pontos de Pumbility ou promoções.
- Seleção de músicas por canais, com preview de áudio e favoritos.
- Ao avançar ou voltar entre músicas, **NEXT / PREVIOUS** aparece com um feixe elétrico direcional inspirado no PHOENIX 2. O efeito acompanha a navegação e é desativado com a preferência de movimento reduzido.
- Canais e níveis vazios do Difficulty Zone aparecem com cadeado vermelho e não permitem entrada por clique, toque ou teclado.
- SERIES ZONE reúne 1ST~ZERO, NX~NXA, FIESTA~FIESTA2, PRIME, PRIME 2, XX, PHOENIX e PHOENIX 2. Escolha a série para acessar suas músicas; voltar segue o caminho músicas → séries → canais principais.
- Escolha de charts Single, Double e Half Double, quando disponíveis na música.
- Ao confirmar a dificuldade, o banner da música aparece por três segundos, com o nível ampliado no canto inferior direito, antes de abrir a gameplay. A imagem preenche toda a tela no desktop e no celular, mantendo a proporção com corte centralizado do excedente.
- Melhor grade salvo de cada chart exibido em tamanho discreto acima do número da dificuldade, nas bolas da seleção de música e da seleção de nível. Os grades acompanham o perfil ativo e o Rush selecionado; charts sem recorde ficam sem grade.
- Command Window no desktop e no celular, com velocidade, Auto Velocity, playback, offset, noteskin, VANISH, FD, HJ, RANDOM NOTE e AUTOPLAY.
- Noteskins **PHOENIX** e **PHOENIX 2**, com receptores, notas, corpos e pontas próprios para os longs. A PHOENIX 2 inclui movimento contínuo da arte interna das setas azuis e vermelhas.
- Controles por teclado e touchpad com ajustes de layout para dispositivos móveis.
- Pausa e retomada da partida, com confirmação para abandonar.
- Fundo da gameplay: **BGA ON** com vídeo PHOENIX 2 e logo pulsante, **BGA DARK** com o mesmo vídeo escurecido e **BGA OFF** com o banner estático da música.
- Movimento das setas com relógio visual contínuo sincronizado ao áudio e renderização acompanhando a frequência disponível da tela, sem o limite experimental de 60 FPS. Os julgamentos continuam usando o relógio de áudio.
- Contador de FPS opcional nas Configurações, exibido no canto inferior esquerdo durante a gameplay.
- Efeito elétrico na barra de vida quando o combo atual ultrapassa 90, com animação pré-renderizada para reduzir o trabalho durante a gameplay.
- Resultado com score, precisão em porcentagem, classificação, julgamentos e evolução de score, misses e max combo em relação ao recorde pessoal.
- Retorno da gameplay diretamente à pontuação, com a abertura oculta durante a restauração do resultado.
- Artes de **PERFECT**, **GREAT**, **GOOD**, **BAD** e **MISS** compartilhadas pela gameplay e pela tela de pontuação, com proporções e transparência preservadas.
- Na gameplay, os julgamentos têm altura uniforme e escala proporcional às setas; COMBO e números formam um conjunto compacto, com animação de entrada discreta.
- Partida atual e recorde anterior separados em painéis, com colunas identificadas e valores atuais destacados. Modificadores e controles ajustados para telas estreitas e celulares em paisagem.
- Contagem de score e julgamentos a cada quadro da tela; grade e plate entram juntos assim que ela termina, com animação de 0,45 segundo.
- Promoção de Pumbility no Full Mode dos perfis criados, com novo emblema, ganho de pontos e efeito sonoro de subida de nível.
- Conquista de títulos com **NEW TITLE**, personagem PHOENIX 2 e layout próprio para celular. A apresentação aguarda a contagem, as artes e animações do resultado e a promoção de Pumbility, quando houver.
- **Note Timing** no Full Mode: OFF, FAST/LATE ou milissegundos, com resumo dos desvios no resultado.
- Resultado em paisagem ajustado à altura da tela, sem rolagem nem rodapé cobrindo informações. Sem recorde anterior, aparece “Primeira partida neste step”.
- Botão **Jogar novamente**, mantendo o step e as configurações da partida.
- **Próxima música** faz fade out da pontuação e apresenta **NEXT STAGE** entrando pela esquerda, centralizado, enquanto o logo PHOENIX 2 menor sobe pela parte inferior. O fundo pulsa, com feixes de luz, blocos digitais, grade em perspectiva. A transição acompanha o áudio `PHOENIX_2_NEXT_STAGE.mp3` por aproximadamente cinco segundos, incluindo a saída de NEXT STAGE pela direita e o fade out antes de retornar à seleção. A preferência de movimento reduzido desativa os movimentos e o pulse, mantendo a duração e o áudio.
- **AUTOPLAY** acerta notas, acordes e longs com PERFECT. A pontuação aparece no resultado, mas não gera recordes, histórico ou contagem de partidas.
- Histórico com filtros e paginação, limitado ao perfil selecionado, e opção de compartilhar a pontuação como imagem.
- Backup completo em JSON criptografado, com validação de integridade antes da restauração e compatibilidade com avatares antigos após a migração para WebP.
- Manifest e ícones para adicionar o aplicativo à tela inicial.
- Aviso de nova versão nos menus de canais, músicas e níveis, com atualização que preserva os dados locais.

## Traduções da interface

O arquivo `assets/js/i18n-dictionary.js` reúne português do Brasil, inglês e espanhol, incluindo mensagens, rótulos acessíveis e novidades. Os três idiomas são carregados juntos; trocar o idioma não faz novas requisições. `assets/js/i18n.js` mantém um cache das traduções, observa apenas os trechos alterados do DOM e compartilha a preferência `piu_language` com a gameplay.

Para novos textos, adicione uma linha `português|inglês|espanhol` no bloco `rows` do dicionário. Use `{0}`, `{1}` etc. para valores variáveis, mantendo os mesmos marcadores nos três idiomas. O bloco de novidades usa entradas explícitas com `pt-BR`, `en` e `es`. Nomes de jogadores, músicas, artistas e identificadores do jogo permanecem originais; marque conteúdo novo desse tipo com `translate="no"`. Artes que já contêm inscrições preservam os arquivos originais.

Validação dos idiomas: `python tests/i18n.browser.py` (requer Playwright com Chromium). O teste cobre troca sem download, persistência, mensagens dinâmicas, gameplay, novidades, celular e indisponibilidade do armazenamento.

## Backup e recuperação dos dados locais

Em **Configurações → Dados neste navegador → Backup dos jogadores**, use **Exportar backup completo** para baixar um JSON criptografado com todos os perfis, recordes, histórico, títulos, moedas, itens, metas, favoritos e configurações. Guarde-o em um local seguro. Músicas, cache e conexões online em andamento não fazem parte do backup.

O formato 2 usa AES-256-GCM com IV aleatório de 12 bytes e autenticação de 128 bits, validada antes de qualquer gravação. Mudanças no conteúdo criptografado ou nos metadados do formato são recusadas. A exportação e a restauração exigem Web Crypto em HTTPS ou localhost; não há fallback sem criptografia. Backups antigos em texto aberto (formato 1) são recusados: exporte novamente os dados que ainda estão no navegador usando a versão atualizada.

A chave portátil fica no código do cliente para permitir restauração em outro navegador ou dispositivo, sem senha. Essa proteção impede edição direta do JSON, mas não autentica a origem dos dados contra alguém que controle o cliente, extraia a chave ou altere o armazenamento antes de exportar. Proteção contra esse tipo de fraude exige dados autoritativos e assinatura/validação em servidor com segredo fora do navegador.

**Restaurar backup** valida o arquivo e apresenta uma prévia antes de substituir os dados do jogo neste navegador. Exporte os dados atuais antes de confirmar. A restauração reinicia o jogo; dados de outras aplicações na mesma origem são mantidos. Se a gravação falhar, o jogo tenta recuperar o estado anterior e informa o resultado.

Perfis inválidos são isolados na leitura; recordes válidos de uma lista parcialmente danificada continuam disponíveis. Antes de substituir recordes ou histórico danificados, o jogo guarda uma cópia do conteúdo original. Se não houver espaço para essa cópia, a gravação é interrompida. O backup inclui cópias de recuperação para preservar o conteúdo danificado, sem ativá-lo na restauração. Essas cópias permitem recuperação manual; não reconstituem automaticamente dados que já estavam perdidos.

Após aumentar a versão em `changelog.json`, execute `node scripts/sync-cache-versions.cjs` para gerar os bundles de execução, sincronizar as URLs de JS/CSS e os valores de fallback nas duas telas e atualizar os hashes do manifesto offline. Edite os arquivos de origem listados em `scripts/runtime-bundles.json`; os arquivos em `assets/build/` são gerados automaticamente. Verifique com `node scripts/sync-cache-versions.cjs --check`.

`output/` contém capturas e relatórios gerados por testes e fica fora do Git. As imagens publicadas no README continuam em `docs/images/`.

## Revanche, metas e Game Shop

- **Revanche online:** os dois jogadores confirmam no resultado para uma nova rodada na mesma faixa, usando a mesma conexão WebRTC.
- **Metas de Pumbility:** no perfil, escolha um objetivo sugerido a partir dos seus recordes e acompanhe o score-alvo e o ganho estimado no Top 50.
- **Game Shop:** no perfil, use moedas ganhas em novos Stage Pass para comprar e equipar avatares, molduras, cartões, temas e acabamentos de noteskin. Saldo e itens são locais e individuais; não há pagamento em dinheiro real.

Veja [as regras, os limites e os testes das melhorias](docs/progression-features.md).

## Downloads e jogo offline

Em **Configurações → Downloads offline**, clique primeiro em **Baixar interface**. Os downloads de músicas e canais ficam bloqueados até a preparação terminar. Depois, escolha os canais e clique em **Baixar canais selecionados**; músicas compartilhadas entre canais são baixadas uma vez. Também é possível baixar uma música por vez, consultar o espaço utilizado, cancelar e selecionar várias músicas — ou todas — para remover downloads sem apagar recordes.

Depois da confirmação, reabra o mesmo endereço no mesmo navegador para jogar sem internet. O selo **OFFLINE** identifica músicas completas; sem rede, o catálogo mostra apenas as baixadas. Consulte [o guia de uso, limitações e manutenção](docs/offline.md).

## Online Matching

O canal **ONLINE MATCHING** oferece busca automática de jogadores e gameplay via **WebRTC**, mantendo o site no **GitHub Pages**. Um serviço separado encontra jogadores na mesma faixa de Single ou Double com charts em comum e troca os dados iniciais de conexão. Confirmação, sorteio, combos e resultados seguem diretamente entre os navegadores. O endereço do serviço é configurado na instalação, sem aparecer para os jogadores.

No orb **?? / READY**, confirme para buscar outro jogador: **SEARCHING → COMPLETE → confirmação dos dois → contagem com banner → gameplay**. O resultado mantém a tela de pontuação normal, suas configurações e os dados do rival. A alternativa **JOGAR POR CONVITE** continua disponível sem o serviço de fila. O modo usa STUN e pode usar relay TURN em redes restritas quando um servidor externo estiver configurado. O site continua no GitHub Pages; o Pages não executa o relay. Consulte a [configuração de TURN e os diagnósticos](docs/online-matching.md#turn-para-redes-restritas).

Para testar a busca localmente, execute `iniciar-online.cmd` e abra `http://127.0.0.1:8766/` em dois navegadores. Para uso público no Pages, publique o serviço Node.js e configure sua origem HTTPS em `assets/js/online-config.js`. Consulte [as instruções de configuração, hospedagem e testes](docs/online-matching.md).

## Executar localmente

O projeto é estático: não exige instalação de dependências nem compilação. As partidas por convite também não usam uma API de matchmaking. Para desenvolvimento local no Windows, com Python 3 instalado, execute `iniciar-local.cmd` e mantenha a janela aberta enquanto joga. Também é possível executar na raiz:

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Abra **http://127.0.0.1:8765/** em um navegador com JavaScript, WebGL e áudio habilitados. Use um servidor HTTP para carregar os arquivos e a biblioteca corretamente.

1. Toque na abertura para chegar à tela **Ready**.
2. Use **Selecionar perfil** para escolher um jogador ou **Criar novo perfil** para definir nome e avatar. A cópia dos dados do jogador original é opcional e começa desmarcada.
3. Escolha **Touch to Play**: PIUWeb entra no Basic Mode; um perfil criado entra no Full Mode.
4. Escolha a música, a dificuldade e as configurações disponíveis no modo e confirme.
5. Se o navegador solicitar uma interação para liberar o áudio, pressione **Iniciar partida**.
6. Ao terminar, confira o resultado e jogue novamente ou siga para a próxima música.

No **Full Mode**, para assistir a um chart, abra **Command Window → AUTOPLAY → ON** antes de iniciar. O aviso **AUTOPLAY** permanece visível abaixo do combo e o resultado identifica **PONTUAÇÃO NÃO SALVA**. Selecione **OFF** para voltar a jogar manualmente e registrar resultados normalmente.

Nos menus de seleção, o jogo verifica novas versões a cada minuto e ao voltar ao aplicativo. **Atualizar agora** baixa os arquivos e reinicia o jogo, preservando recordes, histórico e preferências. **Agora não** recolhe o aviso para um botão discreto; uma nova versão publicada faz o aviso aparecer novamente. Durante a partida, o aviso fica oculto.

### Fundo da gameplay (BGA)

No Full Mode, escolha o BGA no **Command Window** antes de confirmar a partida:

| Modo | Fundo exibido |
| --- | --- |
| **BGA ON** | Vídeo PHOENIX 2 com logo centralizado pulsando para frente e para trás. |
| **BGA DARK** | O mesmo vídeo com uma camada preta de 65%, aplicada apenas ao fundo; notas e controles mantêm seu brilho. |
| **BGA OFF** | Somente o banner estático da música, sem vídeo e sem filtro escuro. Se não houver banner, usa a imagem de fundo da faixa. |

O vídeo é silencioso, repete em loop e acompanha pausa e retomada. Ao concluir ou abandonar a partida, o recurso é liberado. Os modos também são respeitados na prévia do touchpad. O logo usa transparência, sem sombra adicional; o vídeo mantém **720p e 30 FPS constantes**.

Para conferir a composição isoladamente, abra [a prévia do BGA](bga-preview.html). Após uma atualização, recarregue a página de seleção antes de iniciar outra música.

### Perfis, Pumbility e títulos

Perfis são locais, sem senha ou conta online. A seleção mostra avatar, nome, título equipado, pontos e emblema de cada perfil criado. O histórico troca junto com o jogador, reiniciando busca, filtros e paginação; as novas partidas guardam o ID do perfil usado na partida. O histórico mantém até 200 registros por jogador. Dados antigos sem identificação permanecem no espaço em que já estavam salvos.

O Pumbility mantém a fórmula local do projeto: **nível × 10 × (score ÷ 1.000.000)²**, arredondado por chart. São calculados os **50 melhores charts de Single**, os **50 de Double** e os **50 melhores da lista geral**. O Total não é a soma dos dois subtotais. Somente clears manuais solo Single/Double em velocidade normal contribuem; Half Double, CO-OP, falhas e AUTOPLAY ficam fora desse índice. Os pontos locais podem divergir do arcade.

Os emblemas vão de **Bronze** a **Abyss Absolute**, começando em 10.000 pontos. Títulos por pontos e desafios são concedidos após as partidas, e a escolha do título equipado permanece com o jogador. O título escolhido é independente do emblema atual e da posição no ranking dos perfis deste navegador.

Para avaliar resultados antigos, abra **Perfil → Títulos → Recalcular conquistas**. A seção permite consultar requisitos e progresso, filtrar conquistados ou bloqueados e equipar títulos já conquistados. **[TWIST S] LV.1** exige SSS ou melhor em Scorpion King S15; **GOLD MEMBER** usa o contador de 100 partidas. Os títulos de CO-OP, Legacy e Canon D S20 permanecem indisponíveis pelos motivos apresentados na interface e em [Perfis locais e títulos](docs/perfis-e-titulos.md).

Novos títulos exibem uma celebração com a personagem PHOENIX 2 após a apresentação completa do resultado: contagem, carregamento das artes, entrada da grade/plate e promoção de Pumbility, quando houver. Várias conquistas aparecem em sequência; Enter, Escape ou S dispensam a apresentação atual. Sair do resultado cancela conquistas ainda em apresentação. A preferência de movimento reduzido mantém as artes sem as animações. Abra [a prévia de novo título](title-preview.html) para reproduzir a apresentação sem alterar os dados dos jogadores.

No celular em retrato, a celebração ocupa toda a tela. Na saída, **NEW TITLE** segue para a direita, a personagem sai pela esquerda e PLAYER 1, título e fundo desaparecem em fade. A tela fecha automaticamente, sem botão X.

### Controles padrão

As teclas podem ser alteradas nas configurações.

| Painel | ↙ | ↖ | Centro | ↗ | ↘ |
| --- | --- | --- | --- | --- | --- |
| Esquerdo / Single | Z | Q | S | E | C |
| Direito / Double | V | R | G | Y | N |

**Half Double** usa seis sensores: centro, ↗ e ↘ do painel esquerdo (**S, E, C**) e ↙, ↖ e centro do painel direito (**V, R, G**). No toque, aparecem três botões por lado. O editor de touchpad salva tamanho, posição, transparência e campo de jogo separadamente para Half Double, em retrato e paisagem.

O ajuste do touchpad possui perfis **SINGLE**, **DOUBLE** e **HALFDOUBLE**, selecionados automaticamente pelo chart. Cada perfil mantém suas configurações de retrato e paisagem. Salvar ou restaurar uma orientação afeta somente o perfil em uso; ajustes antigos compartilhados são preservados como ponto inicial para Single e Double.

O editor permite encostar os touchpads nas quatro bordas da tela. No celular em paisagem, os indicadores de configurações ficam ao lado do stage para liberar espaço para os controles.

**CO-OP / Routine** é identificado pelas marcações dos participantes no chart, sem depender do nível 99. Esses charts aparecem no canal **CO-OP** e nos canais de origem das músicas e não entram no filtro Double do Difficulty Zone. O aplicativo inclui um índice das músicas cooperativas de toda a biblioteca publicada, sem depender da lista parcial do canal ou de visitas prévias a outros canais. Bibliotecas locais e arquivos novos são verificados ao abrir os canais. Músicas com charts individuais e cooperativos também mostram um botão para abrir a opção CO-OP.

O índice publicado em `assets/data/coop-index.json` é gerado pela leitura das notas dos arquivos SSC. Após atualizar a biblioteca, regenere-o com `node scripts/build-coop-index.cjs`. O comando aceita a URL da biblioteca e a data local `YYYY-MM-DD` como argumentos opcionais; arquivos indisponíveis são registrados no índice e não impedem sua geração.

O CO-OP x2, x3 e x4 usa a base **PHOENIX 2**, com suas notas, holds, animação das setas, receptores cinza e contornos brancos. Cada participante tem sua cor nas notas e nos holds: **P1 vermelho, P2 azul, P3 amarelo e P4 verde**. A base é aplicada automaticamente neste modo; a preferência de noteskin dos modos individuais continua salva. A plataforma, a vida e a pontuação são compartilhadas pela equipe. Abra **CONTROLES CO-OP** na confirmação da música ou no menu de pausa para consultar e alterar as teclas dos participantes. Os controles CO-OP são salvos separadamente dos controles individuais. No toque, os participantes compartilham os sensores do modo e seu perfil de touchpad.

O suporte inclui as notas cooperativas do StepF2 e charts `pump-routine` com campos separados por `&`, para até quatro participantes. Routine com notas sobrepostas no mesmo sensor retorna uma mensagem de formato não suportado.

Na seleção desktop, use **← / →** para navegar pelas músicas e **Enter** para confirmar. Durante a partida, **Esc** pausa ou retoma o jogo. Em dispositivos móveis, selecione o modo de controle por toque.

## Biblioteca de músicas

O catálogo e as mídias são carregados de uma biblioteca separada. A origem padrão está definida em [`Demo/SongPicker/Utils.js`](Demo/SongPicker/Utils.js), na variável `resources`, e aponta para `https://danvneitzel.github.io/piu-songs/`.

A biblioteca fornece `songs.json`, charts `.ssc`, arquivos de áudio e imagens. Para usar outra biblioteca, ajuste essa origem e preserve a estrutura esperada pelo carregador. Se estiver em outro domínio, o servidor da biblioteca precisa permitir o acesso aos arquivos via CORS.

Os banners dos canais usam as imagens incluídas em `assets/img/phx2/channels/`. Para usar um catálogo local em `localhost` ou `127.0.0.1`, abra `index.html?library=local`: o carregador tenta `/piu-songs/songs.json` no mesmo servidor e usa a biblioteca publicada como alternativa. Sem esse parâmetro, usa diretamente o catálogo publicado.

É necessária conexão para baixar novas mídias da biblioteca remota. Músicas com download completo em **Configurações → Downloads offline** podem ser jogadas sem internet. Recordes, preferências e downloads ficam associados ao navegador e à origem utilizada; limpar os dados do site remove esses dados.

## Carregamento e mídias da interface

Os modos ON e DARK usam [`assets/videos/bga-phoenix2.mp4`](assets/videos/bga-phoenix2.mp4). O vídeo fica em uma camada abaixo do canvas WebGL, sem aplicar filtros às notas; se não carregar, permanece um fundo estático com o logo. OFF não baixa esse vídeo. Consulte [o funcionamento dos modos BGA](#fundo-da-gameplay-bga) e verifique com `python tests/gameplay-bga.browser.py`.

O BGA é renderizado offline em **1280 × 720, 30 FPS constantes**, H.264 Baseline/yuv420p com `fastdecode` e `faststart`. O logo é composto diretamente pelo canal alfa. Todos os **421 quadros** da fonte são preservados, com duração aproximada de **14 segundos**. Para regenerar, instale `imageio-ffmpeg` e `opencv-python` e execute `python scripts/render-gameplay-bga.py`. Para verificar o arquivo atual (dimensões, cadência e quadros distintos), use `python scripts/render-gameplay-bga.py --check`.

O vídeo de abertura mantém **1920 × 1080, 30 FPS e aproximadamente 14 segundos**, com H.264, sem a faixa de áudio que ficava silenciada, e metadados MP4 no início (`faststart`). O arquivo passou de **17,19 para 7,86 MiB**. A codificação usa `libx264 -preset slow -crf 24 -pix_fmt yuv420p -an -movflags +faststart -g 60`. A comparação com a fonte teve VMAF médio de **91,46**, com inspeção visual de quadros em três momentos; a compressão do vídeo tem perdas.

984 imagens da interface e texturas usam **WebP sem perdas**, mantendo dimensões, todos os pixels RGBA (inclusive transparentes) e perfis de cor. Os arquivos substituídos e suas duplicatas passam de **199,30 para 117,71 MiB**, uma redução de **81,59 MiB**. Os originais substituídos foram removidos. Ícones de instalação, GIFs animados, pacotes-fonte de StepMania em `assets/img/pump/` e JPEGs sem ganho na conversão sem perdas foram mantidos. Miniaturas que diferiam do WebP de mesmo nome ganharam arquivos `thumbnail-static.webp`, preservando as duas artes.

`assets/js/image-assets.js` resolve os caminhos dinâmicos e os avatares PNG de perfis/backups antigos para os novos arquivos; imagens externas da biblioteca de músicas não são alteradas. O manifesto `scripts/image-optimization-manifest.json` registra dimensões, hashes dos pixels/perfis e tamanhos para verificar os WebP mesmo após a remoção dos originais. Com Pillow instalado:

```sh
python scripts/optimize-images.py --check
python scripts/optimize-images.py
python scripts/optimize-images.py --apply
```

O comando sem opções apenas analisa e prepara candidatos em `output/`. Após importar ou gerar novas artes em PNG, execute `--apply`, revise as referências e use `--remove-originals` para remover somente os originais com substituição verificada. O comando antigo `optimize-ui-images.py` continua disponível como entrada para a mesma ferramenta.

As artes dos julgamentos, os três elementos do NEXT STAGE e seu áudio não são baixados na abertura. A confirmação de música inicia o carregamento durante o banner de três segundos sem prolongá-lo. Ao abrir um resultado diretamente, os mesmos recursos são preparados nesse momento. Grades e plates são decodificados apenas conforme o resultado exibido, sem antecipar todas as 24 premiações possíveis. O cache das imagens tratadas para exportação é limpo ao trocar ou fechar o resultado. A gameplay mantém o pré-carregamento das texturas dos julgamentos, evitando downloads a cada acerto ou erro. O gerador `html2canvas` só é solicitado ao exportar a pontuação, e permite tentar novamente se o download falhar.

A inicialização dos objetos da gameplay é separada da lista de atualizações por frame. Notas e corpos de hold sem atualização própria continuam inicializados, mas não executam callbacks vazios a cada frame. Em um teste local com 500 notas, a lista passou de 576 para 76 objetos, preservando as animações e os julgamentos. Essa contagem mede trabalho evitado, não ganho de FPS em todos os dispositivos.

A resolução interna do WebGL usa no máximo 2x a densidade CSS e um orçamento de 3840 × 2160 pixels no desktop ou 1920 × 1080 em dispositivos de toque/telas estreitas. O limite pode reduzir a nitidez em telas muito densas; o tamanho da interface, a geometria das pistas, a entrada e a frequência de renderização seguem o viewport e os callbacks do monitor. Testes: `node --test tests/gameplay-performance.test.cjs tests/gameplay-frame-pacing.test.cjs tests/result-assets.test.cjs` e `python tests/medium-performance.browser.py`.

Em **Configurações → Teste de desempenho**, clique em **Testar desempenho**. A cena sintética Double PHOENIX 2 usa o motor real, com notas, holds e efeitos, sem áudio nem BGA de vídeo. Após 2 segundos de aquecimento, mede 10 segundos de frames efetivamente renderizados. Mostra FPS ao vivo, média, FPS nas quedas (média dos 1% de frames mais lentos), percentual de frames acima de 34 ms e resolução interna. A avaliação é **boa** a partir de 55 FPS com até 5% de frames lentos, **moderada** a partir de 40 FPS com até 15% de frames lentos e **limitada** nos demais casos. Essas faixas são uma estimativa gráfica da cena, não uma garantia para todas as músicas, BGAs ou condições de bateria.

O teste não salva partidas nem altera preferências e pode ser cancelado a qualquer momento. Ocultar a tela ou redimensionar a cena interrompe a medição para evitar um resultado distorcido. Os recursos carregam somente ao iniciar o teste e são liberados ao concluir ou cancelar. Depois de atualizar a interface offline, a medição também funciona sem internet e sem músicas baixadas. Validação: `node --test tests/performance-metrics.test.cjs` e `python tests/performance-test.browser.py`.

Verificações: `python tests/loading-performance.browser.py`, `python tests/next-stage.browser.py` e `python tests/judgment-art.browser.py`. A primeira grava a medição local em `output/loading-optimization/initial-load.json`; o total depende do catálogo, do cache e do servidor.

Em uma medição anterior com Chromium, sessão nova e o mesmo catálogo de teste, os corpos dos recursos concluídos na abertura passaram de aproximadamente **35,55 para 16,03 MiB (55% a menos)**. Esses valores são históricos e medem volume de dados, não tempo de carregamento nem desempenho em uma rede real. Execute o teste de carregamento para medir a versão atual.

## Engine

A implementação incluída em [`piured-engine/`](piured-engine/) deriva da **[piured-engine](https://github.com/piulin/piured-engine)**, de **Pedro G. Bascoy (piulin)**. A interface também contém código derivado do projeto **[piured](https://github.com/piulin/piured)**. As informações abaixo descrevem os arquivos desta cópia do projeto.

| Componente | Função |
| --- | --- |
| JavaScript + Three.js | Renderização do palco e dos objetos do jogo em WebGL. |
| Parser SSC | Leitura de metadados, dificuldades e notas de arquivos StepMania SSC. |
| Áudio | Carregamento e sincronização da música, com suporte a MP3 e OGG. |
| Timing | Tratamento de BPM, stops, delays, scrolls, speeds e warps nos módulos de música. |
| Estilos Pump | Charts `pump-single`, `pump-double`, `pump-halfdouble` e CO-OP / `pump-routine`. |
| Entrada | Configurações de teclado e toque conectadas aos jogadores. |
| Recursos visuais | Noteskins, texturas, geometrias, julgamentos, combo e barra de vida. |

### Fluxo da partida

`index.html` → seleção e configuração → `sessionStorage` → `localStage.html` → engine → resultado → `index.html`

[`Demo/DemoLogic.js`](Demo/DemoLogic.js) prepara a configuração da música e do jogador. [`Demo/LocalStage/RunLocalStage.js`](Demo/LocalStage/RunLocalStage.js) cria a instância de `Engine`, configura o palco com `StageConfig`, adiciona o jogador com `PlayerConfig` e conecta os controles. Ao concluir a música, a aplicação retorna à interface de resultados e registra a jogada no armazenamento local, exceto quando o AUTOPLAY está ativo.

O ponto principal da engine é [`piured-engine/js/Engine.js`](piured-engine/js/Engine.js). As partidas online desta aplicação são integradas pela camada WebRTC em `assets/js/online-*.js`, que conecta os jogadores e troca os dados da partida enquanto a engine executa o chart em cada navegador.

### Fluidez e sincronização da gameplay

A renderização usa `requestAnimationFrame` para acompanhar os frames disponibilizados pelo navegador em telas de 60, 75, 120, 144 Hz ou outras frequências. O limite experimental de 60 FPS foi removido; a taxa efetiva depende do navegador, da tela e do desempenho do dispositivo.

O [`BeatManager`](piured-engine/js/GameObjects/BeatManager/BeatManager.js) mantém um relógio visual contínuo, baseado no tempo dos frames e corrigido gradualmente pelo áudio. Esse relógio reduz a variação do deslocamento causada pelas atualizações em blocos do relógio de áudio. O movimento aplica as conversões do chart para BPM, stops, delays, scrolls, speeds e warps, preservando as paradas e os saltos intencionais da música. Pausas, retomadas, ajustes de offset e mudanças de playback resincronizam o relógio visual.

Os julgamentos de notas e holds continuam na linha do tempo original do áudio. A suavização atua na apresentação das setas, sem substituir o relógio de pontuação. O [contador de FPS](assets/js/gameplay-fps.js) mostra a média dos renders a cada 500 ms; esse número sozinho não mede a regularidade do movimento nem confirma quantos frames chegaram ao monitor.

Para comparar localmente, mantenha a frequência habitual do monitor, recarregue com **Ctrl + F5** e inicie uma nova partida na mesma música, dificuldade e velocidade. Ative **FPS na gameplay** nas Configurações e observe tanto o deslocamento das setas quanto a taxa apresentada. Em uma tela de 75 Hz, não é necessário mudar para 60 Hz para testar esta versão.

Os testes abaixo verificam a cadência de renderização, o relógio visual em frequências de 60 a 240 Hz, os efeitos de timing do chart e a preservação dos julgamentos. O teste de navegador também cobre pausa e retomada e requer Playwright com Chromium:

```sh
node --test tests/gameplay-frame-pacing.test.cjs tests/judgment-timeline.test.cjs
python tests/gameplay-frame-pacing.browser.py
```

Para validar os grades nas seleções de música e nível, incluindo perfis, Rush e layouts de desktop e celular:

```sh
python tests/selection-grades.browser.py
```

## Estrutura

```text
.
├── index.html            # Abertura, seleção, configurações e resultados
├── localStage.html       # Página da partida
├── Demo/                 # Integração da interface com a engine e a biblioteca
├── piured-engine/        # Engine, bibliotecas e recursos do palco
├── assets/               # Estilos, scripts e imagens da interface
├── icon/                 # Ícones do aplicativo
├── docs/images/          # Capturas usadas neste README
└── manifest.json         # Metadados para instalação na tela inicial
```

### Atualizar as capturas

O script [`scripts/capture-readme.py`](scripts/capture-readme.py) refaz as 13 imagens deste README: abertura, Ready, seleção e criação de perfis, Basic Mode, perfil do jogador, seleção de música e nível, comandos, gameplay e resultados. A gameplay usa o chart real de Final Audition 2 em AUTOPLAY. Para executá-lo, mantenha a biblioteca em `../piu-songs/`, com `songs.json` e as mídias da música, e instale Playwright com Chromium no ambiente Python:

```sh
python -m pip install playwright
python -m playwright install chromium
python scripts/capture-readme.py
```

O script abre um servidor temporário e um navegador isolado, cria o perfil de demonstração, captura as telas de desktop e celular e fecha ambos ao terminar. Ele avança o chart de forma determinística e verifica que não foram gravados recordes, histórico ou contador de partidas. Os perfis do navegador usado para jogar não são alterados. Essas dependências são usadas apenas para gerar as capturas; o jogo continua estático e sem etapa de compilação.

## Créditos e licença

Os cabeçalhos dos arquivos derivados da PIURED indicam **GNU GPL versão 3 ou posterior**. O texto da licença está em [`piured-engine/LICENSE`](piured-engine/LICENSE); preserve os avisos de autoria e licença ao redistribuir esses arquivos. Bibliotecas de terceiros mantêm suas próprias licenças.

Pump It Up, as marcas, músicas e artes exibidas pertencem aos respectivos titulares. A licença da engine não concede direitos sobre esses conteúdos.
