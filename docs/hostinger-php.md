# Distribuição PHP/Hostinger — branch feature/protecao-codigo

Esta variante gera um pacote separado. Não envie o repositório inteiro para `public_html`.

## O que está protegido

Os arquivos publicados do jogo (HTML, JS, CSS, JSON, fontes, imagens, shaders, áudio e vídeo incluídos no projeto) são armazenados em AES-256-GCM em uma pasta privada fora da raiz do site. O índice também é criptografado. Cada pacote recebe uma chave aleatória de 32 bytes, guardada somente nessa pasta. Cada bloco tem nonce de 12 bytes, tag de 16 bytes e dados autenticados que vinculam caminho, posição, tamanho e tipo do arquivo.

O PHP descriptografa os blocos solicitados e entrega o conteúdo original necessário ao navegador. A chave não é enviada ao cliente. Vídeos e áudios aceitam HTTP Range, sem precisar descriptografar o arquivo inteiro para atender um trecho. JavaScript é minificado sem sourcemaps e sem alterar nomes globais usados entre scripts. Fontes individuais redundantes dos bundles não entram na distribuição.

**Isso é criptografia em repouso no servidor, não proteção contra a extração pelo jogador.** O JavaScript, as imagens e os sons recebidos pelo navegador continuam recuperáveis. O cache offline também contém os recursos já descriptografados. Não há bloqueio de DevTools, clique direito, chave no JavaScript, avaliação dinâmica de código criptografado nem promessa de impedir toda cópia.

Esta branch mantém os fontes editáveis no repositório. Gerar o pacote não oculta arquivos que já estejam publicados no GitHub/Pages nem remove versões públicas anteriores. Publique somente a distribuição de implantação e trate o acesso ao repositório separadamente, respeitando as licenças dos componentes.

As músicas e catálogos externos continuam na origem já configurada e não são criptografados por este pacote. O serviço de Online Matching continua separado: o PHP desta distribuição não substitui o servidor Node de sinalização/WebRTC e não torna pontuações ou moedas autoritativas no servidor.

## Gerar localmente

Requer Node.js 20+ para gerar o pacote. As dependências são somente ferramentas de desenvolvimento; a Hostinger não precisa executar Node para servir o jogo.

```powershell
npm ci
node scripts/sync-cache-versions.cjs --check
npm run build:hostinger
```

O pacote é criado em `output/hostinger-0.8.253/`. Um destino existente nunca é sobrescrito, para não substituir chaves ou misturar versões. Para gerar outra cópia:

```powershell
npm run build:hostinger -- --out output/hostinger-0.8.253-r2
```

Se a geração falhar, não publique a pasta incompleta: corrija a causa e escolha um novo destino. Um pacote concluído contém `build-report.json` na raiz.

Estrutura:

```text
hostinger-0.8.253/
  public_html/
    index.php           # entrada pública
    .htaccess           # URLs virtuais e bloqueio de listagem
  piu-private/          # FORA de public_html
    server.php          # entrega PHP
    key.bin             # chave privada: não compartilhar nem publicar
    index.piu           # índice autenticado/criptografado
    objects/*.piu       # arquivos criptografados em blocos
    .htaccess           # defesa adicional, não substitui a pasta privada
  router.php            # somente servidor local de teste
  build-report.json     # resumo sem valor da chave
  LEIA-ME.md
```

Os arquivos operacionais PHP, as regras do servidor e a chave não são criptografados por eles mesmos: o interpretador precisa executá-los/lê-los. Eles não contêm os fontes originais do jogo. A pasta privada inteira deve permanecer inacessível por HTTP. Possuir a pasta privada completa, incluindo a chave, permite descriptografar o pacote; proteja também backups e acesso à hospedagem.

## Enviar para Hostinger

1. Selecione PHP 8.2 ou superior no hPanel e confirme que a extensão OpenSSL está ativa. Use HTTPS.
2. Envie **somente o conteúdo** de `public_html/` para a raiz pública do domínio. Não mantenha os antigos `index.html`, scripts, mídias, `.git`, arquivos `.env` ou backups nessa pasta.
3. Envie `piu-private/` para uma pasta irmã de `public_html`, como `domains/seu-dominio/piu-private/`. Preserve a chave e todos os objetos do mesmo pacote. Não misture chave/índice/objetos de builds diferentes.
4. Preserve `.htaccess` nas duas pastas. A entrega pública depende de reescrita de URLs no Apache/LiteSpeed. No servidor, use permissões restritas para a chave/objetos, permitindo leitura pelo processo PHP da conta; os arquivos gerados usam 0600 quando o sistema suporta essas permissões.
5. Abra o site, confira seleção, música, gameplay e Downloads offline. Teste imagens, BGA e busca de trechos. Evite cache de página inteira/LiteSpeed Cache sobre estas respostas PHP; o próprio pacote fornece cabeçalhos de cache e ETag.

O caminho privado padrão é `../piu-private`, relativo à pasta pública. Se a instalação usar outro caminho, configure a variável de ambiente `PIU_PRIVATE_DIR` com um caminho absoluto ou ajuste somente essa linha de configuração no `index.php`. Não use parâmetro de URL para escolher a pasta privada.

O PHP verifica a localização real das pastas e recusa servir arquivos se a pasta privada estiver dentro de `DOCUMENT_ROOT`, mesmo que as regras `.htaccess` sejam ignoradas. Em subdiretórios, o caminho privado precisa ser configurado para continuar fora de toda a raiz pública, e não apenas fora da pasta do jogo.

Para trocar a origem pública da biblioteca no pacote gerado, sem alterar o código de desenvolvimento:

```powershell
$env:PIU_LIBRARY_URL='https://seu-dominio/biblioteca/'
npm run build:hostinger -- --out output/hostinger-biblioteca-propria
Remove-Item Env:PIU_LIBRARY_URL
```

A URL é pública e não pode conter senha/token. O catálogo dessa origem precisa permitir CORS quando necessário e referenciar as mídias corretas; caminhos absolutos para outra origem continuam apontando para ela. Essa opção não importa nem criptografa automaticamente uma biblioteca externa.

## Testar localmente

Requer PHP 8.2+ com OpenSSL e Playwright/Brave para as verificações de navegador.

```powershell
php -S 127.0.0.1:8775 -t output/hostinger-0.8.253/public_html output/hostinger-0.8.253/router.php
```

Abra `http://127.0.0.1:8775/`. O router é usado porque o servidor embutido do PHP não lê `.htaccess`. O teste automatizado também verifica Range, ETag, travessia de diretórios, chave privada, integridade dos blocos, o manifesto transformado e funcionamento do Worker/offline. A configuração real de reescrita do plano Hostinger ainda precisa ser validada após o envio.

## Atualizações, offline e desempenho

O pacote recalcula tamanhos e hashes do manifesto offline depois da minificação e da remoção de fontes redundantes. A criptografia não é executada no navegador nem a cada frame da gameplay. O PHP descriptografa somente os blocos pedidos; isso ainda consome CPU de hospedagem por requisição. Não há cache de mídia descriptografada no disco público.

A primeira carga e o download offline dependem dos limites de CPU/I/O/conexões do plano contratado. A indexação pode usar APCu, se disponível. As métricas anteriores de um servidor estático não certificam o desempenho da Hostinger. Depois do envio, meça carregamento e download no plano real.

Ao atualizar, publique chave, índice e objetos como um conjunto consistente; mantenha uma cópia do pacote anterior para rollback. O código PHP recusa um destino de build já existente. Para os jogadores, a atualização da interface offline usa o fluxo já existente, preservando as músicas baixadas.

Se a migração mudar o domínio ou a origem do jogo, o navegador usará outro armazenamento local. Exporte o backup dos jogadores no endereço antigo e restaure-o no novo antes de abandonar o site anterior. Downloads de músicas e cache não fazem parte desse backup e precisam ser preparados novamente na nova origem.

## Licenças e fontes

Os avisos de autoria/licença são preservados na minificação. As licenças da PIURED, do parser SSC e do Font Awesome são servidas em `licenses/` e incluídas no download offline. A PIURED/parser incluem componentes GPL; minificar ou criptografar não muda as obrigações de redistribuição nem torna esses componentes exclusivos. Preserve e disponibilize os fontes correspondentes conforme as licenças aplicáveis ao distribuir a versão. Os fontes editáveis permanecem no repositório, separados do pacote público. Esta variante não remove licenças nem oferece uma forma de contorná-las.

Referências: [configuração de PHP na Hostinger](https://www.hostinger.com/support/1575755-how-to-change-the-php-version-of-your-hostinger-hosting-plan/), [extensões PHP na Hostinger](https://www.hostinger.com/support/4667515-how-to-manage-php-extensions-and-options-in-hostinger/), [AES-GCM no PHP/OpenSSL](https://www.php.net/manual/en/function.openssl-decrypt.php), [Terser](https://github.com/terser/terser) e [licença PIURED](../piured-engine/LICENSE).
