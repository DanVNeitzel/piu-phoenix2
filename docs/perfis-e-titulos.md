# Perfis locais e títulos

Na tela **Ready**, o botão com o avatar permite selecionar o jogador ou criar um perfil com nome e um dos 40 avatares de `assets/img/phx2/avatars`. A seleção persiste no navegador. Cada aba mantém seu jogador, e a configuração da partida leva o ID do perfil até o salvamento e o retorno ao resultado.

Os perfis são locais, sem senha ou servidor. Recordes, histórico, contador, títulos conquistados e título equipado pertencem ao jogador selecionado. O jogador original **PIUWeb** preserva as chaves antigas. A criação oferece uma cópia explícita dos recordes, histórico e contador originais; os dados originais não são apagados nem movidos. Limpar os dados do site no navegador apaga os perfis.

O jogador original **PIUWeb** não participa da progressão: não possui Pumbility, emblema, título inicial/equipado ou concessões de títulos, e fica fora do ranking de Pumbility. Esses recursos exigem um perfil criado. Recordes, histórico e contador do jogador original continuam disponíveis; dados antigos de títulos são ignorados sem apagar os dados locais.

## Pumbility

`LocalRecords.ratings()` retorna os Top 50 de Single, Double e Total. O Total é selecionado da lista combinada; não é a soma dos subtotais. A fórmula local existente foi preservada: `round(nível × 10 × (score / 1.000.000)²)`. Ela não foi substituída pela fórmula da máquina, portanto os pontos locais podem divergir do arcade. Somente clears manuais solo Single/Double em velocidade normal contribuem. Half Double, CO-OP, autoplay, falhas e Rush diferente de 100% ficam fora desse índice.

A identidade do chart reaproveita `LocalRecords.key`: caminho do SSC + índice original do chart no SSC + playback. Single, Double e dificuldades têm índices distintos; versões em SSCs distintos têm caminhos distintos. O catálogo de desafios usa exatamente caminho, índice, tipo e nível; não compara apenas o nome da música. Ao substituir/reordenar charts dentro de um SSC já publicado, preserve seus índices ou migre explicitamente os IDs e recordes.

Os cortes de Single/Double, faixas e desafios estão centralizados em `assets/js/player-titles.js`. Os valores de Double seguem a tabela solicitada para a versão 1.02. Abaixo de 10.000 pontos o jogador fica sem emblema. O emblema acompanha os pontos atuais; títulos já conquistados são permanentes e o título equipado é independente de ambos e do ranking.

## Recalcular e equipar

Abra **Perfil → Títulos → Recalcular conquistas**. Isso avalia os recordes e o histórico disponíveis, além do contador real de partidas, para o jogador selecionado. Novas partidas manuais executam a mesma avaliação após salvar os dados. O título inicial é **BEGINNER**; novos títulos geram notificação e não trocam a escolha do jogador.

O filtro permite consultar conquistados, bloqueados ou todos, com requisitos e progresso. Apenas conquistados podem ser equipados. O perfil mostra também o ranking dos perfis deste navegador, com título escolhido e emblema calculado.

Cada concessão usa uma chave única por jogador/título; recálculos e resultados reprocessados não acumulam concessões duplicadas. Os registros de concessão incluem jogador e data. O histórico existente mantém o limite de 200 partidas; o recálculo não recupera clears que já tenham sido descartados e não estejam nos recordes. Concessões já registradas permanecem salvas.

## Desafios

- **[TWIST S] LV.1**: Scorpion King S15, SSC de PRIME, chart 3, com Stage Pass e score mínimo de SSS (990.000), solo manual em velocidade normal. O chart foi verificado na biblioteca local.
- **GOLD MEMBER**: 100 no contador de partidas; não usa o tamanho do histórico nem a quantidade de músicas.
- **[EXCEED2] SINGLE BOSS BREAKER**: indisponível. O SSC local de Canon D contém S3/S7/S10; não há S20. O requisito de clear com RG ou melhor permanece no catálogo.
- **CO-OP LV.1 / ADVANCED / EXPERT / MASTER**: indisponíveis porque ainda não há rating próprio de CO-OP.
- **LEGACY**: indisponível porque não há importador de conquistas anteriores vinculadas ao jogador. Copiar recordes do jogador original não concede Legacy.

Os motivos também aparecem na interface. Não há backend ou ranking remoto nesta edição; a validação de escolha acontece na API local `PiuTitles.equip`.

## Verificação

```powershell
node --test tests/local-ability.test.cjs tests/local-profiles-titles.test.cjs
python tests/selection.browser.py SelectionBrowserTests.test_ready_profiles_save_results_to_the_selected_player SelectionBrowserTests.test_pumbility_promotion_waits_for_score_and_only_plays_on_full_mode_rank_up
```

Os testes cobrem separação de jogadores, compatibilidade com os dados antigos, cópia inicial, persistência após recarga, salvamento pela conclusão normal da partida, título bloqueado, contador de 100 partidas, Top 50 por modo, limites de faixa, título independente do emblema e recálculo idempotente.
