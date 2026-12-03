# Revanche, metas de Pumbility e Game Shop

## Revanche online

Quando ambos terminam, o resultado mostra **REVANCHE**. O primeiro confirma e aguarda; o segundo aceita no próprio resultado. A nova rodada reutiliza o DataChannel WebRTC, sem nova fila, servidor de sinalização ou troca de códigos. O sorteio usa os charts em comum da mesma faixa e prioriza outra música quando houver alternativa; se apenas uma música estiver disponível, tenta outro chart antes de repetir o anterior.

As configurações de cada jogador são mantidas. Combos, julgamentos, carregamento e horário de início são reiniciados. Mensagens da rodada anterior são rejeitadas. Se apenas um chart estiver disponível, ele poderá ser repetido.

Sair do resultado recusa a revanche, mas permite ao rival terminar uma partida ainda em andamento. Desconectar desabilita a revanche. A janela de confirmação expira após aproximadamente três minutos. Os dois navegadores devem estar atualizados: a capacidade é negociada na conexão e abas antigas continuam podendo jogar a primeira partida, sem revanche.

## Metas de Pumbility

No painel do jogador, abra a aba **Metas**. As sugestões utilizam os recordes do perfil e a mesma fórmula local de Pumbility: `round(nível × 10 × (score / 1.000.000)²)`, somando os 50 melhores charts Single/Double elegíveis. AUTOPLAY, CO-OP, Stage Break e velocidade de reprodução diferente de 100% seguem as exclusões existentes.

Cada sugestão informa o score atual, o score-alvo, o grade e o ganho estimado. O cálculo considera a substituição do menor chart do Top 50, incluindo recordes fora dele. Charts sem ganho possível ou com score máximo não geram metas. São mostradas até seis sugestões; a escolha prioriza o menor aumento de score necessário.

Use **Definir meta** para salvar um objetivo. O progresso considera novos recordes daquele chart. Ao alcançar o score, aparece **META CONCLUÍDA!**. É possível remover ou substituir a meta. A estimativa de ganho corresponde ao Top 50 no momento do cálculo; melhorar outros charts também pode alterar esse ganho.

## Game Shop

No painel do jogador, abra a aba **Game Shop**. O catálogo e o saldo aparecem diretamente na aba, sem janela adicional. O saldo começa em zero e não é calculado retroativamente a partir do histórico.

- Cada novo Stage Pass em velocidade normal rende **20 moedas**.
- Score a partir de **950.000** rende mais **5 moedas**.
- AUTOPLAY, HJ, treino, abandono e Stage Break não rendem moedas.
- Cada conclusão possui um identificador próprio. Reabrir o resultado não credita a mesma partida novamente.

O catálogo possui filtros por categoria. Compre o item e depois use **Equipar**. **Restaurar visual padrão** remove todos os equipamentos sem perder as compras e retorna ao avatar original do perfil.

- **Avatares:** 30 opções gratuitas na criação e 9 clássicos (31–39) na loja, por 60 moedas. Perfis antigos mantêm o avatar original e recebem sua posse automaticamente, sem desconto de saldo.
- **Personagens exclusivos:** oito retratos por 160 moedas. PHOENIX: Nyan-turne, os dois personagens de Curiosity Overdrive e Euphorianic. PHOENIX 2: FREEDOM DiVE (com mascote), SUPER HARAGURO POP (edição com estrelas), Crash-Landing Rendezvous e Punishment Restaurant. São adaptações dos personagens dos banners locais. As referências e os prompts completos da geração estão em [shop-avatar-prompts.json](shop-avatar-prompts.json).
- **Molduras:** as três opções estáticas continuam disponíveis. Neon Pulsante, Eletricidade, Chamas Vivas e Partículas Estelares custam entre 120 e 160 moedas. As animações respeitam a preferência de movimento reduzido do dispositivo.
- **Cartões:** Circuito, Sakura e Festival, entre 100 e 120 moedas, personalizam o fundo da identificação no perfil, seleção e resultado, inclusive a identificação do rival no online. Apenas identificadores conhecidos do catálogo são aceitos pela conexão.
- **Noteskins:** Glacial e Solar, por 150 moedas, são acabamentos da PHOENIX2. Mantêm geometria, cores direcionais, animação original e julgamentos. São aplicados apenas aos materiais das notas e dos holds; BGA, receptores e avaliação não são tingidos. Para usá-los, equipe na loja e selecione a noteskin PHOENIX2 no Command Window. Outras noteskins e CO-OP usam suas artes originais. A variante utilizada aparece no resultado e acompanha a configuração da revanche.

As molduras aparecem no avatar do jogador e no resultado. Os temas personalizam os painéis da seleção, do perfil e do resultado. São itens cosméticos: não modificam notas, julgamentos, velocidade, pontuação ou vantagens online. Não há dinheiro real, pagamento ou compras externas.

Saldo, compras, equipamentos e metas pertencem ao perfil local. PIUWeb visitante não tem acesso à progressão. Dados não são sincronizados entre dispositivos e podem ser perdidos ao limpar o armazenamento do navegador. A carteira usa uma única gravação por operação e, em navegadores compatíveis, Web Locks para serializar operações do mesmo perfil. Falhas de armazenamento são informadas sem apagar os dados anteriores.

## Testes

```sh
node --test tests/progression-features.test.cjs tests/shop-cosmetics.test.cjs tests/online-peer.test.cjs
python tests/selection.browser.py SelectionBrowserTests.test_shop_character_avatars_cards_and_animated_frames_persist SelectionBrowserTests.test_pumbility_goals_and_game_shop_persist_and_are_isolated_by_profile SelectionBrowserTests.test_online_rematch_reuses_webrtc_and_both_players_can_leave_after_second_round
```

Os testes verificam o cálculo com mais de 50 charts, o limite exato do ganho com arredondamento, metas concluídas, perfis isolados, compras sem saldo, itens não adquiridos, créditos duplicados e falhas de armazenamento. O teste de navegador executa duas rodadas reais com dois contextos, comprova a reutilização do peer e da conexão, verifica que não há novas chamadas de sinalização e cobre saída, moedas e persistência após recarregar.
