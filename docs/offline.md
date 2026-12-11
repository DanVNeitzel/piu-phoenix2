# Jogar sem internet

O canal **Online Matching** fica bloqueado, com cadeado e aviso, enquanto estiver sem conexão ou com **Mostrar só músicas baixadas** ativado. Para acessá-lo, conecte-se à internet, desative esse filtro e use um perfil local criado. Se a seleção de faixas ou a busca estiver aberta ao entrar no modo offline, ela será encerrada.

1. Com internet, abra **Configurações → Downloads offline**.
2. Clique em **Baixar interface** e aguarde a confirmação. O tamanho dessa etapa aparece antes de baixar. A seleção de canais e os botões de download de músicas ficam ocultos até a interface estar pronta, inclusive se a preparação falhar ou for cancelada.
3. Marque os canais desejados e clique em **Baixar canais selecionados**. Músicas que aparecem em vários canais são baixadas uma vez. Também é possível baixar apenas a música selecionada. São salvos catálogo, charts, áudio, imagens disponíveis e a skin selecionada.
4. Após a confirmação, abra o mesmo endereço no mesmo navegador, mesmo sem rede. O catálogo offline mostra somente músicas com download completo. O selo **OFFLINE** identifica essas músicas.

O filtro **Mostrar só músicas baixadas** também pode ser usado com internet. Nas zonas de dificuldade, os níveis são verificados nos charts baixados, sem depender dos índices remotos. Skins que ainda não foram baixadas usam PHOENIX 2 sem alterar a preferência salva; CO-OP usa a PHOENIX 2, já incluída na interface offline.

O gerenciador mostra o tamanho das músicas e uma estimativa de espaço livre. Cada música pode ser removida individualmente; recordes, perfis e preferências permanecem. Cancelamentos, falhas de rede e falta de espaço preservam as músicas já concluídas. Ao tentar novamente, o jogo pula as músicas completas. A indicação de disponibilidade só é gravada depois de chart e áudio terem sido salvos. Imagens são salvas quando disponíveis; uma imagem ausente não impede jogar. Falhas temporárias recebem até três tentativas. Se um arquivo essencial falhar, a mensagem identifica a música, o arquivo e o motivo.

Os arquivos ficam neste navegador e dispositivo, compartilhados entre os perfis locais. O navegador pode removê-los ao precisar liberar espaço; o jogo solicita armazenamento persistente quando disponível. **Apagar dados e cache** remove também os downloads. O backup dos jogadores não inclui as músicas. É necessário HTTPS ou localhost; abrir o HTML diretamente ou usar HTTP em um endereço de rede não permite registrar o Service Worker. As bibliotecas externas precisam permitir downloads via CORS.

Os downloads transferem até três músicas simultaneamente, com limite de memória e conexões. O progresso conta músicas concluídas. Atualizações da lista e do cache são agrupadas para evitar verificações completas a cada arquivo. Arquivos HTTP já disponíveis podem ser reaproveitados na primeira tentativa; imagens antigas não listadas no catálogo são ignoradas quando há arte publicada para a música.

Para remover várias músicas, abra **Músicas baixadas**, marque as desejadas e clique em **Remover selecionadas**. Use **Selecionar todas** para marcar a lista inteira. A interface e os dados dos jogadores permanecem salvos.

Se um áudio ou chart estiver ausente ou inválido, a fila continua com as outras músicas. Ao terminar, o resumo informa quantas foram baixadas e quantas falharam. Abra **Músicas com falha** para conferir o arquivo e o motivo; use **Tentar novamente as músicas com falha** para repetir apenas essas músicas. Arquivos incompletos não são marcados como disponíveis offline. Cancelamento, falta de espaço, perda de conexão e limite de solicitações do servidor interrompem a fila com os arquivos concluídos preservados. Um HTTP 404 persistente exige corrigir ou publicar o arquivo na biblioteca de origem.

## Atualizações e manutenção

As atualizações da interface reaproveitam arquivos cujo hash SHA-256 permanece igual ao da versão já salva. Somente arquivos novos, alterados ou ausentes são transferidos novamente. A primeira atualização a partir de uma versão sem hashes ainda baixa a interface completa. A nova interface só fica disponível quando todos os arquivos terminam de ser salvos; uma falha preserva a versão anterior e as músicas baixadas.

A lista de músicas e skins baixadas usa um índice persistente no IndexedDB, compartilhado com o Service Worker. A abertura consulta esse índice sem percorrer todos os arquivos. Downloads antigos são reconhecidos e indexados automaticamente. Uma conferência em segundo plano detecta arquivos removidos pelo navegador; a ausência de um arquivo solicitado também retira o download incompleto da lista. Se o IndexedDB estiver indisponível, o jogo consulta os registros do cache como antes.

Canais com mais de 40 músicas mantêm apenas 13 cartões próximos à seleção na tela, com navegação circular e contagem referentes ao catálogo completo. Configurações, calibração, backup, histórico e detalhes do jogador carregam na primeira abertura do respectivo painel. Esses arquivos continuam incluídos no download da interface para uso sem internet.

Ao retornar da partida, a música e os efeitos da pontuação começam a carregar no início da página e os mesmos elementos de áudio são usados na reprodução. No modo offline, essa preparação também ocorre em períodos livres da interface. As artes dos julgamentos e da próxima etapa são preparadas pela confirmação da música e pela abertura dos resultados, sem segurar a tela. Grades e plates são decodificados nos elementos que exibem o resultado conhecido, evitando manter todas as premiações possíveis na memória. Os arquivos continuam incluídos na interface offline.

Se o navegador exigir uma interação para liberar o som ao retornar da partida, a música da pontuação é retomada no próximo toque ou tecla. A contagem não é reiniciada e o som não volta após sair dos resultados.

A interface carrega do seu próprio cache antes da indexação das músicas: imagens, animações e sons compartilhados não aguardam a leitura da biblioteca inteira. O índice de mídia usa até 12 leituras simultâneas e é reaproveitado enquanto o Service Worker estiver ativo. A verificação dos downloads também limita as leituras simultâneas, mantendo a conferência dos arquivos completos. Quando o navegador informa que está sem conexão, páginas e catálogo salvos são abertos diretamente do cache. Para receber essas melhorias, atualize a interface com internet; as músicas já baixadas são preservadas.

O Service Worker `sw.js` tem escopo relativo à instalação, incluindo hospedagens em subdiretórios. Cada versão mantém sua interface em um cache separado dos downloads e dos dados dos jogadores. Uma instalação incompleta é descartada. A versão seguinte aguarda o fechamento das abas; o botão existente de atualização/reinício também pode ativá-la explicitamente. A interface anterior é preservada durante a transição.

A partir da versão 0.8.252, arquivos ausentes do cache recebem uma resposta local imediata quando o navegador informa que está offline, sem tentativa de rede. O favicon também faz parte da interface baixada. A verificação automática de versão e as chamadas de matchmaking ficam suspensas sem conexão ou com o filtro de músicas baixadas ativado. Para atualizar esses recursos, prepare a interface novamente com internet; as músicas baixadas são preservadas.

A seleção interpreta o SSC em um Worker e mantém até 24 resultados de metadados em memória. Revisitar uma música preparada não repete o parser nem a espera de 100 ms usada para escolhas ainda não preparadas. Se o navegador bloquear Workers, a seleção usa o parser local como alternativa. O carrossel mantém os cartões e imagens vizinhas, e prepara apenas a arte próxima da seleção durante períodos livres. Na gameplay, texturas e shaders são preparados antes do áudio, com limites de espera de três segundos para texturas opcionais e de 1,5 segundo para o BGA; falhas opcionais não impedem jogar.

Depois de alterar a versão e os arquivos da aplicação, execute:

```powershell
node scripts/sync-cache-versions.cjs
node scripts/sync-cache-versions.cjs --check
```

Esse comando gera os bundles em `assets/build/` a partir das fontes listadas em `scripts/runtime-bundles.json` e sincroniza HTML, versão do Service Worker e `offline-manifest.json`. Edite os arquivos de origem, sem alterar os bundles manualmente. O manifesto lista os arquivos locais, tamanhos, hashes e skins. Não inclui o catálogo remoto inteiro como mídia: músicas só são salvas a pedido do usuário. Nenhuma requisição de sinalização, credencial ou dado de jogador é armazenada pelo Service Worker.

Para validar com Chromium e Playwright instalados:

```powershell
python tests/offline-downloads.browser.py
python tests/network-status.browser.py
python tests/performance-improvements.browser.py
```
