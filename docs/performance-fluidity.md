# Fluidez da seleção e offline — 0.8.252

Medição local em 11/12/2026, America/Sao_Paulo. Comparação com a versão 0.8.251, antes das alterações.

## Alterações

- Parser SSC e análise de CO-OP da seleção executados em Worker. O resultado enviado à interface contém metadados, temporizações e Sets de notas especiais, sem os arrays completos de notas. A gameplay continua lendo as notas originais do SSC.
- Cache de até 24 resultados de metadados, com reaproveitamento de chamadas em andamento. Músicas preparadas dispensam a espera fixa de 100 ms e a repetição do parser. Escolhas frias mantêm o debounce para não iniciar downloads a cada tecla durante navegação contínua.
- Fallback para o parser local quando Worker não existe, é bloqueado ou falha ao carregar. Erros de chart não são mantidos no cache; respostas antigas não substituem a última seleção.
- Carrossel virtual reaproveita 12 dos 13 cartões ao avançar uma posição. Imagens próximas são preparadas em períodos livres. A centralização usa rolagem nativa, com cancelamento ao tocar e preservação da navegação circular e do movimento reduzido.
- Análise de CO-OP evita alocar uma cópia achatada de todas as notas, também na preparação da gameplay.
- Texturas e shaders preparados antes do início do áudio. A espera por texturas opcionais é limitada a três segundos; o BGA tem uma espera limitada a 1,5 segundo desde sua criação. Falhas opcionais não bloqueiam indefinidamente a partida.
- Service Worker responde localmente às faltas de cache quando o navegador está desconectado. Verificações de rede/versão e chamadas de API também recebem resposta local, sem fetch. Favicon incluído no manifesto offline.
- Verificação automática de versão e transporte HTTP de matchmaking bloqueados sem conexão ou com o filtro de downloads ativo, incluindo o envio de cancelamento da fila.

## Ambiente

Brave instalado, executado com janela visível pelo Playwright, sem usar Chrome ou o Chromium distribuído com Playwright. Executável 159.1.101.63, engine 159.0.8154.59; Windows, Ryzen 5 5600G, aproximadamente 15,4 GiB de RAM e NVIDIA RTX 3060 via ANGLE/D3D11.

PC em 1920×1080/DPR 1; celular emulado em 844×390/DPR 3, com toque; seleção adicional em 390×844 e CPU desacelerada em 4× pelo DevTools. A GPU continuou sendo a do PC. Perfis de teste isolados, AUTOPLAY, PHOENIX 2, X4 e BGA DARK.

Comparação controlada com biblioteca local real: três canais (Arcade Mix, New Tunes e K-POP), nove trocas de música quando disponíveis, incluindo retorno a músicas já visitadas. O Arcade Mix online tinha 918 músicas. Para offline, a interface e sete músicas foram baixadas pelo gerenciador do próprio jogo e a rede foi desligada no contexto do navegador. O catálogo offline menor impede atribuir todas as diferenças somente ao cache.

Tempos de seleção incluem a chamada real da aplicação e dois frames para resposta visual; não são INP nem latência física de teclado/toque. Amostras sequenciais podem reaproveitar caches do sistema. Os números são observações desta máquina, não garantias para outros dispositivos.

## Seleção: antes e depois

Medianas em milissegundos, com a implementação final de rolagem nativa:

| Cenário | Canal antes → depois | Música antes → depois | Level antes → depois |
|---|---:|---:|---:|
| PC, biblioteca local com rede | 195,0 → 188,2 | 160,7 → 133,2 | 26,8 → 26,7 |
| PC offline | 151,4 → 39,5 | 133,8 → 52,8 | 26,5 → 26,7 |
| Celular emulado, biblioteca local com rede | 140,1 → 157,9 | 139,3 → 133,4 | 26,7 → 26,6 |
| Celular emulado offline | 133,4 → 31,6 | 131,1 → 33,1 | 26,6 → 26,6 |
| Retrato, CPU 4× | 298,6 → 211,7 | 246,0 → 178,8 | 26,0 → 35,8 |

Os retornos a músicas já visitadas no PC com rede ficaram entre 27,2 e 36,0 ms. Na seleção com CPU 4×, a média passou de 28,4 para 41,7 FPS; o p99 dos intervalos entre frames caiu de 293,4 para 93,3 ms. Na amostra final houve sete long tasks, contra nove antes. Nas quatro amostras sem limitação de CPU não houve long tasks na seleção.

O primeiro acesso não melhorou uniformemente: o maior tempo de canal no PC passou de 1.221 para 1.467 ms. Level também não apresentou ganho consistente. Não se deve confundir o ganho ao revisitar músicas com uma aceleração de todos os carregamentos frios.

## Gameplay e recursos offline

Charts reais: Harmagedon S29 (1.034 objetos StepNote inicializados) e SLAM – 1949 D30 (1.633). Foram executadas oito amostras de 25 segundos entre PC/celular emulado e rede ativa/offline, duas amostras de 15 segundos com S29 pela biblioteca publicada, quatro trechos de 18 segundos após seek controlado para uma região de maior densidade e duas amostras de 18 segundos com CPU 4×.

- Nas amostras normais, a gameplay permaneceu aproximadamente em 74,9 FPS, acompanhando a taxa de aproximadamente 75 Hz observada nesta execução. O p99 ficou em 13,5 ms.
- Com CPU 4×, S29 passou de 74,7 para 75,0 FPS e o maior intervalo de frame passou de 66,7 para 13,5 ms. D30 permaneceu em 73,7 FPS, com pico de 213,3 ms, contra 226,8 ms antes: o engasgo não foi eliminado.
- Preparar a gameplay com CPU 4× levou 3,15 s no S29 e 4,23 s no D30, contra 2,81 e 3,93 s antes. A preparação visual antecipada desloca parte do custo para antes do áudio; não foi uma redução do tempo total de entrada.
- O BGA estava em readyState 4 no marco inicial das oito amostras normais. Antes, quatro amostras ainda estavam em readyState 1, apenas com metadados.
- Nenhuma requisição de rede pertencente ao Service Worker foi registrada nas amostras offline de seleção e gameplay. Antes havia tentativas de buscar favicon e verificar versão. Requisições da página respondidas pelo cache são esperadas e não representam downloads de rede.
- Arquivos de imagem ausentes, probes explícitos e API foram testados separadamente: responderam 503 localmente, sem fetch. O favicon respondeu 200 do cache. A fila e o transporte HTTP de matchmaking não chamaram fetch no teste offline.

## Validação e reprodução

No PowerShell, para repetir as regressões no Brave instalado:

```powershell
$env:PIU_BROWSER_EXECUTABLE='C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
python tests/fluidity.browser.py
python tests/performance-improvements.browser.py
python tests/song-transition.browser.py
python tests/app-update-notice.browser.py
python tests/gameplay-frame-pacing.browser.py
python tests/gameplay-bga.browser.py
node --test tests/*.test.cjs
node scripts/sync-cache-versions.cjs --check
```

Também foram exercitados Basic Mode, CO-OP/Routine, favoritos com mouse/toque, retorno de resultados, arraste com chart ainda carregando e download/reabertura/gameplay offline. A suíte Node terminou com 127 testes aprovados e um teste opcional ignorado, sem falhas.

A verificação adicional de idiomas encontrou duas falhas anteriores a esta entrega: 179 textos antigos do changelog sem tradução e um teste que espera que Configurações continue aberto depois de recarregar, embora o painel seja carregado sob demanda. Ambas foram reproduzidas servindo os arquivos originais da 0.8.251 pelo mesmo fixture no Brave. Os textos novos desta entrega têm traduções em inglês e espanhol, verificadas por uma regressão específica; essas duas pendências antigas não foram ocultadas nem corrigidas como parte da otimização.

Métricas completas da sessão ficam em `output/performance-fluidity-0.8.252/`, fora do Git. A seleção final está em `after/selection-final/metrics.json`; gameplay e trechos densos estão nos demais JSONs de `after/`. Os perfis de CPU podem ser importados no DevTools.

## Limites

Não houve teste em celular físico, medições de latência auditiva/entrada humana, certificação de partidas WebRTC nem execução por horas. As amostras de gameplay não correspondem a músicas inteiras. A carga de GPU de um telefone não é reproduzida pela limitação de CPU do DevTools. Ainda existem picos em D30 com CPU limitada e no primeiro acesso ao catálogo; portanto, esta versão não constitui uma garantia de fluidez completa em qualquer aparelho.

Para receber o novo Worker, o favicon e os bundles atualizados no uso sem rede, prepare a interface novamente com internet. Os downloads de músicas e os dados dos jogadores são preservados.
