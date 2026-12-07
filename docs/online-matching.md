# Online Matching com WebRTC

O site e os arquivos do jogo continuam no **GitHub Pages**. A busca automática usa um serviço separado somente para **fila e sinalização**: ele encontra dois jogadores compatíveis e troca os dados iniciais da conexão. Confirmação, sorteio, início, combos e resultados seguem pelo **WebRTC DataChannel** entre os navegadores. O serviço não recebe os dados da gameplay.

A alternativa **JOGAR POR CONVITE** permanece disponível e funciona sem o serviço de busca.

## Como jogar com busca automática

O modo exige um perfil local criado e selecionado. O perfil padrão **PIUWeb** (visitante) mantém o canal bloqueado, tanto para busca automática quanto para convites.

1. Abra o Full Mode e escolha o canal **ONLINE MATCHING**.
2. Ajuste os comandos antes de escolher a faixa, pela lateral ou pela sequência **Z C Z C Z C**.
3. Escolha a faixa de Single ou Double no carrossel e confirme em **?? / READY**. A tela mostra **SEARCHING**; não é necessário copiar códigos.
4. A fila encontra outro jogador na mesma faixa que tenha pelo menos um chart idêntico em comum. Bibliotecas sem charts compatíveis continuam aguardando.
5. Em **COMPLETE!**, os dois confirmam em READY, S ou Enter. O próprio painel informa quando falta a confirmação do outro jogador.
6. A música é sorteada entre os charts em comum. Se necessário, toque para liberar o áudio. Após os dois carregarem o mesmo arquivo SSC, a contagem usa o banner da música como fundo e a gameplay começa em um horário comum.
7. O combo amarelo abaixo do combo local mostra o combo atual do rival. Ao terminar, a tela normal mantém suas configurações e compara score, grade, plate e julgamentos. Confirmar retorna à mesma faixa para uma nova busca.
8. Sair da gameplay encerra a partida do rival e mostra quem desistiu. Sair durante SEARCHING remove a sessão da fila.

O endereço do serviço fica na configuração da instalação e não é solicitado aos jogadores. Se estiver indisponível, a tela informa o erro, permite tentar novamente e oferece o modo por convite.

## Teste local no Windows

Requer Node.js 20 ou superior. Execute **`iniciar-online.cmd`** ou:

```sh
node server/online-signaling.cjs
```

Abra **http://127.0.0.1:8766/** em dois navegadores ou perfis separados. O serviço serve os arquivos estáticos do projeto e a fila na mesma porta. Os jogadores devem usar a mesma faixa e ter charts em comum. O site detecta automaticamente o serviço local na porta padrão 8766.

O serviço anterior `server/online-matching.cjs` permanece por compatibilidade. O novo modo usa `server/online-signaling.cjs`, e a gameplay continua WebRTC.

## Publicar o serviço e manter o site no Pages

A implementação está pronta para hospedar; **a fila não é executada pelo GitHub Pages**. Para habilitar a busca pública, publique o serviço em uma hospedagem que execute Node.js ou Docker e forneça um endereço HTTPS.

1. Execute `node server/online-signaling.cjs` no serviço, com reinício automático pelo gerenciador da hospedagem.
2. Configure as variáveis abaixo. Use **uma instância**: a fila é mantida em memória e não é compartilhada entre réplicas.
3. Coloque um proxy HTTPS à frente da porta HTTP do processo. Não publique o serviço como HTTP para um site HTTPS.
4. Teste `GET /health`: deve retornar `{"service":"piu-webrtc-signaling","version":1}`.
5. Em **`assets/js/online-config.js`**, preencha `publicSignalingUrl` com a origem HTTPS do serviço, por exemplo `https://matching.exemplo.com`. Use a origem sem caminho de API. Não coloque chaves privadas nesse arquivo.
6. Publique os arquivos estáticos atualizados no Pages. O frontend chama `/api/signaling/` nessa origem automaticamente.

| Variável | Finalidade | Padrão |
| --- | --- | --- |
| `PORT` ou `PIU_ONLINE_PORT` | Porta HTTP do processo | `8766` |
| `PIU_ONLINE_HOST` | Interface de escuta; use `0.0.0.0` em container/hospedagem | `127.0.0.1` |
| `PIU_ONLINE_ORIGINS` | Origens autorizadas, separadas por vírgula | nenhuma origem externa |
| `PIU_SIGNALING_STATIC` | `false` para servir somente a API em produção | site estático habilitado no comando local |

Para GitHub Pages, a origem autorizada é, por exemplo, **`https://seu-usuario.github.io`**, sem `/nome-do-repositorio`. Domínios próprios devem constar com sua origem HTTPS exata. Não use `*`. A origem do próprio serviço também é aceita, permitindo o teste local.

A configuração também pode definir `window.PIU_ONLINE_SIGNALING_URL` antes de carregar `online-config.js`. Isso permite injetar o endereço por instalação sem editar o controlador do jogo. Em portas locais diferentes de 8766, configure esse endereço explicitamente.

### Docker

O repositório inclui `server/signaling.Dockerfile`, sem dependências npm:

```sh
docker build -f server/signaling.Dockerfile -t piu-signaling .
docker run --rm -p 8080:8080 -e PIU_ONLINE_ORIGINS=https://seu-usuario.github.io piu-signaling
```

A imagem executa somente o serviço HTTP na porta 8080, escuta em `0.0.0.0` e não serve os arquivos do jogo. O HTTPS deve ser fornecido pela hospedagem ou proxy.

## Modo por convite

1. Os dois jogadores escolhem a mesma faixa e usam **JOGAR POR CONVITE** na tela READY.
2. O criador escolhe **CRIAR CONVITE**, copia o código inteiro iniciado por `PIU1.` e o envia ao amigo.
3. O amigo usa **ENTRAR COM CONVITE**, cola o convite, gera a resposta e devolve o novo código.
4. O criador aplica a resposta. Quando aparecer COMPLETE!, os dois confirmam a partida.

Os códigos devem ser copiados por inteiro. Se a cópia automática estiver bloqueada, o campo fica selecionado para copiar manualmente. O convite não entra na fila nem envia os códigos ao serviço. Quando habilitada, apenas a configuração temporária de TURN é obtida pela API; sem esse serviço, o convite continua tentando a conexão direta.

## TURN para redes restritas

**O site continua no GitHub Pages.** São três funções diferentes: Pages entrega HTML/JS e mídias; o serviço de sinalização encontra os jogadores; um servidor TURN externo pode transportar a conexão WebRTC quando a conexão direta não funciona. O endpoint de credenciais não é um relay e um serviço HTTP comum não substitui um servidor TURN.

Para ativar em produção, use um servidor coturn ou um provedor TURN compatível com credenciais temporárias HMAC-SHA1. Configure na hospedagem do serviço Node.js:

| Variável | Finalidade | Padrão |
| --- | --- | --- |
| `PIU_TURN_URLS` | URLs separadas por vírgula; por exemplo `turn:relay.exemplo.com:3478?transport=udp,turn:relay.exemplo.com:3478?transport=tcp,turns:relay.exemplo.com:443?transport=tcp` | sem relay |
| `PIU_TURN_SECRET` | Mesmo segredo do `static-auth-secret` do coturn; mínimo de 24 caracteres | vazio |
| `PIU_TURN_TTL` | Validade das credenciais, em segundos, entre 600 e 86400 | `3600` |

Gere um segredo aleatório no servidor, por exemplo com `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"`, e coloque-o somente nos segredos da hospedagem e na configuração privada do coturn. **Não coloque esse valor em `online-config.js`, no Pages, em URLs ou no Git.** O segredo não é retornado pela API. Combinações incompletas de URLs/segredo fazem o serviço recusar a inicialização.

No coturn, habilite `use-auth-secret`, defina `static-auth-secret`, `realm` e os endereços de escuta/relay. Libere a porta TURN e a faixa de portas UDP dos relays no firewall; quando houver NAT, configure o IP público correspondente. Para `turns:` é necessário um certificado válido para o domínio do relay. TCP/TLS na porta 443 é uma alternativa para redes que bloqueiam UDP, mas não garante acesso em toda rede corporativa. O relay precisa de uma hospedagem que permita esses protocolos e portas, ou de um provedor TURN.

Depois de atualizar o serviço Node.js, `GET /api/signaling/ice` retorna:

```json
{
  "iceServers": [
    {"urls":"stun:stun.l.google.com:19302"},
    {"urls":["turns:relay.exemplo.com:443?transport=tcp"],"username":"expiracao:identificador-aleatorio","credential":"senha-temporaria"}
  ],
  "turnConfigured": true,
  "expiresAt": 1796673600000
}
```

`expiresAt` é um timestamp Unix em milissegundos; o exemplo é apenas de formato. O servidor gera uma identidade aleatória e uma senha temporária por requisição, sem nome do jogador. O navegador busca essa configuração somente ao preparar uma conexão e não a guarda em armazenamento local. Uma revanche reutiliza a conexão existente e não solicita novas credenciais. Sessões que ultrapassem a validade das credenciais podem precisar de uma nova conexão.

O endpoint envia `Cache-Control: no-store`, aplica as origens autorizadas e permite até 30 emissões por minuto por endereço IP visto pelo processo. É um endpoint público, pois os perfis não têm autenticação de contas; CORS não autentica clientes externos. Configure também quotas e limites de tráfego no TURN/provedor. Atrás de um proxy, vários jogadores podem compartilhar o IP visível ao processo.

Não é necessário alterar o endereço público do site: o frontend usa `/api/signaling/ice` na origem já configurada em `PIU_ONLINE_SIGNALING_URL`. Sem TURN configurado, a API retorna somente STUN. Se o serviço estiver indisponível, incompatível ou enviar credenciais vencidas, a política padrão continua tentando conexão direta e informa a falta de rota alternativa se a conexão falhar.

### Outras configurações e diagnóstico

Defina estas opções antes dos scripts de conexão, por instalação:

- `window.PIU_WEBRTC_ICE_CONFIG_URL`: endpoint HTTPS alternativo no formato acima. Use `''` para desabilitar a busca de credenciais e manter convites inteiramente independentes do serviço.
- `window.PIU_WEBRTC_ICE_SERVERS`: lista completa de servidores ICE, incluindo credenciais de curta duração quando houver TURN. Uma lista explícita tem prioridade sobre o endpoint; `[]` mantém os testes locais sem servidores externos. Não publique senhas TURN permanentes nessa lista.
- `window.PIU_WEBRTC_ICE_TRANSPORT_POLICY`: `all` por padrão, permitindo conexão direta e relay; `relay` permite testar somente o TURN e recusa iniciar sem relay configurado. A opção não aparece no fluxo dos jogadores.

Mensagens aos jogadores distinguem ausência de rota alternativa, falha ao obter sua configuração, autorização recusada, relay inacessível e perda de uma conexão já estabelecida. Erros de um servidor/interface, inclusive o código 701, são registrados para diagnóstico, mas não encerram uma conexão que ainda pode funcionar por outra rota. Uma desconexão temporária tem 12 segundos para se recuperar; uma negociação iniciada sem abertura do canal expira em 45 segundos. Cancelar também interrompe a espera pela coleta ICE.

No console de desenvolvimento, `PiuPeer.current()?.diagnostics()` informa os estados, se houve candidato relay e se a rota selecionada foi `direct`, `relay` ou ainda `unknown`. Não inclui SDP, IPs, URLs dos servidores, nomes de usuário ou senhas. Isso não substitui um teste entre redes reais.

Referências: [credenciais temporárias do coturn](https://github.com/coturn/coturn/wiki/turnserver), [configuração de RTCPeerConnection](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/RTCPeerConnection) e [erros na coleta ICE](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/icecandidateerror_event).

## Conectividade e limites

- O STUN padrão é `stun.l.google.com:19302`. Ele auxilia a conexão direta, mas não mantém a fila. O suporte a TURN depende de um relay externo configurado; o projeto não publica nem contrata esse serviço automaticamente.
- `window.PIU_WEBRTC_ICE_SERVERS` permite configurar outros servidores ICE antes de carregar `online-peer.js`. Nos testes locais utiliza-se `[]` para verificar WebRTC real sem depender de STUN externo.
- A conexão permanece na página principal; a gameplay abre em um iframe da mesma origem. Recarregar ou fechar a página principal interrompe a batalha.
- Após a conexão dos dois navegadores, as sessões de sinalização são removidas. A gameplay não depende de consultas ao serviço; uma interrupção posterior do serviço não desfaz um DataChannel já estabelecido.
- Sessões sem atividade saem da fila após 30 segundos; tentativas de conexão expiram após 120 segundos. Cancelar a busca invalida o pareamento. Tokens individuais isolam a sinalização; CORS, limites de entrada, de sessões e de solicitações restringem o acesso à API.
- A fila não persiste após reiniciar o processo. Jogadores em SEARCHING devem buscar novamente. Para várias instâncias, será necessário um armazenamento compartilhado; não configure balanceamento entre processos independentes nesta versão.
- O host da conexão sorteia um chart da interseção dos catálogos. Os dois precisam confirmar e carregar o mesmo conteúdo SSC. A sincronização considera a diferença estimada entre relógios e depende da rede e dos dispositivos.
- AUTOPLAY e HJ ficam desativados e a música toca em 100%. Velocidade das notas, noteskin, controles e calibração continuam individuais.
- Não há autenticação de contas, ranking público ou proteção contra alteração dos resultados pelo jogador. Recordes e histórico locais seguem as regras existentes dos perfis.

## Verificação

```sh
node --test tests/online-signaling.test.cjs tests/online-peer.test.cjs tests/online-matching.test.cjs tests/online-ice.test.cjs tests/online-peer-network.test.cjs
python tests/selection.browser.py SelectionBrowserTests.test_automatic_matching_connects_two_browsers_without_invitation_codes SelectionBrowserTests.test_automatic_matching_errors_cancel_and_retry SelectionBrowserTests.test_online_matching_connects_two_browsers_and_compares_results SelectionBrowserTests.test_manual_invitation_invalid_codes_and_cancel_close_the_peer
```

O teste automático executa a sinalização em uma origem HTTP separada do site e abre dois contextos Chromium, um desktop e outro móvel. Verifica busca sem códigos, Single e Double, confirmação dos dois jogadores, início comum, banner da contagem, combos nos dois sentidos, resultados, retorno à faixa e desistência de ambos os lados. Também confirma que a gameplay não continua consultando a sinalização e que a API antiga de partidas não é utilizada. Os testes de erro cobrem serviço ausente/indisponível, saída da fila e nova tentativa. Isso valida o funcionamento local; a disponibilidade pública e a conexão entre redes diferentes dependem da hospedagem HTTPS e da conectividade ICE.

Para verificar relay real localmente, sem contratar um serviço, existe um teste opcional com dois navegadores, política `relay`, credenciais temporárias e um servidor TURN UDP restrito ao loopback:

```sh
npm install --prefix output/turn-test --ignore-scripts --no-audit --no-fund node-turn
python tests/online-ice.browser.py
```

Essa dependência é apenas de teste e fica em `output/`, fora do Git. O jogo e a API de produção continuam sem dependências npm. O teste verifica a rota selecionada como relay e a troca de confirmações no DataChannel; não valida TLS, o firewall do provedor nem redes externas. Se a dependência opcional não estiver instalada, o teste é marcado como ignorado.
