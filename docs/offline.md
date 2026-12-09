# Jogar sem internet

1. Com internet, abra **Configurações → Downloads offline**.
2. Marque os canais desejados e clique em **Baixar canais selecionados**. Músicas que aparecem em vários canais são baixadas uma vez. Também é possível baixar apenas a música selecionada.
3. Aguarde a confirmação. O primeiro download prepara a interface; o tamanho dessa etapa aparece antes de baixar. Depois são salvos catálogo, charts, áudio, capas e a skin selecionada.
4. Abra o mesmo endereço no mesmo navegador, mesmo sem rede. O catálogo offline mostra somente músicas com download completo. O selo **OFFLINE** identifica essas músicas.

O filtro **Mostrar só músicas baixadas** também pode ser usado com internet. Nas zonas de dificuldade, os níveis são verificados nos charts baixados, sem depender dos índices remotos. Skins que ainda não foram baixadas usam PHOENIX 2 sem alterar a preferência salva; CO-OP mantém a FIESTA.

O gerenciador mostra o tamanho das músicas e uma estimativa de espaço livre. Cada música pode ser removida individualmente; recordes, perfis e preferências permanecem. Cancelamentos, falhas de rede e falta de espaço preservam as músicas já concluídas. Ao tentar novamente, o jogo pula as músicas completas. A indicação de disponibilidade só é gravada depois de chart e áudio terem sido salvos. Imagens são salvas quando disponíveis; uma imagem ausente não impede jogar. Falhas temporárias recebem até três tentativas. Se um arquivo essencial falhar, a mensagem identifica a música, o arquivo e o motivo.

Os arquivos ficam neste navegador e dispositivo, compartilhados entre os perfis locais. O navegador pode removê-los ao precisar liberar espaço; o jogo solicita armazenamento persistente quando disponível. **Apagar dados e cache** remove também os downloads. O backup dos jogadores não inclui as músicas. É necessário HTTPS ou localhost; abrir o HTML diretamente ou usar HTTP em um endereço de rede não permite registrar o Service Worker. As bibliotecas externas precisam permitir downloads via CORS.

## Atualizações e manutenção

O Service Worker `sw.js` tem escopo relativo à instalação, incluindo hospedagens em subdiretórios. Cada versão mantém sua interface em um cache separado dos downloads e dos dados dos jogadores. Uma instalação incompleta é descartada. A versão seguinte aguarda o fechamento das abas; o botão existente de atualização/reinício também pode ativá-la explicitamente. A interface anterior é preservada durante a transição.

Depois de alterar a versão e os arquivos da aplicação, execute:

```powershell
node scripts/sync-cache-versions.cjs
node scripts/sync-cache-versions.cjs --check
```

Esse comando sincroniza HTML, versão do Service Worker e `offline-manifest.json`. O manifesto lista os arquivos locais, tamanhos e skins. Não inclui o catálogo remoto inteiro como mídia: músicas só são salvas a pedido do usuário. Nenhuma requisição de sinalização, credencial ou dado de jogador é armazenada pelo Service Worker.

Para validar com Chromium e Playwright instalados:

```powershell
python tests/offline-downloads.browser.py
python tests/network-status.browser.py
```
