# Partidas por convite no GitHub Pages

O canal **ONLINE MATCHING** usa uma conexão direta **WebRTC DataChannel** entre dois navegadores. O site e os arquivos do jogo podem continuar no GitHub Pages: não é necessário executar Node.js, hospedar uma API de matchmaking, criar contas de serviço nem colocar chaves privadas no site.

Não há fila pública ou busca automática de desconhecidos. Os jogadores trocam manualmente **um convite e uma resposta**, ambos códigos longos que começam com `PIU1.`. Depois da conexão, o jogo troca os demais dados diretamente entre os navegadores.

## Como jogar

1. Os dois jogadores abrem o site publicado, entram no Full Mode e escolhem a **mesma faixa de Single ou Double** no canal Online Matching. Ambos precisam usar a mesma biblioteca de músicas e ter um chart em comum na faixa.
2. Antes de escolher a faixa, ajuste velocidade, noteskin e demais comandos pela lateral ou pela sequência **Z C Z C Z C**.
3. Confirme no orb **?? / READY** para abrir **PARTIDA POR CONVITE**.
4. O criador escolhe **CRIAR CONVITE**, aguarda o código aparecer, usa **COPIAR CÓDIGO** e envia o texto inteiro ao amigo pelo aplicativo de mensagens que preferir.
5. O amigo escolhe **ENTRAR COM CONVITE**, cola esse código em **Convite recebido do criador** e escolhe **GERAR RESPOSTA**. Depois copia o novo código e o envia de volta ao criador.
6. O criador cola a resposta em **Resposta recebida do convidado** e escolhe **CONECTAR COM A RESPOSTA**. Não é necessário enviar um terceiro código.
7. Quando aparecer **COMPLETE!**, cada jogador confirma a partida. A música continua oculta e não há prévia de áudio.
8. Se solicitado, toque em **Iniciar partida** para liberar o áudio. O criador coordena um horário de início comum depois que os dois carregam o mesmo chart; a música só é revelada na gameplay.
9. Durante a partida, o número amarelo mostra o **combo atual do rival**, que zera quando ele quebra o combo. Ao terminar, a tela normal de pontuação mantém suas configurações e compara score, grade, plate e julgamentos com o outro jogador.
10. Confirmar o resultado retorna à mesma faixa. Para outra partida, criem um **novo convite e uma nova resposta**. Se você terminou antes, mantenha a página aberta até o rival terminar; o transporte permanece ativo mesmo após voltar à seleção.

Os códigos podem ocupar várias linhas e devem ser copiados por inteiro. Se o navegador impedir a cópia automática, o texto é selecionado para copiar manualmente. Convite e resposta não são intercambiáveis; uma resposta também não serve para outro convite.

## Publicação e conexão

Publique os arquivos estáticos normalmente no GitHub Pages, incluindo os novos scripts e estilos. Os jogadores apenas abrem a página HTTPS; não precisam de `iniciar-online.cmd`, de instalação ou de servidor local de partidas.

O fluxo usa um serviço público **STUN** (`stun.l.google.com:19302`) para descobrir caminhos de conexão pela internet. Esse serviço não guarda uma fila nem recebe os dados da batalha: os dados do jogo seguem pelo canal direto. A troca dos códigos é a sinalização manual descrita pela [documentação de conexões WebRTC](https://webrtc.org/getting-started/peer-connections).

Algumas redes, operadoras e firewalls não permitem conexão direta mesmo com STUN. **Não há relay TURN configurado nesta entrega**, portanto não é possível garantir conexão entre todas as redes. Se os códigos não conectarem, gere um novo par de códigos ou teste outra rede. Não altere os códigos manualmente.

Uma instalação pode definir `window.PIU_WEBRTC_ICE_SERVERS` antes de `online-peer.js` para fornecer outra configuração ICE. Nos testes locais usa-se `[]`, permitindo verificar dois navegadores no mesmo computador sem acessar STUN. Isso não é necessário para os jogadores no Pages.

## Funcionamento e limites

- A conexão principal permanece na página de seleção. A gameplay abre em um iframe da mesma origem, cobrindo a tela, para não destruir a conexão ao iniciar ou terminar a música.
- Recarregar ou fechar a página principal interrompe a conexão e exige novos códigos. Sair da gameplay comunica abandono ao rival.
- O criador sorteia um chart da interseção dos catálogos da faixa. Os dois precisam confirmar e carregar o mesmo conteúdo SSC antes do início.
- O início é coordenado por mensagens entre os navegadores, com estimativa da diferença entre os relógios. A precisão depende da rede e dos dispositivos; não há sincronização de áudio por amostra.
- AUTOPLAY e HJ ficam desativados e a música toca em 100%. Velocidade de notas, noteskin, controles e calibração continuam individuais.
- Convite e partida ficam na memória dos navegadores. Não há contas autenticadas, ranking online ou proteção contra alteração dos resultados pelo próprio jogador. Recordes e histórico locais continuam seguindo as regras dos perfis.
- Os arquivos do servidor HTTP anterior permanecem no repositório por compatibilidade e referência, mas **não participam do modo por convite**.

## Verificação

```sh
node --test tests/online-peer.test.cjs
python tests/selection.browser.py SelectionBrowserTests.test_online_matching_connects_two_browsers_and_compares_results SelectionBrowserTests.test_manual_invitation_invalid_codes_and_cancel_close_the_peer
```

O teste de navegador abre dois contextos separados, troca convites e respostas WebRTC reais, confirma Single e Double, carrega as duas engines, verifica o início comum, a quebra do combo rival, os resultados e o retorno à faixa. Ele também verifica que **nenhuma requisição é feita à API de matchmaking**. O servidor HTTP temporário do teste serve apenas arquivos e uma biblioteca de teste; não coordena as partidas.