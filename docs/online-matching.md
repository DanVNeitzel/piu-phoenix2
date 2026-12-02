# Online Matching

O Online Matching conecta dois jogadores reais a um servidor comum. O canal usa os 16 banners de `assets/img/phx2/online_matching/`: Single de 10–11 até 24+ e Double de 13–14 até 27+.

A seleção apresenta o banner ampliado acima do carrossel inferior. O card central mostra a posição `001/016`, os demais exibem `???`, e o orb da base mantém o nível `??` até o sorteio. Confirmar um banner abre a modal; a fila só começa ao confirmar a busca nessa modal.

## Testar neste computador

1. Instale Node.js 20 ou superior. O servidor usa somente módulos nativos, sem `npm install`.
2. Execute `iniciar-online.cmd` na raiz do projeto ou `node server/online-matching.cjs`.
3. Abra `http://127.0.0.1:8766/` em dois navegadores ou em duas sessões de navegador separadas.
4. Crie ou selecione um perfil em cada sessão para entrar no Full Mode.
5. Abra o canal **ONLINE MATCHING**, escolha no carrossel o banner **SINGLE** ou **DOUBLE** com a mesma faixa de nível nas duas sessões.
6. Ajuste os comandos antes de escolher a faixa: use os ícones da lateral ou a sequência **Z C Z C Z C** para abrir o Command Window. Velocidade de notas, noteskin, fundo e calibração ficam salvos para a partida.
7. Escolha o orb **?? / READY** para iniciar a busca. A faixa permanece no banner, com a fileira de orbs abaixo. A busca abre o painel vermelho **ONLINE MATCHING**, com seu avatar à esquerda e **SEARCHING** no centro. O endereço do servidor fica oculto e é usado automaticamente.
8. Quando o rival aparecer com **COMPLETE!**, cada jogador deve escolher **CONFIRMAR PARTIDA**. Somente após as duas confirmações o chart é enviado aos clientes para carregar, sem prévia de áudio ou imagem da música.
9. Se o navegador pedir, toque em **Iniciar partida** para liberar o áudio. O servidor aguarda os dois jogadores prontos antes da contagem de cinco segundos. A tela da música fica encoberta até o horário marcado para a gameplay.

O servidor também entrega os arquivos do jogo. Para usar a biblioteca local na pasta vizinha `../piu-songs/`, abra `http://127.0.0.1:8766/index.html?library=local`. Os dois jogadores precisam usar a mesma biblioteca e ter pelo menos um chart compatível em comum.

## Usar em outros computadores

Por padrão, o servidor aceita conexões apenas deste computador. Para um teste na rede local, execute no PowerShell:

```powershell
$env:PIU_ONLINE_HOST = '0.0.0.0'
$env:PIU_ONLINE_PORT = '8766'
node server/online-matching.cjs
```

Nos dois dispositivos, abra o **mesmo endereço de rede** do servidor, por exemplo `http://192.168.1.20:8766/`. A API usa automaticamente a origem da página. O acesso à porta depende da configuração da rede e do firewall. O comando acima não altera essas configurações.

Para acesso pela internet, hospede esse processo em um servidor acessível, com HTTPS por proxy reverso. Quando a página e a API estiverem no mesmo endereço público, o endereço é resolvido automaticamente. Esta entrega prepara o serviço; não publica um servidor na internet.

Se a página estiver em outro domínio, autorize a origem exata no servidor, separando múltiplas origens por vírgula:

```powershell
$env:PIU_ONLINE_ORIGINS = 'https://danvneitzel.github.io'
node server/online-matching.cjs
```

Uma página HTTPS também precisa de uma API HTTPS. Para uma API em outra origem, a instalação pode definir `window.PIU_ONLINE_SERVER` antes dos scripts de Online Matching. A preferência `piu_online_server` já salva por versões anteriores continua compatível. Essa configuração não é exibida nem alterada no fluxo do jogador.

| Variável | Padrão | Uso |
| --- | --- | --- |
| `PIU_ONLINE_HOST` | `127.0.0.1` | Interface de rede em que o processo escuta |
| `PIU_ONLINE_PORT` | `8766` | Porta HTTP do jogo e da API |
| `PIU_ONLINE_ORIGINS` | vazio | Origens adicionais autorizadas a acessar a API pelo navegador |

## Fluxo da partida

- O cliente verifica os charts da faixa escolhida, usando os índices de dificuldade da biblioteca quando disponíveis.
- A fila reúne dois jogadores da mesma faixa com pelo menos um chart em comum. A música e o chart são sorteados entre os compatíveis.
- Os dois carregam esse chart e confirmam que o conteúdo SSC é igual. Falhas de carregamento e arquivos diferentes cancelam a partida.
- O serviço estima a diferença entre os relógios por requisições HTTP e agenda um início comum após os dois liberarem o áudio. A precisão depende da latência, do navegador e do dispositivo; não há sincronização de áudio por amostra.
- Durante a música, um número amarelo abaixo do combo local mostra somente o **combo atual do rival**, atualizado aproximadamente a cada 750 ms. O valor zera quando o rival quebra o combo; não é o máximo acumulado nem a pontuação.
- A batalha usa a mesma tela de pontuação normal, com velocidade/AV, BGA, noteskin, controles e modificadores usados por você. O painel de recorde anterior passa a exibir o rival com score, grade, plate e julgamentos próprios. Enquanto o rival não termina, esse lado permanece aguardando resultado, sem apresentar uma pontuação parcial como final.
- Confirmar o resultado volta diretamente ao Online Matching, no mesmo banner de Single/Double e faixa de nível. O chart anterior é limpo e a prévia da música permanece parada. O jogador que já terminou pode voltar à seleção sem provocar abandono na partida do rival.
- AUTOPLAY e HJ ficam desativados e a música toca em 100%. Velocidade de notas, noteskin, controles e calibração de áudio continuam individuais.
- A partida online não pode ser pausada. O botão **SAIR** pede confirmação e informa o abandono ao servidor. Fechar a aba ou perder contato por 30 segundos também encerra o confronto. A música local pode terminar normalmente se o oponente desconectar.

## Limites desta implementação

O serviço é uma primeira versão para dois jogadores: não reproduz todas as telas ou regras do arcade. Não há contas autenticadas, classificação global, persistência de confrontos ou proteção contra pontuações adulteradas no cliente. Os julgamentos recebidos são validados e a pontuação é recalculada no servidor, mas a origem dos acertos ainda é o navegador de cada jogador.

Fila e partidas ficam na memória de **um único processo**; reiniciar o servidor encerra as sessões. Não execute várias instâncias independentes atrás de um balanceador. O resultado local e o histórico continuam seguindo as regras existentes do perfil.

## Verificação

```sh
node --test tests/online-matching.test.cjs
python tests/selection.browser.py SelectionBrowserTests.test_online_matching_connects_two_browsers_and_compares_results
```

O teste de navegador usa dois contextos separados e um servidor Node real, cobre Single e Double, carrega a engine e o áudio, aguarda o início agendado e envia dois desempenhos controlados para conferir os resultados. Os testes do servidor cobrem fila, compatibilidade, cancelamento, desconexão, origem, sessão e validação dos julgamentos.
