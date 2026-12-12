/* Source text -> Portuguese (Brazil), English and Spanish. Placeholders preserve runtime values.
 * Game terms, song metadata and player names keep their original spelling.
 * This file is intentionally a script: all three dictionaries are available offline,
 * with no fetch or parsing required when switching language.
 */
(function(root){
  'use strict';
  const rows=`
Bloqueado: indisponível no modo offline|Locked: unavailable in offline mode|Bloqueado: no disponible en modo sin conexión
Busca indisponível no modo offline.|Search unavailable in offline mode.|Búsqueda no disponible en modo sin conexión.
Online Matching indisponível no modo offline.|Online Matching unavailable in offline mode.|Online Matching no disponible en modo sin conexión.
Distribuição PHP para Hostinger|PHP distribution for Hostinger|Distribución PHP para Hostinger
Branch de proteção passa a gerar um pacote PHP separado, com arquivos e índice criptografados em AES-256-GCM fora de public_html e chave mantida somente no servidor.|The protection branch now builds a separate PHP package, with files and index encrypted using AES-256-GCM outside public_html and the key kept only on the server.|La rama de protección genera un paquete PHP separado, con archivos e índice cifrados mediante AES-256-GCM fuera de public_html y la clave guardada solo en el servidor.
JavaScript minificado sem sourcemaps e fontes redundantes dos bundles removidos da distribuição, preservando os avisos de licença.|JavaScript minified without sourcemaps and redundant bundle sources removed from the distribution, preserving license notices.|JavaScript minificado sin sourcemaps y fuentes redundantes de los bundles eliminadas de la distribución, conservando los avisos de licencia.
Entrega PHP mantém URLs, Workers, Service Worker, cache offline e requisições parciais de áudio e vídeo; o manifesto offline recebe os hashes dos arquivos transformados.|PHP delivery preserves URLs, Workers, the Service Worker, offline caching and partial audio/video requests; the offline manifest uses the hashes of the transformed files.|La entrega PHP conserva URLs, Workers, Service Worker, caché sin conexión y solicitudes parciales de audio y vídeo; el manifiesto sin conexión usa los hashes de los archivos transformados.
Criptografia protege os arquivos armazenados no servidor; o conteúdo entregue ao navegador e os downloads offline continuam recuperáveis pelo usuário.|Encryption protects files stored on the server; content delivered to the browser and offline downloads remain recoverable by the user.|El cifrado protege los archivos almacenados en el servidor; el contenido entregado al navegador y las descargas sin conexión siguen siendo recuperables por el usuario.
Fluidez da seleção e preparação offline|Selection smoothness and offline preparation|Fluidez de la selección y preparación sin conexión
Seleção interpreta os charts em Worker e mantém um cache limitado de metadados, evitando repetir a leitura das notas e a espera fixa ao revisitar músicas.|Selection parses charts in a Worker and keeps a bounded metadata cache, avoiding repeated note parsing and the fixed delay when revisiting songs.|La selección interpreta los charts en un Worker y mantiene una caché limitada de metadatos, evitando repetir la lectura de notas y la espera fija al volver a las canciones.
Carrossel reaproveita cartões e imagens vizinhas, usa rolagem nativa do navegador e prepara a arte próxima à seleção em períodos livres.|The carousel reuses neighboring cards and images, uses native browser scrolling and prepares nearby artwork during idle periods.|El carrusel reutiliza tarjetas e imágenes vecinas, usa el desplazamiento nativo del navegador y prepara las imágenes cercanas durante períodos libres.
Gameplay prepara texturas e shaders antes de iniciar a reprodução, com espera limitada para o BGA e os recursos opcionais.|Gameplay prepares textures and shaders before starting playback, with bounded waits for the BGA and optional resources.|La partida prepara texturas y shaders antes de iniciar la reproducción, con esperas limitadas para el BGA y los recursos opcionales.
Modo offline deixa de tentar rede para arquivos ausentes do cache, verificações automáticas de versão e chamadas de matchmaking; favicon passa a integrar a interface baixada.|Offline mode no longer attempts network access for cache misses, automatic version checks or matchmaking calls; the favicon is included in the downloaded interface.|El modo sin conexión deja de intentar acceder a la red para archivos ausentes de la caché, comprobaciones automáticas de versión y llamadas de matchmaking; el favicon se incluye en la interfaz descargada.
Regressões de cache, Worker indisponível, navegação rápida e ausência de rede validadas no Brave.|Cache, unavailable Worker, rapid navigation and no-network regressions validated in Brave.|Regresiones de caché, Worker no disponible, navegación rápida y ausencia de red validadas en Brave.
ONLINE MATCHING BLOQUEADO · INDISPONÍVEL NO MODO OFFLINE|ONLINE MATCHING LOCKED · UNAVAILABLE IN OFFLINE MODE|ONLINE MATCHING BLOQUEADO · NO DISPONIBLE SIN CONEXIÓN
Músicas com falha|Failed songs|Canciones con errores
Download concluído: 1 música baixada.|Download complete: 1 song downloaded.|Descarga completada: 1 canción descargada.
Tentar novamente as músicas com falha|Retry failed songs|Reintentar canciones con errores
Download concluído: {0} músicas baixadas.|Download complete: {0} songs downloaded.|Descarga completada: {0} canciones descargadas.
Download finalizado: {0} músicas baixadas e {1} com falha. Consulte a lista e tente novamente as músicas com falha.|Download finished: {0} songs downloaded and {1} failed. Check the list and retry the failed songs.|Descarga finalizada: {0} canciones descargadas y {1} con errores. Consulta la lista y reintenta las canciones con errores.
chart inválido|invalid chart|chart no válido
áudio não informado|audio not specified|audio no especificado
1. Baixe a interface|1. Download the interface|1. Descarga la interfaz
Baixe a interface para liberar os downloads de músicas e canais.|Download the interface to enable song and channel downloads.|Descarga la interfaz para habilitar las descargas de canciones y canales.
Baixe a interface antes de baixar músicas ou canais.|Download the interface before downloading songs or channels.|Descarga la interfaz antes de descargar canciones o canales.
Baixar interface|Download interface|Descargar interfaz
Interface baixada|Interface downloaded|Interfaz descargada
Baixando interface…|Downloading interface…|Descargando interfaz…
Download da interface cancelado. Tente novamente.|Interface download canceled. Try again.|Descarga de la interfaz cancelada. Inténtalo de nuevo.
Selecionar todas|Select all|Seleccionar todas
Remover selecionadas|Remove selected|Eliminar seleccionadas
{0} selecionadas|{0} selected|{0} seleccionadas
{0} downloads removidos. Seus recordes foram mantidos.|{0} downloads removed. Your records were kept.|{0} descargas eliminadas. Tus récords se han conservado.
Removendo downloads…|Removing downloads…|Eliminando descargas…
Não foi possível carregar os recursos gráficos (HTTP {0}).|Unable to load graphics resources (HTTP {0}).|No se pudieron cargar los recursos gráficos (HTTP {0}).
Um arquivo de recursos gráficos está inválido. Tente novamente.|A graphics resource file is invalid. Try again.|Un archivo de recursos gráficos no es válido. Inténtalo de nuevo.
Dispensar aviso de conexão|Dismiss connection notice|Descartar aviso de conexión
Não foi possível baixar "{0}": {1} ({2}). Tente novamente.|Unable to download "{0}": {1} ({2}). Try again.|No se pudo descargar "{0}": {1} ({2}). Inténtalo de nuevo.
falha de conexão|connection failure|fallo de conexión
resposta inválida|invalid response|respuesta no válida
arquivo vazio|empty file|archivo vacío
Downloads offline|Offline downloads|Descargas sin conexión
Baixe os canais que deseja jogar sem internet. Músicas repetidas entre canais são baixadas uma só vez.|Download the channels you want to play without internet. Songs shared by multiple channels are downloaded only once.|Descarga los canales que quieras jugar sin internet. Las canciones compartidas entre canales se descargan una sola vez.
Escolha os canais|Choose channels|Elige los canales
Baixar canais selecionados|Download selected channels|Descargar canales seleccionados
Baixar música selecionada|Download selected song|Descargar canción seleccionada
Preparar apenas a interface|Prepare interface only|Preparar solo la interfaz
Cancelar download|Cancel download|Cancelar descarga
Mostrar só músicas baixadas|Show downloaded songs only|Mostrar solo canciones descargadas
Músicas baixadas|Downloaded songs|Canciones descargadas
Os downloads ficam neste navegador e podem ser removidos para liberar espaço. O navegador pode apagar arquivos se o dispositivo ficar sem espaço. Skins não baixadas usam PHOENIX 2 sem internet.|Downloads stay in this browser and can be removed to free space. The browser may delete files if the device runs out of space. Skins that have not been downloaded use PHOENIX 2 offline.|Las descargas quedan en este navegador y se pueden eliminar para liberar espacio. El navegador puede borrar archivos si el dispositivo se queda sin espacio. Las skins no descargadas usan PHOENIX 2 sin conexión.
Downloads offline exigem HTTPS ou localhost e um navegador compatível.|Offline downloads require HTTPS or localhost and a compatible browser.|Las descargas sin conexión requieren HTTPS o localhost y un navegador compatible.
Downloads offline exigem HTTPS ou localhost e um navegador com suporte a armazenamento offline.|Offline downloads require HTTPS or localhost and a browser that supports offline storage.|Las descargas sin conexión requieren HTTPS o localhost y un navegador compatible con almacenamiento sin conexión.
Sem internet. Use as músicas já baixadas.|No internet connection. Use your downloaded songs.|Sin conexión a internet. Usa las canciones ya descargadas.
Interface disponível offline.|Interface available offline.|Interfaz disponible sin conexión.
A interface será preparada no primeiro download.|The interface will be prepared with the first download.|La interfaz se preparará con la primera descarga.
Música selecionada: {0}|Selected song: {0}|Canción seleccionada: {0}
Música selecionada: {0} · Disponível offline|Selected song: {0} · Available offline|Canción seleccionada: {0} · Disponible sin conexión
{0} · Disponível offline|{0} · Available offline|{0} · Disponible sin conexión
{0} · {1}/{2} baixadas|{0} · {1}/{2} downloaded|{0} · {1}/{2} descargadas
Músicas: {0} · Espaço livre estimado: {1}|Songs: {0} · Estimated free space: {1}|Canciones: {0} · Espacio libre estimado: {1}
Primeiro download: {0} para preparar a interface, além das músicas escolhidas.|First download: {0} to prepare the interface, plus the selected songs.|Primera descarga: {0} para preparar la interfaz, además de las canciones elegidas.
Não foi possível consultar o espaço disponível.|Unable to check available storage.|No se pudo consultar el espacio disponible.
Remover download: {0}|Remove download: {0}|Eliminar descarga: {0}
Remover|Remove|Eliminar
Download removido. Seus recordes foram mantidos.|Download removed. Your records were kept.|Descarga eliminada. Tus récords se han conservado.
Preparando download…|Preparing download…|Preparando descarga…
Preparando o jogo para uso offline…|Preparing the game for offline play…|Preparando el juego para jugar sin conexión…
Preparando o jogo para uso offline… {0}/{1}|Preparing the game for offline play… {0}/{1}|Preparando el juego para jugar sin conexión… {0}/{1}
Baixando: {0}|Downloading: {0}|Descargando: {0}
Baixando músicas… {0}/{1}|Downloading songs… {0}/{1}|Descargando canciones… {0}/{1}
{0} músicas baixadas. Os canais selecionados estão disponíveis offline.|{0} songs downloaded. The selected channels are available offline.|{0} canciones descargadas. Los canales seleccionados están disponibles sin conexión.
Música disponível offline.|Song available offline.|Canción disponible sin conexión.
Interface disponível offline. Escolha os canais que deseja baixar.|Interface available offline. Choose the channels to download.|Interfaz disponible sin conexión. Elige los canales que quieras descargar.
Cancelando download…|Canceling download…|Cancelando descarga…
Mostrando apenas músicas baixadas.|Showing downloaded songs only.|Mostrando solo canciones descargadas.
Mostrando a biblioteca completa.|Showing the full library.|Mostrando la biblioteca completa.
Espaço insuficiente. Remova downloads e tente novamente. As músicas concluídas foram mantidas.|Not enough storage. Remove downloads and try again. Completed songs were kept.|Espacio insuficiente. Elimina descargas e inténtalo de nuevo. Las canciones completadas se han conservado.
Download cancelado. As músicas concluídas foram mantidas.|Download canceled. Completed songs were kept.|Descarga cancelada. Las canciones completadas se han conservado.
Conecte-se à internet para baixar músicas.|Connect to the internet to download songs.|Conéctate a internet para descargar canciones.
Já existe um download em andamento.|A download is already in progress.|Ya hay una descarga en curso.
Aguarde ou cancele o download antes de remover músicas.|Wait for the download or cancel it before removing songs.|Espera a que termine la descarga o cancélala antes de eliminar canciones.
Não foi possível preparar o jogo offline. Verifique a conexão e o espaço disponível.|Unable to prepare the game offline. Check your connection and available storage.|No se pudo preparar el juego sin conexión. Comprueba la conexión y el espacio disponible.
O download demorou demais. Verifique a conexão e tente novamente.|The download took too long. Check your connection and try again.|La descarga tardó demasiado. Comprueba la conexión e inténtalo de nuevo.
Um arquivo da música está indisponível. Tente novamente.|A song file is unavailable. Try again.|Un archivo de la canción no está disponible. Inténtalo de nuevo.
Um arquivo da música está vazio.|A song file is empty.|Un archivo de la canción está vacío.
Chart indisponível para download.|Chart unavailable for download.|Chart no disponible para descargar.
A música não possui áudio para download.|The song has no audio to download.|La canción no tiene audio para descargar.
Progresso do download|Download progress|Progreso de la descarga
Sem internet. Alguns recursos estão indisponíveis.|No internet connection. Some features are unavailable.|Sin conexión a internet. Algunas funciones no están disponibles.
Não foi possível verificar a conexão. Tente novamente.|Unable to verify the connection. Try again.|No se pudo verificar la conexión. Inténtalo de nuevo.
Conexão restabelecida.|Connection restored.|Conexión restablecida.
Verificar conexão|Check connection|Verificar conexión
Sem internet. Reconecte para carregar a biblioteca.|No internet connection. Reconnect to load the library.|Sin conexión a internet. Vuelve a conectarte para cargar la biblioteca.
Não foi possível carregar a biblioteca. Verifique a conexão e tente novamente.|Unable to load the library. Check your connection and try again.|No se pudo cargar la biblioteca. Comprueba la conexión e inténtalo de nuevo.
Sem internet. Reconecte e tente carregar esta música novamente.|No internet connection. Reconnect and try loading this song again.|Sin conexión a internet. Vuelve a conectarte e intenta cargar esta canción de nuevo.
Transição entre músicas|Song transitions|Transición entre canciones
Seleção de músicas com NEXT e PREVIOUS acompanhados de um feixe elétrico direcional, inspirado na referência do PHOENIX 2.|Song selection with NEXT and PREVIOUS accompanied by a directional electric beam, inspired by the PHOENIX 2 reference.|Selección de canciones con NEXT y PREVIOUS acompañados de un haz eléctrico direccional, inspirado en la referencia de PHOENIX 2.
O efeito acompanha teclado, setas, clique e toque, sem bloquear a navegação ou aguardar os charts; movimento reduzido desativa a animação.|The effect follows keyboard, arrows, clicks and touch without blocking navigation or waiting for charts; reduced motion disables the animation.|El efecto sigue teclado, flechas, clic y toque sin bloquear la navegación ni esperar los charts; el movimiento reducido desactiva la animación.
Capturas do README renovadas com a interface atual, incluindo os modos de BGA e a apresentação de novos títulos no desktop e no celular.|README screenshots refreshed with the current interface, including BGA modes and new title presentations on desktop and mobile.|Capturas del README renovadas con la interfaz actual, incluidos los modos BGA y la presentación de nuevos títulos en escritorio y móvil.
Documentação atualizada|Updated documentation|Documentación actualizada
README atualizado com os modos BGA, a animação de títulos, o backup criptografado, a Game Shop e as informações atuais de versão, mantendo a identificação das capturas históricas.|README updated with BGA modes, title animations, encrypted backups, Game Shop and current version information, while retaining the identification of historical screenshots.|README actualizado con modos BGA, animaciones de títulos, backups cifrados, Game Shop y la versión actual, manteniendo la identificación de las capturas históricas.
Modos de fundo da gameplay|Gameplay background modes|Modos de fondo del juego
BGA OFF mostra somente o banner estático da música, sem reproduzir vídeo.|BGA OFF shows only the static song banner, without playing video.|BGA OFF muestra solamente el banner estático de la canción, sin reproducir vídeo.
BGA DARK reproduz o vídeo PHOENIX 2 com uma camada preta de 65% sobre o fundo, mantendo o brilho das notas e dos controles.|BGA DARK plays the PHOENIX 2 video with a 65% black overlay on the background, retaining note and control brightness.|BGA DARK reproduce el vídeo PHOENIX 2 con una capa negra del 65% sobre el fondo, conservando el brillo de las notas y los controles.
Os modos também são respeitados na prévia do touchpad, com liberação do vídeo ao fechar a prévia.|The modes also apply to the touchpad preview, releasing the video when the preview closes.|Los modos también se aplican a la vista previa del touchpad, liberando el vídeo al cerrarla.
Logo do BGA reduzido em 25%|BGA logo reduced by 25%|Logo BGA reducido un 25%
Logo do BGA reduzido em 25% em relação ao tamanho anterior, preservando a centralização, o pulso, a transparência e os 30 FPS.|BGA logo reduced by 25% from its previous size, preserving centering, pulsing, transparency and 30 FPS.|Logo BGA reducido un 25% respecto al tamaño anterior, conservando el centrado, el pulso, la transparencia y los 30 FPS.
Novo ajuste do logo no BGA|Further BGA logo adjustment|Nuevo ajuste del logo BGA
Logo do BGA reduzido em mais aproximadamente 8%, preservando o pulso, a transparência e os 30 FPS.|BGA logo reduced by about another 8%, preserving pulsing, transparency and 30 FPS.|Logo BGA reducido aproximadamente otro 8%, conservando el pulso, la transparencia y los 30 FPS.
Logo menor no BGA|Smaller BGA logo|Logo BGA más pequeño
Logo do BGA reduzido em aproximadamente 9%, mantendo a centralização, o pulso e os 30 FPS.|BGA logo reduced by about 9%, retaining centering, pulsing and 30 FPS.|Logo BGA reducido aproximadamente un 9%, manteniendo el centrado, el pulso y los 30 FPS.
Logo do BGA sem vulto preto|BGA logo without dark shadow|Logo BGA sin mancha negra
Removida a camada de sombra adicionada ao logo na composição do BGA, preservando sua transparência durante a aproximação e o recuo.|Removed the added logo shadow layer from the BGA composition, preserving transparency while moving forward and backward.|Se eliminó la capa de sombra añadida al logo en la composición BGA, conservando la transparencia al acercarse y alejarse.
Vídeo regenerado com composição alfa explícita, mantendo 720p e 30 FPS constantes.|Video regenerated with explicit alpha compositing, retaining 720p and constant 30 FPS.|Vídeo regenerado con composición alfa explícita, manteniendo 720p y 30 FPS constantes.
BGA com reprodução fluida|Smooth BGA playback|Reproducción fluida de BGA
Vídeo do BGA refeito a partir da fonte original, com 30 FPS constantes e todos os quadros preservados; a exportação anterior tinha aproximadamente 7,4 FPS.|BGA video rebuilt from the original source at a constant 30 FPS, preserving every frame; the previous export had about 7.4 FPS.|Vídeo BGA regenerado desde la fuente original a 30 FPS constantes, conservando todos los fotogramas; la exportación anterior tenía aproximadamente 7,4 FPS.
BGA em 720p, H.264 Baseline e formato de cor compatível, com metadados no início do arquivo e codificação voltada à decodificação leve.|720p BGA using H.264 Baseline and a compatible pixel format, with metadata at the start of the file and encoding designed for lightweight decoding.|BGA en 720p con H.264 Baseline y formato de color compatible, con metadatos al inicio del archivo y codificación orientada a una decodificación ligera.
Verificação reproduzível da quantidade de quadros, dos intervalos entre eles e da cadência de reprodução dentro da gameplay.|Reproducible verification of frame counts, frame intervals and playback cadence during gameplay.|Verificación reproducible del número de fotogramas, sus intervalos y la cadencia de reproducción durante el juego.
BGA PHOENIX 2 na gameplay|PHOENIX 2 BGA in gameplay|BGA PHOENIX 2 durante el juego
BGA ON reproduz o vídeo PHOENIX 2 com o logo pulsando para frente e para trás, em loop e sem áudio próprio.|BGA ON plays the PHOENIX 2 video with the logo pulsing forward and backward, looping without its own audio.|BGA ON reproduce el vídeo PHOENIX 2 con el logo pulsando hacia delante y atrás, en bucle y sin audio propio.
Vídeo acompanha pausa e retomada e é liberado ao concluir ou abandonar a partida. BGA DARK mantém o banner escurecido e BGA OFF mantém o fundo preto.|Video follows pause and resume and is released when the game ends or is abandoned. BGA DARK retains the dimmed banner and BGA OFF retains the black background.|El vídeo sigue la pausa y la reanudación y se libera al terminar o abandonar la partida. BGA DARK conserva el banner oscurecido y BGA OFF conserva el fondo negro.
Esboço de BGA PHOENIX 2|PHOENIX 2 BGA draft|Boceto de BGA PHOENIX 2
Prévia local combina mainBg2.mp4 com o logo PHOENIX 2 pulsando para frente e para trás, com pausa e visualização em tela cheia.|A local preview combines mainBg2.mp4 with the PHOENIX 2 logo pulsing forward and backward, with pause and fullscreen viewing.|Una vista previa local combina mainBg2.mp4 con el logo PHOENIX 2 pulsando hacia delante y atrás, con pausa y pantalla completa.
Imagens mais leves sem perdas|Lighter lossless images|Imágenes más ligeras sin pérdidas
984 imagens da interface e texturas da gameplay substituídas por WebP menores, com dimensões, transparência, pixels e perfis de cor verificados.|984 interface images and gameplay textures replaced by smaller WebP files, with dimensions, transparency, pixels and color profiles verified.|984 imágenes de interfaz y texturas de juego sustituidas por WebP más pequeños, con dimensiones, transparencia, píxeles y perfiles de color verificados.
Originais substituídos removidos após a atualização dos usos diretos e dos caminhos dinâmicos. Perfis e backups antigos continuam reconhecendo os avatares em PNG.|Replaced originals removed after updating direct uses and dynamic paths. Old profiles and backups still recognize PNG avatars.|Los originales sustituidos se eliminaron tras actualizar los usos directos y las rutas dinámicas. Los perfiles y backups antiguos siguen reconociendo los avatares PNG.
Ícones de instalação, fontes originais das noteskins, animações e imagens sem redução de tamanho mantidos para preservar a compatibilidade.|Installation icons, original noteskin sources, animations and images without size savings retained for compatibility.|Se conservaron los iconos de instalación, las fuentes originales de noteskins, las animaciones y las imágenes sin ahorro de tamaño para mantener la compatibilidad.
Controles da demonstração durante a animação|Demo controls during animation|Controles de demostración durante la animación
Bloco de demonstração fica com opacidade zero durante a repetição e reaparece ao término da sequência, sem interceptar cliques enquanto está oculto.|The demo panel has zero opacity during replay and reappears when the sequence ends, without intercepting clicks while hidden.|El bloque de demostración tiene opacidad cero durante la repetición y reaparece al terminar la secuencia, sin interceptar clics mientras está oculto.
Repetição da demonstração|Demo replay|Repetición de la demostración
Ao clicar em Repetir sequência, o bloco de demonstração sobe para o topo e aguarda dois segundos antes de reiniciar a apresentação.|Clicking Replay sequence moves the demo panel to the top and waits two seconds before restarting the presentation.|Al pulsar Repetir secuencia, el bloque de demostración sube a la parte superior y espera dos segundos antes de reiniciar la presentación.
Conquista sem botão de fechar|Achievement without close button|Conquista sin botón de cierre
Removido o X do canto superior direito da animação de novo título no desktop e no celular.|Removed the X from the upper right corner of the new title animation on desktop and mobile.|Se eliminó la X de la esquina superior derecha de la animación de nuevo título en escritorio y móvil.
Conquista após o resultado completo|Achievement after the complete result|Conquista tras el resultado completo
Tela de novo título aguarda a contagem, o carregamento das artes e as animações da grade e da plate antes de aparecer.|The new title screen waits for counting, artwork loading and grade and plate animations before appearing.|La pantalla de nuevo título espera al recuento, la carga de imágenes y las animaciones de grade y plate antes de aparecer.
Quando há promoção de Pumbility, o novo título aparece após o término da promoção. Sair do resultado cancela apresentações pendentes.|When there is a Pumbility promotion, the new title appears after the promotion ends. Leaving the result cancels pending presentations.|Cuando hay una promoción de Pumbility, el nuevo título aparece al terminar la promoción. Salir del resultado cancela las presentaciones pendientes.
Alinhamento da conquista no desktop|Desktop achievement alignment|Alineación de conquista en escritorio
NEW TITLE centralizado entre as linhas azuis e nome do título centralizado na faixa laranja no desktop.|NEW TITLE centered between the blue lines and the title name centered in the orange band on desktop.|NEW TITLE centrado entre las líneas azules y el nombre del título centrado en la franja naranja en escritorio.
PLAYER 1 reposicionado acima da linha vermelha no desktop.|PLAYER 1 repositioned above the red line on desktop.|PLAYER 1 reposicionado sobre la línea roja en escritorio.
Saída da conquista no celular|Mobile achievement exit|Salida de conquista en móvil
Na saída da animação em retrato, NEW TITLE desliza para a direita e a personagem sai pela esquerda.|At the end of the portrait animation, NEW TITLE slides right and the character exits left.|Al terminar la animación vertical, NEW TITLE se desliza a la derecha y el personaje sale por la izquierda.
PLAYER 1, nome do título, faixa e fundo desaparecem em fade sincronizado, respeitando a preferência de movimento reduzido.|PLAYER 1, the title name, band and background fade out together, respecting the reduced motion preference.|PLAYER 1, el nombre del título, la franja y el fondo se desvanecen juntos, respetando la preferencia de movimiento reducido.
Novo título no celular|New title on mobile|Nuevo título en el móvil
Celebração em retrato ocupa toda a tela, com NEW TITLE, título conquistado e PLAYER 1 centralizados acima da personagem.|Portrait celebration fills the screen, with NEW TITLE, the earned title and PLAYER 1 centered above the character.|La celebración vertical ocupa toda la pantalla, con NEW TITLE, el título conseguido y PLAYER 1 centrados sobre el personaje.
Personagem ganha arte própria para celular, com linhas de neon na parte inferior e faixa do título ampliada para facilitar a leitura.|The character gets dedicated mobile artwork, with neon lines below and a larger title band for easier reading.|El personaje recibe una imagen específica para móvil, con líneas de neón en la parte inferior y una franja de título ampliada para facilitar la lectura.
Novo título conquistado|New title unlocked|Nuevo título conseguido
Animação de novo título|New title animation|Animación de nuevo título
Novos títulos são apresentados com fundo de neon, NEW TITLE, PLAYER 1 e entrada animada da personagem PHOENIX 2.|New titles appear with a neon background, NEW TITLE, PLAYER 1 and an animated PHOENIX 2 character entrance.|Los nuevos títulos se presentan con fondo de neón, NEW TITLE, PLAYER 1 y la entrada animada del personaje PHOENIX 2.
Conquistas aparecem após a contagem da pontuação e em sequência quando vários títulos são desbloqueados, com opção de fechar e respeito à preferência de movimento reduzido.|Achievements appear after score counting and in sequence when multiple titles unlock, with a close option and support for reduced motion.|Las conquistas aparecen después del recuento de puntos y en secuencia al desbloquear varios títulos, con opción de cerrar y respetando la preferencia de movimiento reducido.
Página de prévia permite reproduzir a animação sem alterar as conquistas dos jogadores.|A preview page lets you replay the animation without changing player achievements.|Una página de vista previa permite reproducir la animación sin modificar las conquistas de los jugadores.
Backup criptografado dos jogadores|Encrypted player backups|Backup cifrado de jugadores
Exportação dos dados em JSON criptografado com AES-256-GCM, com validação de integridade antes da restauração.|Data export as AES-256-GCM encrypted JSON with integrity validation before restoring.|Exportación de datos en JSON cifrado con AES-256-GCM y validación de integridad antes de restaurar.
Arquivos alterados, corrompidos ou antigos sem criptografia são recusados sem substituir os dados atuais.|Modified, corrupted or old unencrypted files are rejected without replacing current data.|Los archivos alterados, dañados o antiguos sin cifrar se rechazan sin sustituir los datos actuales.
Backups continuam portáteis entre navegadores e dispositivos. A proteção local contra edição direta não substitui validação em servidor contra clientes modificados.|Backups remain portable across browsers and devices. Local protection against direct editing does not replace server validation against modified clients.|Los backups siguen siendo portátiles entre navegadores y dispositivos. La protección local contra la edición directa no sustituye la validación en servidor contra clientes modificados.
Salve os dados dos jogadores em um JSON criptografado. Arquivos alterados ou backups antigos sem proteção serão recusados.|Save player data in an encrypted JSON file. Modified files or old unprotected backups will be rejected.|Guarda los datos de los jugadores en un JSON cifrado. Los archivos alterados o los backups antiguos sin protección serán rechazados.
Criptografia indisponível. Abra o jogo por HTTPS ou localhost em um navegador atualizado.|Encryption unavailable. Open the game over HTTPS or localhost in an up-to-date browser.|Cifrado no disponible. Abre el juego mediante HTTPS o localhost en un navegador actualizado.
Backup antigo sem criptografia não é aceito. Exporte um novo backup pelo jogo atualizado.|Old unencrypted backups are not accepted. Export a new backup from the updated game.|No se aceptan backups antiguos sin cifrar. Exporta un nuevo backup desde el juego actualizado.
Backup alterado ou corrompido. A restauração foi bloqueada.|Backup modified or corrupted. Restoration was blocked.|Backup alterado o dañado. Se ha bloqueado la restauración.
Conexão online em redes restritas|Online connections on restricted networks|Conexión en línea en redes restringidas
Suporte a TURN com credenciais temporárias fornecidas pelo serviço de sinalização, mantendo o site no GitHub Pages e o segredo permanente somente no servidor.|TURN support with temporary credentials provided by the signaling service, keeping the site on GitHub Pages and the permanent secret only on the server.|Compatibilidad con TURN mediante credenciales temporales del servicio de señalización, manteniendo el sitio en GitHub Pages y el secreto permanente solo en el servidor.
Configuração de relay por UDP, TCP ou TLS e opção de testar conexões somente pela rota alternativa.|Relay configuration over UDP, TCP or TLS and an option to test connections using only the alternative route.|Configuración de relay mediante UDP, TCP o TLS y opción de probar conexiones solo por la ruta alternativa.
Mensagens distinguem ausência de relay, falha ao obter credenciais, autorização recusada e interrupção da conexão; erros isolados de um servidor não encerram uma conexão saudável.|Messages distinguish missing relay, credential retrieval failure, rejected authorization and connection loss; isolated server errors do not close a healthy connection.|Los mensajes distinguen la ausencia de relay, fallos al obtener credenciales, autorización rechazada e interrupciones; los errores aislados de un servidor no cierran una conexión estable.
Tentativas sem resposta e coletas de conexão canceladas liberam seus temporizadores; diagnósticos não expõem endereços dos jogadores nem credenciais.|Unanswered attempts and canceled connection gathering release their timers; diagnostics do not expose player addresses or credentials.|Los intentos sin respuesta y la recopilación de conexión cancelada liberan sus temporizadores; los diagnósticos no exponen direcciones de jugadores ni credenciales.
Configuração de conexão inválida. Avise o responsável pelo jogo.|Invalid connection configuration. Contact the game administrator.|Configuración de conexión no válida. Avisa al responsable del juego.
Configuração da rota alternativa incompleta. Avise o responsável pelo jogo.|Incomplete alternative route configuration. Contact the game administrator.|Configuración de la ruta alternativa incompleta. Avisa al responsable del juego.
A rota alternativa não está disponível nesta instalação. Avise o responsável pelo jogo.|The alternative route is unavailable on this installation. Contact the game administrator.|La ruta alternativa no está disponible en esta instalación. Avisa al responsable del juego.
Não foi possível obter a rota alternativa e a conexão direta não funcionou. Tente novamente ou use outra rede.|Could not obtain the alternative route and the direct connection failed. Try again or use another network.|No se pudo obtener la ruta alternativa y la conexión directa falló. Inténtalo de nuevo o usa otra red.
Não foi possível conectar diretamente e esta instalação não oferece uma rota alternativa. Tente outra rede ou avise o responsável pelo jogo.|Could not connect directly and this installation has no alternative route. Try another network or contact the game administrator.|No se pudo conectar directamente y esta instalación no ofrece una ruta alternativa. Usa otra red o avisa al responsable del juego.
Não foi possível autorizar a rota alternativa. Tente novamente; se persistir, avise o responsável pelo jogo.|Could not authorize the alternative route. Try again; if it persists, contact the game administrator.|No se pudo autorizar la ruta alternativa. Inténtalo de nuevo; si persiste, avisa al responsable del juego.
Não foi possível alcançar a rota alternativa. Tente novamente ou use outra rede.|Could not reach the alternative route. Try again or use another network.|No se pudo acceder a la ruta alternativa. Inténtalo de nuevo o usa otra red.
Não foi possível conectar os jogadores, mesmo pela rota alternativa. Tente novamente ou use outra rede.|Could not connect the players, even through the alternative route. Try again or use another network.|No se pudo conectar a los jugadores, incluso por la ruta alternativa. Inténtalo de nuevo o usa otra red.
A conexão com o rival foi interrompida. Tente novamente quando a rede estiver disponível.|The connection to your opponent was interrupted. Try again when the network is available.|La conexión con tu rival se interrumpió. Inténtalo de nuevo cuando la red esté disponible.
Não foi possível conectar os jogadores. Tente novamente ou use outra rede.|Could not connect the players. Try again or use another network.|No se pudo conectar a los jugadores. Inténtalo de nuevo o usa otra red.
Conectando os jogadores com rota alternativa disponível…|Connecting players with an alternative route available…|Conectando a los jugadores con una ruta alternativa disponible…
Muitas tentativas de conexão. Aguarde um minuto.|Too many connection attempts. Wait a minute.|Demasiados intentos de conexión. Espera un minuto.
Carregamento mais leve|Lighter loading|Carga más ligera
Vídeo de abertura recomprimido de 17,19 para 7,86 MiB, mantendo 1080p, 30 FPS e a duração original; removida a faixa de áudio não utilizada.|Opening video recompressed from 17.19 to 7.86 MiB, retaining 1080p, 30 FPS and the original duration; unused audio track removed.|Vídeo de apertura recomprimido de 17,19 a 7,86 MiB, conservando 1080p, 30 FPS y la duración original; pista de audio no utilizada eliminada.
36 imagens da interface ganham versões WebP sem perdas, com dimensões, pixels e transparência preservados.|36 interface images gain lossless WebP versions with dimensions, pixels and transparency preserved.|36 imágenes de la interfaz reciben versiones WebP sin pérdidas con dimensiones, píxeles y transparencia conservados.
Artes dos julgamentos e NEXT STAGE passam a carregar na preparação da partida ou ao abrir o resultado, liberando a abertura desses downloads.|Judgment and NEXT STAGE artwork now loads during game preparation or when opening the result, removing these downloads from the opening.|Las imágenes de juicios y NEXT STAGE se cargan al preparar la partida o al abrir el resultado, evitando estas descargas durante la apertura.
Gerador de captura da pontuação carregado somente ao solicitar a imagem, com nova tentativa disponível em caso de falha.|Score capture generator loads only when requesting an image, with retry available if loading fails.|El generador de capturas de puntuación se carga solo al solicitar la imagen, con posibilidad de reintentar si falla.
Backup dos jogadores|Player backups|Backup de jugadores
Salve perfis, recordes, histórico, títulos, moedas, itens, metas, favoritos e configurações em um arquivo JSON.|Save profiles, records, history, titles, coins, items, goals, favorites and settings in a JSON file.|Guarda perfiles, récords, historial, títulos, monedas, objetos, metas, favoritos y configuración en un archivo JSON.
Alguns dados locais estão danificados. Os dados originais são preservados; exporte um backup para guardá-los.|Some local data is damaged. Original data is preserved; export a backup to keep a copy.|Algunos datos locales están dañados. Los datos originales se conservan; exporta un backup para guardarlos.
Exportar backup completo|Export full backup|Exportar backup completo
Restaurar backup|Restore backup|Restaurar backup
Substituir os dados do jogo neste navegador?|Replace game data in this browser?|¿Reemplazar los datos del juego en este navegador?
A restauração substitui todos os jogadores e configurações atuais. Exporte seu backup antes de continuar. O jogo será reiniciado.|Restoring replaces all current players and settings. Export your backup before continuing. The game will restart.|La restauración reemplaza todos los jugadores y la configuración actuales. Exporta tu backup antes de continuar. El juego se reiniciará.
Restaurar e reiniciar|Restore and restart|Restaurar y reiniciar
Backup completo exportado. Guarde o arquivo em um local seguro.|Full backup exported. Keep the file in a safe place.|Backup completo exportado. Guarda el archivo en un lugar seguro.
Não foi possível exportar o backup. Verifique o armazenamento do navegador.|Could not export the backup. Check your browser storage.|No se pudo exportar el backup. Revisa el almacenamiento del navegador.
Backup: {0} perfis, {1} entradas e {2} cópias de recuperação.|Backup: {0} profiles, {1} entries and {2} recovery copies.|Backup: {0} perfiles, {1} entradas y {2} copias de recuperación.
Backup validado. Confira os dados antes de restaurar.|Backup validated. Review the data before restoring.|Backup validado. Revisa los datos antes de restaurar.
Arquivo de backup muito grande ou inválido.|Backup file is too large or invalid.|El archivo de backup es demasiado grande o no es válido.
Arquivo JSON inválido.|Invalid JSON file.|Archivo JSON no válido.
Formato de backup inválido ou incompatível.|Invalid or incompatible backup format.|Formato de backup no válido o incompatible.
Backup excede o limite de entradas.|Backup exceeds the entry limit.|El backup supera el límite de entradas.
Entrada de backup inválida.|Invalid backup entry.|Entrada de backup no válida.
Cópia de recuperação inválida.|Invalid recovery copy.|Copia de recuperación no válida.
O backup contém dados inválidos.|The backup contains invalid data.|El backup contiene datos no válidos.
Falha ao restaurar e recuperar os dados anteriores. Preserve o arquivo de backup e libere espaço no navegador.|Restoring and recovering previous data failed. Keep the backup file and free up browser storage.|No se pudo restaurar ni recuperar los datos anteriores. Conserva el archivo de backup y libera espacio en el navegador.
Não foi possível restaurar. Os dados anteriores foram mantidos.|Could not restore. Previous data was kept.|No se pudo restaurar. Se conservaron los datos anteriores.
Proteção dos dados e backup completo|Data protection and full backup|Protección de datos y backup completo
Perfis e recordes danificados deixam de interromper a leitura dos demais dados. O conteúdo original é preservado em cópias de recuperação antes de qualquer substituição.|Damaged profiles and records no longer interrupt reading other data. Original content is preserved in recovery copies before any replacement.|Los perfiles y récords dañados ya no interrumpen la lectura de otros datos. El contenido original se conserva en copias de recuperación antes de cualquier reemplazo.
Configurações permite exportar e restaurar backup completo dos jogadores, com validação, confirmação e recuperação dos dados anteriores em caso de falha na gravação.|Settings lets you export and restore a full player backup with validation, confirmation and recovery of previous data if saving fails.|Configuración permite exportar y restaurar un backup completo de jugadores con validación, confirmación y recuperación de los datos anteriores si falla la escritura.
Versões de cache dos scripts e estilos sincronizadas entre a seleção e a gameplay, com comando de verificação para próximas entregas.|Script and stylesheet cache versions synchronized between selection and gameplay with a validation command for future releases.|Versiones de caché de scripts y estilos sincronizadas entre la selección y la partida con un comando de validación para futuras entregas.
Capturas de testes, relatórios gerados e bytecode Python retirados do controle de versão e incluídos no .gitignore; arquivos locais preservados.|Test captures, generated reports and Python bytecode removed from version control and added to .gitignore; local files preserved.|Capturas de pruebas, informes generados y bytecode de Python retirados del control de versiones y añadidos a .gitignore; archivos locales conservados.
PARTIDA ATUAL|CURRENT PLAY|PARTIDA ACTUAL
Atual|Current|Actual
Idioma|Language|Idioma
Command Window sem cortes|Command Window without clipping|Command Window sin recortes
Textos dos comandos ajustados à moldura de cada ícone, com tamanho proporcional e atualização ao trocar o idioma.|Command text fitted to each icon frame, with proportional sizing and updates when switching languages.|Textos de comandos ajustados al marco de cada icono, con tamaño proporcional y actualización al cambiar el idioma.
Offset sem controle deslizante, mantendo a entrada numérica, os botões de ajuste e o sinal dos valores negativos.|Offset without a slider, preserving numeric input, adjustment buttons and negative signs.|Offset sin control deslizante, conservando la entrada numérica, los botones de ajuste y el signo de los valores negativos.
Ícones adaptados a telas horizontais baixas para manter as opções visíveis dentro da janela.|Icons adapted to short landscape screens to keep options visible inside the window.|Iconos adaptados a pantallas horizontales bajas para mantener las opciones visibles dentro de la ventana.
Offset em segundos|Offset in seconds|Offset en segundos
Touchpad até as bordas|Touchpad to the screen edges|Touchpad hasta los bordes
Tamanho do pad ampliado até 300%, com encaixe na área disponível para manter os controles dentro da tela.|Pad size increased up to 300%, fitted to the available area to keep controls inside the screen.|Tamaño del pad ampliado hasta el 300%, ajustado al espacio disponible para mantener los controles dentro de la pantalla.
Removidas as margens laterais fixas em retrato, com ajuste pela largura real do conjunto nos modos Double e Half Double.|Removed fixed portrait side margins, fitting the actual pad group width in Double and Half Double.|Eliminados los márgenes laterales fijos en vertical, ajustando el ancho real del conjunto en Double y Half Double.
Diminuir|Decrease|Disminuir
Aumentar|Increase|Aumentar
Ajustes do touchpad com botões|Touchpad adjustments with buttons|Ajustes del touchpad con botones
Controles deslizantes substituídos por botões de menos e mais, com valor percentual visível e ajuste de 1% por toque.|Sliders replaced with minus and plus buttons, with visible percentages and 1% adjustments per tap.|Controles deslizantes sustituidos por botones de menos y más, con porcentajes visibles y ajustes de 1% por toque.
Pressionar e segurar repete o ajuste; os limites, a prévia, o salvamento e os perfis por modo e orientação foram preservados.|Press and hold repeats adjustments; limits, preview, saving and profiles per mode and orientation are preserved.|Mantener pulsado repite el ajuste; se conservan los límites, la vista previa, el guardado y los perfiles por modo y orientación.
Ícones completos no celular vertical|Unclipped icons on portrait phones|Iconos completos en móviles verticales
Coluna de comandos dimensionada para acomodar os ícones e suas margens internas, evitando cortes nas molduras de velocidade e noteskin.|Command column sized to fit icons and its inner padding, preventing clipped speed and noteskin frames.|Columna de comandos dimensionada para alojar los iconos y sus márgenes internos, evitando recortes en los marcos de velocidad y noteskin.
Seleção de músicas no horizontal amplo|Song selection on wide landscape screens|Selección de canciones en horizontal amplio
Composição adaptada à referência de 1054 × 450, com cabeçalho proporcional, comandos em linha e título da música ampliado.|Layout adapted to the 1054 × 450 reference, with a proportional header, horizontal commands and a larger song title.|Diseño adaptado a la referencia de 1054 × 450, con cabecera proporcional, comandos en fila y título de canción ampliado.
Sete capas visíveis, seleção central destacada, dificuldade circular e rodapé separados do carrossel.|Seven visible covers, highlighted center selection, circular difficulty and footer separated from the carousel.|Siete portadas visibles, selección central destacada, dificultad circular y pie separados del carrusel.
Fundo e faixas neon ajustados para o formato amplo, preservando as outras telas e orientações.|Background and neon rails adjusted for the wide format, preserving other screens and orientations.|Fondo y franjas de neón ajustados al formato amplio, conservando otras pantallas y orientaciones.
Escolha o idioma da interface. A alteração é aplicada imediatamente.|Choose the interface language. Changes apply immediately.|Elige el idioma de la interfaz. Los cambios se aplican al instante.
Idioma salvo.|Language saved.|Idioma guardado.
Não foi possível salvar o idioma neste navegador.|Unable to save the language in this browser.|No se pudo guardar el idioma en este navegador.
Configurações|Settings|Configuración
CONFIGURAÇÕES|SETTINGS|CONFIGURACIÓN
Fechar configurações|Close settings|Cerrar configuración
Tela cheia|Fullscreen|Pantalla completa
Use toda a tela para jogar.|Use the entire screen to play.|Usa toda la pantalla para jugar.
Fundo da interface|Interface background|Fondo de la interfaz
Preferência visual. Na seleção, o fundo acompanha o banner da música; a abertura tem vídeo próprio.|Visual preference. During selection, the background follows the song banner; the opening has its own video.|Preferencia visual. En la selección, el fondo sigue el banner de la canción; la apertura tiene su propio vídeo.
Dados neste navegador|Data in this browser|Datos en este navegador
Recordes, histórico e preferências ficam salvos neste dispositivo.|Records, history and preferences are saved on this device.|Los récords, el historial y las preferencias se guardan en este dispositivo.
Ver novidades|What's new|Ver novedades
Apagar dados e cache|Clear data and cache|Borrar datos y caché
Apagar todos os dados locais?|Clear all local data?|¿Borrar todos los datos locales?
Seus recordes, histórico e preferências serão removidos. Essa ação não pode ser desfeita.|Your records, history and preferences will be removed. This action cannot be undone.|Se borrarán tus récords, historial y preferencias. Esta acción no se puede deshacer.
Cancelar|Cancel|Cancelar
Apagar tudo|Clear everything|Borrar todo
As alterações são salvas automaticamente.|Changes are saved automatically.|Los cambios se guardan automáticamente.
Concluído|Done|Listo
FPS na gameplay|Gameplay FPS|FPS en la partida
Mostra um contador discreto no canto inferior esquerdo durante a partida.|Show a small counter in the bottom left corner during gameplay.|Muestra un contador discreto en la esquina inferior izquierda durante la partida.
Mostrar FPS durante a gameplay|Show FPS during gameplay|Mostrar FPS durante la partida
Ativado|Enabled|Activado
Desativado|Disabled|Desactivado
Ativada|Enabled|Activada
Desativada|Disabled|Desactivada
ativado|enabled|activado
desativado|disabled|desactivado
Contador de FPS {0}.|FPS counter {0}.|Contador de FPS {0}.
Não foi possível salvar a preferência de FPS.|Unable to save the FPS preference.|No se pudo guardar la preferencia de FPS.
Atualizações|Updates|Actualizaciones
Reinicie para buscar a versão mais recente do jogo. Recordes, histórico e preferências serão mantidos.|Restart to get the latest game version. Records, history and preferences will be kept.|Reinicia para obtener la versión más reciente del juego. Se conservarán los récords, el historial y las preferencias.
Reiniciar jogo|Restart game|Reiniciar juego
Atualizando…|Updating…|Actualizando…
Buscando as últimas atualizações…|Checking for updates…|Buscando actualizaciones…
Atualizando arquivos: {0} de {1}…|Updating files: {0} of {1}…|Actualizando archivos: {0} de {1}…
Não foi possível atualizar. Verifique a conexão e tente novamente.|Unable to update. Check your connection and try again.|No se pudo actualizar. Comprueba la conexión e inténtalo de nuevo.
Orientação da tela|Screen orientation|Orientación de la pantalla
Sensor acompanha a rotação do aparelho. Vertical e Horizontal travam a orientação. O bloqueio pode exigir tela cheia.|Sensor follows device rotation. Portrait and Landscape lock the orientation. Locking may require fullscreen.|Sensor sigue la rotación del dispositivo. Vertical y Horizontal bloquean la orientación. El bloqueo puede requerir pantalla completa.
Sensor|Sensor|Sensor
Vertical|Portrait|Vertical
Horizontal|Landscape|Horizontal
Orientação salva: {0}.|Orientation saved: {0}.|Orientación guardada: {0}.
Preferência salva. Este navegador não oferece bloqueio de orientação.|Preference saved. This browser does not support orientation locking.|Preferencia guardada. Este navegador no permite bloquear la orientación.
Preferência salva. O bloqueio não foi permitido agora; tente em tela cheia.|Preference saved. Locking was not allowed; try fullscreen.|Preferencia guardada. No se permitió el bloqueo; prueba en pantalla completa.
Não foi possível salvar a orientação.|Unable to save orientation.|No se pudo guardar la orientación.
Preferência de tela salva.|Screen preference saved.|Preferencia de pantalla guardada.
Tela cheia indisponível neste navegador ou momento.|Fullscreen is currently unavailable in this browser.|La pantalla completa no está disponible en este navegador o en este momento.
Estático|Static|Estático
Vídeo|Video|Vídeo
Preferência de fundo salva.|Background preference saved.|Preferencia de fondo guardada.
Teclado|Keyboard|Teclado
Alterar teclas das setas|Change arrow keys|Cambiar las teclas de las flechas
Selecione uma posição e digite uma letra. As teclas do touchpad continuam disponíveis no Command Window.|Select a position and type a letter. Touchpad keys are also available in the Command Window.|Selecciona una posición y escribe una letra. Las teclas del touchpad siguen disponibles en la ventana de comandos.
Superior esquerda|Upper left|Superior izquierda
Superior direita|Upper right|Superior derecha
Centro|Center|Centro
Inferior esquerda|Lower left|Inferior izquierda
Inferior direita|Lower right|Inferior derecha
Tecla de {0} salva.|Key for {0} saved.|Tecla de {0} guardada.
Limpando dados locais…|Clearing local data…|Borrando datos locales…
Calibração guiada de áudio|Guided audio calibration|Calibración guiada de audio
Toque junto com o metrônomo para ajustar a sincronia das notas.|Tap along with the metronome to adjust note synchronization.|Toca al ritmo del metrónomo para ajustar la sincronización de las notas.
Calibrar áudio|Calibrate audio|Calibrar audio
Use a mesma saída de áudio da partida. Após quatro batidas de preparação, pressione Espaço ou toque no botão a cada batida.|Use the same audio output as gameplay. After four lead-in beats, press Space or tap the button on each beat.|Usa la misma salida de audio que en la partida. Tras cuatro pulsos de preparación, pulsa Espacio o toca el botón en cada pulso.
Offset atual|Current offset|Offset actual
Sugestão|Suggestion|Sugerencia
Marcar batida|Tap beat|Marcar pulso
Batidas registradas|Recorded beats|Pulsos registrados
Iniciar medição|Start measurement|Iniciar medición
Testar sugestão|Test suggestion|Probar sugerencia
Salvar offset|Save offset|Guardar offset
Voltar|Back|Volver
Calibração de áudio com a seta central|Audio calibration with the center arrow|Calibración de audio con la flecha central
CALIBRAÇÃO DE ÁUDIO|AUDIO CALIBRATION|CALIBRACIÓN DE AUDIO
Parar|Stop|Detener
Tocar seta central|Tap center arrow|Tocar flecha central
MEDIÇÃO · 100 BPM|MEASUREMENT · 100 BPM|MEDICIÓN · 100 BPM
Escute as quatro batidas de preparação.|Listen to the four lead-in beats.|Escucha los cuatro pulsos de preparación.
Medição concluída. Você pode testar a sugestão antes de salvar.|Measurement complete. You can test the suggestion before saving.|Medición completa. Puedes probar la sugerencia antes de guardarla.
Medição interrompida. Inicie novamente ao voltar para o jogo.|Measurement interrupted. Start again when you return to the game.|Medición interrumpida. Vuelve a empezar al regresar al juego.
Metrônomo parado.|Metronome stopped.|Metrónomo detenido.
Preparando o metrônomo…|Preparing metronome…|Preparando el metrónomo…
A sugestão só é aplicada ao salvar o offset.|The suggestion is applied only when you save the offset.|La sugerencia solo se aplica al guardar el offset.
Toque o botão central quando a seta chegar ao receptor.|Tap the center button when the arrow reaches the receptor.|Toca el botón central cuando la flecha llegue al receptor.
Use a mesma saída de áudio da partida. Toque o botão central quando a seta amarela chegar ao receptor, no ritmo do metrônomo.|Use the same audio output as gameplay. Tap the center button when the yellow arrow reaches the receptor, in time with the metronome.|Usa la misma salida de audio que en la partida. Toca el botón central cuando la flecha amarilla llegue al receptor, al ritmo del metrónomo.
Não foi possível salvar o offset neste navegador.|Unable to save the offset in this browser.|No se pudo guardar el offset en este navegador.
Não foi possível iniciar o áudio. Verifique a saída e tente novamente.|Unable to start audio. Check the output and try again.|No se pudo iniciar el audio. Comprueba la salida e inténtalo de nuevo.
Web Audio indisponível|Web Audio unavailable|Web Audio no disponible
TOQUE PARA ATIVAR|TAP TO ACTIVATE|TOCA PARA ACTIVAR
ou pressione ENTER|or press ENTER|o pulsa ENTER
toque no centro ou pressione ENTER|tap the center or press ENTER|toca el centro o pulsa ENTER
FREE PLAY · RECORDES LOCAIS|FREE PLAY · LOCAL RECORDS|FREE PLAY · RÉCORDS LOCALES
SINGLE PLAYER · RECORDES LOCAIS|SINGLE PLAYER · LOCAL RECORDS|UN JUGADOR · RÉCORDS LOCALES
SINGLE PLAYER|SINGLE PLAYER|UN JUGADOR
PIUWEB · SINGLE PLAYER|PIUWEB · SINGLE PLAYER|PIUWEB · UN JUGADOR
Developed by Daniel Neitzel|Developed by Daniel Neitzel|Desarrollado por Daniel Neitzel
SUBIU DE NÍVEL!|LEVEL UP!|¡SUBISTE DE NIVEL!
DESBLOQUEAR FULL MODE|UNLOCK FULL MODE|DESBLOQUEAR FULL MODE
Desbloquear Full Mode|Unlock Full Mode|Desbloquear Full Mode
Full Mode desbloqueado|Full Mode unlocked|Full Mode desbloqueado
FULL MODE DESBLOQUEADO|FULL MODE UNLOCKED|FULL MODE DESBLOQUEADO
Toque nas setas ou pressione as teclas na ordem abaixo.|Tap the arrows or press the keys in the order below.|Toca las flechas o pulsa las teclas en el orden indicado.
{0} de {1} passos|{0} of {1} steps|{0} de {1} pasos
Escolha seu jogador|Choose your player|Elige tu jugador
Selecione o perfil para jogar neste navegador.|Select a profile to play in this browser.|Selecciona un perfil para jugar en este navegador.
Criar perfil local|Create local profile|Crear perfil local
Criar novo perfil|Create new profile|Crear nuevo perfil
Criar e selecionar perfil|Create and select profile|Crear y seleccionar perfil
Escolha seu nome e avatar. Os dados ficam salvos neste navegador, sem senha.|Choose your name and avatar. Data is saved in this browser, without a password.|Elige tu nombre y avatar. Los datos se guardan en este navegador, sin contraseña.
Nome do jogador|Player name|Nombre del jugador
Escolha seu avatar|Choose your avatar|Elige tu avatar
Copiar recordes, histórico e contador do jogador original (PIUWeb)|Copy records, history and play count from the original player (PIUWeb)|Copiar récords, historial y contador del jugador original (PIUWeb)
Mais avatares de PHOENIX e PHOENIX 2 estão disponíveis na Game Shop.|More PHOENIX and PHOENIX 2 avatars are available in the Game Shop.|Hay más avatares de PHOENIX y PHOENIX 2 disponibles en la tienda.
Já existe um perfil com esse nome.|A profile with this name already exists.|Ya existe un perfil con ese nombre.
Perfil local não encontrado.|Local profile not found.|No se encontró el perfil local.
Perfil da partida não encontrado.|Match profile not found.|No se encontró el perfil de la partida.
Menu do jogador|Player menu|Menú del jugador
Perfil|Profile|Perfil
Perfil do jogador|Player profile|Perfil del jugador
Resumo do jogador|Player summary|Resumen del jugador
Avatar do jogador|Player avatar|Avatar del jugador
Jogador / título|Player / title|Jugador / título
HISTÓRICO|HISTORY|HISTORIAL
Histórico|History|Historial
ESTATÍSTICAS|STATISTICS|ESTADÍSTICAS
Histórico de partidas|Play history|Historial de partidas
Histórico de partidas · {0}|Play history · {0}|Historial de partidas · {0}
Seu histórico começa aqui|Your history starts here|Tu historial empieza aquí
Conclua uma música para ver sua pontuação e julgamentos.|Complete a song to see your score and judgments.|Completa una canción para ver tu puntuación y juicios.
Conclua uma música para preencher seu perfil.|Complete a song to fill in your profile.|Completa una canción para llenar tu perfil.
Nenhuma partida encontrada|No plays found|No se encontraron partidas
Tente outra busca ou limpe os filtros.|Try another search or clear the filters.|Prueba otra búsqueda o borra los filtros.
0 partidas encontradas|0 plays found|0 partidas encontradas
{0}–{1} de {2} partidas · {3} no histórico|{0}–{1} of {2} plays · {3} in history|{0}–{1} de {2} partidas · {3} en el historial
Buscar música|Search songs|Buscar canciones
Filtros e ordenação|Filters and sorting|Filtros y ordenación
Estilo|Style|Estilo
Nível|Level|Nivel
Todos|All|Todos
Todas|All|Todas
Ordenação|Sort order|Orden
Mais recentes|Most recent|Más recientes
Maior pontuação|Highest score|Mayor puntuación
Resultado|Result|Resultado
Sem resultado|No result|Sin resultado
SEM RESULTADO|NO RESULT|SIN RESULTADO
Limpar filtros|Clear filters|Borrar filtros
Data não informada|Date not provided|Fecha no indicada
Estilo não informado|Style not provided|Estilo no indicado
Música sem título|Untitled song|Canción sin título
Habilidade local|Local ability|Habilidad local
HABILIDADE LOCAL|LOCAL ABILITY|HABILIDAD LOCAL
Conclua um chart solo em velocidade normal para começar.|Complete a solo chart at normal speed to get started.|Completa un chart individual a velocidad normal para empezar.
{0} de {1} charts no índice|{0} of {1} charts in the index|{0} de {1} charts en el índice
Faixa máxima|Maximum tier|Rango máximo
Próxima faixa em {0} pts|Next tier in {0} pts|Siguiente rango en {0} pts
Sem faixa · Bronze em {0} pts|Unranked · Bronze in {0} pts|Sin rango · Bronce en {0} pts
Sem faixa|Unranked|Sin rango
Ver charts e cálculo|View charts and calculation|Ver charts y cálculo
Como funciona|How it works|Cómo funciona
Somam-se os 50 melhores charts Single ou Double com Stage Pass, em velocidade normal. O Top 50 geral é selecionado da lista combinada, sem somar os subtotais. Por chart, os pontos são o nível × 10 × (score ÷ 1.000.000)², arredondados.|The best 50 Single or Double charts with Stage Pass at normal speed are counted. The overall Top 50 is selected from the combined list without adding subtotals. Points per chart are level × 10 × (score ÷ 1,000,000)², rounded.|Se cuentan los 50 mejores charts Single o Double con Stage Pass a velocidad normal. El Top 50 general se selecciona de la lista combinada, sin sumar subtotales. Los puntos por chart son nivel × 10 × (score ÷ 1.000.000)², redondeados.
Títulos|Titles|Títulos
Títulos · {0}|Titles · {0}|Títulos · {0}
Equipado: {0}|Equipped: {0}|Equipado: {0}
Recalcular conquistas|Recalculate achievements|Recalcular logros
Exibir títulos|Show titles|Mostrar títulos
Conquistados|Earned|Conseguidos
Todos os títulos|All titles|Todos los títulos
Bloqueados|Locked|Bloqueados
Bloqueado|Locked|Bloqueado
Equipado|Equipped|Equipado
Equipar|Equip|Equipar
Nenhum título nesta seleção.|No titles in this selection.|No hay títulos en esta selección.
Indisponível: {0}|Unavailable: {0}|No disponible: {0}
Progresso de {0}|Progress for {0}|Progreso de {0}
Ranking local de Pumbility|Local Pumbility ranking|Clasificación local de Pumbility
Top 50 geral de cada perfil neste navegador. O título equipado é escolhido pelo jogador.|Overall Top 50 for each profile in this browser. Players choose their equipped title.|Top 50 general de cada perfil en este navegador. El jugador elige el título equipado.
Pontos|Points|Puntos
Emblema|Badge|Insignia
Metas de Pumbility|Pumbility goals|Metas de Pumbility
Metas de Pumbility · {0}|Pumbility goals · {0}|Metas de Pumbility · {0}
Sugestões a partir dos seus recordes. O ganho considera a substituição de charts no Top 50 e o arredondamento do cálculo atual.|Suggestions based on your records. Gains account for chart replacement in the Top 50 and rounding in the current calculation.|Sugerencias basadas en tus récords. La ganancia considera la sustitución de charts en el Top 50 y el redondeo del cálculo actual.
Conclua charts Single ou Double em velocidade normal para receber sugestões. Charts com score máximo ou sem ganho possível não geram novas metas.|Complete Single or Double charts at normal speed to get suggestions. Charts with maximum scores or no possible gain do not generate new goals.|Completa charts Single o Double a velocidad normal para recibir sugerencias. Los charts con puntuación máxima o sin ganancia posible no generan nuevas metas.
Progresso da meta|Goal progress|Progreso de la meta
META CONCLUÍDA!|GOAL COMPLETED!|¡META COMPLETADA!
Esta meta não está mais disponível. Atualize o perfil.|This goal is no longer available. Refresh the profile.|Esta meta ya no está disponible. Actualiza el perfil.
PIUWEB · COSMÉTICOS LOCAIS|PIUWEB · LOCAL COSMETICS|PIUWEB · COSMÉTICOS LOCALES
Ganhe 20 moedas por Stage Pass em velocidade normal, mais 5 com score a partir de 950.000. AUTOPLAY, HJ, treino e partidas abandonadas não rendem moedas.|Earn 20 coins per Stage Pass at normal speed, plus 5 for scores of 950,000 or more. AUTOPLAY, HJ, practice and abandoned plays do not earn coins.|Gana 20 monedas por Stage Pass a velocidad normal, más 5 con una puntuación de 950.000 o más. AUTOPLAY, HJ, práctica y partidas abandonadas no dan monedas.
As compras usam apenas moedas do jogo. Saldo, itens e metas ficam neste navegador e pertencem ao perfil selecionado.|Purchases use only in-game coins. Balance, items and goals are stored in this browser and belong to the selected profile.|Las compras solo usan monedas del juego. El saldo, los objetos y las metas se guardan en este navegador y pertenecen al perfil seleccionado.
Categoria da loja|Shop category|Categoría de la tienda
Todos os itens|All items|Todos los objetos
Avatares|Avatars|Avatares
Molduras|Frames|Marcos
Cartões de jogador|Player cards|Tarjetas de jugador
Temas|Themes|Temas
Adquirido|Owned|Adquirido
Comprar|Buy|Comprar
{0} moedas|{0} coins|{0} monedas
{0} MOEDAS · {1}|{0} COINS · {1}|{0} MONEDAS · {1}
Pronto! Item atualizado no seu perfil.|Done! Item updated in your profile.|¡Listo! Objeto actualizado en tu perfil.
Restaurar visual padrão|Restore default appearance|Restaurar apariencia predeterminada
Avatar clássico|Classic avatar|Avatar clásico
Coleção clássica · avatar de perfil.|Classic collection · profile avatar.|Colección clásica · avatar de perfil.
Cartão Circuito|Circuit card|Tarjeta Circuito
Cartão Festival|Festival card|Tarjeta Festival
Cartão Sakura|Sakura card|Tarjeta Sakura
Circuitos azuis atrás da sua identidade, inclusive online.|Blue circuits behind your identity, including online.|Circuitos azules detrás de tu identidad, también en línea.
Pétalas e tons rosados no cartão de jogador.|Petals and pink tones on the player card.|Pétalos y tonos rosados en la tarjeta de jugador.
Luz neon com pulsação suave.|Neon light with a gentle pulse.|Luz de neón con pulsación suave.
Partículas Estelares|Star particles|Partículas estelares
Partículas luminosas na moldura.|Glowing particles in the frame.|Partículas luminosas en el marco.
Luzes azuis na seleção e nos resultados.|Blue lights in selection and results.|Luces azules en la selección y los resultados.
Luzes violetas na seleção e nos resultados.|Violet lights in selection and results.|Luces violetas en la selección y los resultados.
Acabamento dourado sutil, mantendo as cores de cada direção. Usa PHOENIX2.|Subtle gold finish, preserving each direction's colors. Uses PHOENIX2.|Acabado dorado sutil, conservando los colores de cada dirección. Usa PHOENIX2.
Acabamento frio sutil, mantendo as cores de cada direção. Usa PHOENIX2.|Subtle cool finish, preserving each direction's colors. Uses PHOENIX2.|Acabado frío sutil, conservando los colores de cada dirección. Usa PHOENIX2.
Você já possui este item.|You already own this item.|Ya tienes este objeto.
Item não encontrado.|Item not found.|Objeto no encontrado.
Dados da loja inválidos. Nenhum dado foi alterado.|Invalid shop data. No data was changed.|Datos de la tienda no válidos. No se modificó ningún dato.
CANAIS|CHANNELS|CANALES
Canais|Channels|Canales
NÍVEL SELECIONADO|SELECTED LEVEL|NIVEL SELECCIONADO
ESCOLHA O NÍVEL|CHOOSE LEVEL|ELIGE EL NIVEL
SEM MÚSICAS DISPONÍVEIS|NO SONGS AVAILABLE|NO HAY CANCIONES DISPONIBLES
VERIFICANDO MÚSICAS…|CHECKING SONGS…|COMPROBANDO CANCIONES…
Verificando músicas|Checking songs|Comprobando canciones
BLOQUEADO · SEM MÚSICAS|LOCKED · NO SONGS|BLOQUEADO · SIN CANCIONES
Bloqueado: sem músicas|Locked: no songs|Bloqueado: sin canciones
CANAL BLOQUEADO · SEM MÚSICAS NESTA BIBLIOTECA|CHANNEL LOCKED · NO SONGS IN THIS LIBRARY|CANAL BLOQUEADO · SIN CANCIONES EN ESTA BIBLIOTECA
Este canal ainda não possui músicas nesta biblioteca.|This channel has no songs in this library yet.|Este canal aún no tiene canciones en esta biblioteca.
Não há charts neste modo e nível. Escolha outro nível acima.|No charts at this mode and level. Choose another level above.|No hay charts para este modo y nivel. Elige otro nivel arriba.
Nenhuma dificuldade compatível com este modo.|No difficulty compatible with this mode.|No hay dificultad compatible con este modo.
Mostra somente os charts do modo e nível escolhidos.|Show only charts for the selected mode and level.|Muestra solo los charts del modo y nivel elegidos.
Escolher outra música|Choose another song|Elegir otra canción
Música anterior|Previous song|Canción anterior
Música anterior (←)|Previous song (←)|Canción anterior (←)
Próxima música|Next song|Siguiente canción
Próxima música (→)|Next song (→)|Siguiente canción (→)
Próximo canal|Next channel|Siguiente canal
Voltar aos níveis|Back to levels|Volver a los niveles
Voltar às músicas|Back to songs|Volver a las canciones
Voltar às séries|Back to series|Volver a las series
Voltar indisponível: selecione um canal|Back unavailable: select a channel|Volver no disponible: selecciona un canal
Selecionar canal|Select channel|Seleccionar canal
FAVORITOS INDISPONÍVEIS|FAVORITES UNAVAILABLE|FAVORITOS NO DISPONIBLES
As músicas salvas não estão nesta biblioteca. Seus favoritos foram preservados.|Saved songs are not in this library. Your favorites have been kept.|Las canciones guardadas no están en esta biblioteca. Se conservaron tus favoritos.
Pressione e segure uma música para adicioná-la aos favoritos.|Press and hold a song to add it to favorites.|Mantén pulsada una canción para añadirla a favoritos.
Música adicionada aos favoritos: {0}|Song added to favorites: {0}|Canción añadida a favoritos: {0}
Música removida dos favoritos: {0}|Song removed from favorites: {0}|Canción eliminada de favoritos: {0}
{0} música(s) favorita(s)|{0} favorite song(s)|{0} canción(es) favorita(s)
{0} músicas · S / ENTER PARA CONFIRMAR|{0} songs · S / ENTER TO CONFIRM|{0} canciones · S / ENTER PARA CONFIRMAR
{0} músicas|{0} songs|{0} canciones
{0} favorito(s) indisponível(is), preservado(s).|{0} unavailable favorite(s), kept.|{0} favorito(s) no disponible(s), conservado(s).
A música será revelada ao iniciar.|The song will be revealed at the start.|La canción se revelará al empezar.
Preparando a partida surpresa…|Preparing the surprise match…|Preparando la partida sorpresa…
JOGADOR PRONTO|PLAYER READY|JUGADOR LISTO
PRÓXIMA MÚSICA|NEXT SONG|SIGUIENTE CANCIÓN
MEU RECORDE|MY RECORD|MI RÉCORD
RECORDE PESSOAL|PERSONAL BEST|RÉCORD PERSONAL
NOVO RECORDE|NEW RECORD|NUEVO RÉCORD
RECORDE ANTERIOR|PREVIOUS RECORD|RÉCORD ANTERIOR
Recorde anterior|Previous record|Récord anterior
Recorde pessoal anterior|Previous personal best|Récord personal anterior
AINDA SEM RECORDE|NO RECORD YET|AÚN SIN RÉCORD
SEM PARTIDA ANTERIOR|NO PREVIOUS PLAY|SIN PARTIDA ANTERIOR
ÚLTIMA PARTIDA|LAST PLAY|ÚLTIMA PARTIDA
JOGADA ATUAL|CURRENT PLAY|PARTIDA ACTUAL
Sua jogada|Your play|Tu partida
Sua pontuação|Your score|Tu puntuación
Pontuação: {0}|Score: {0}|Puntuación: {0}
Julgamento|Judgment|Juicio
Julgamentos da jogada e do recorde pessoal anterior|Judgments for this play and the previous personal best|Juicios de la partida y del récord personal anterior
Diferença em relação ao recorde anterior|Difference from previous record|Diferencia respecto al récord anterior
Antes desta partida|Before this play|Antes de esta partida
Sem recorde anterior|No previous record|Sin récord anterior
Primeira partida neste step|First play on this chart|Primera partida en este chart
Configurações usadas|Settings used|Configuración utilizada
Noteskin usada|Noteskin used|Noteskin utilizada
MODO|MODE|MODO
PRECISÃO|ACCURACY|PRECISIÓN
MÉDIA|AVERAGE|PROMEDIO
NO TEMPO|ON TIME|A TIEMPO
COMPARTILHAR PONTUAÇÃO|SHARE SCORE|COMPARTIR PUNTUACIÓN
Compartilhar|Share|Compartir
Baixar imagem|Download image|Descargar imagen
Gerando imagem da pontuação|Generating score image|Generando imagen de puntuación
Pontuação PIUWEB|PIUWEB score|Puntuación PIUWEB
Compartilhamento indisponível neste navegador. Você pode baixar a imagem.|Sharing is unavailable in this browser. You can download the image.|No se puede compartir en este navegador. Puedes descargar la imagen.
Não foi possível compartilhar. Tente novamente ou baixe a imagem.|Unable to share. Try again or download the image.|No se pudo compartir. Inténtalo de nuevo o descarga la imagen.
Não foi possível gerar a imagem da pontuação. Tente novamente.|Unable to generate the score image. Try again.|No se pudo generar la imagen de puntuación. Inténtalo de nuevo.
JOGAR NOVAMENTE|PLAY AGAIN|VOLVER A JUGAR
PAUSAR|PAUSE|PAUSAR
PAUSA|PAUSE|PAUSA
Continuar a partida ou abandonar a música?|Resume the game or abandon the song?|¿Continuar la partida o abandonar la canción?
CONTINUAR|RESUME|CONTINUAR
ABANDONAR MÚSICA|ABANDON SONG|ABANDONAR CANCIÓN
Abandonar música?|Abandon song?|¿Abandonar la canción?
Esta partida não salvará pontuação, recorde ou histórico. Você voltará à seleção de músicas.|This play will not save score, records or history. You will return to song selection.|Esta partida no guardará puntuación, récords ni historial. Volverás a la selección de canciones.
Ao abandonar, esta partida não salva pontuação, recorde ou histórico.|Abandoning this play will not save score, records or history.|Al abandonar, esta partida no guardará puntuación, récords ni historial.
Sim, abandonar|Yes, abandon|Sí, abandonar
SAIR|EXIT|SALIR
AJUSTAR TOUCHPAD|ADJUST TOUCHPAD|AJUSTAR TOUCHPAD
Ajustar touchpad|Adjust touchpad|Ajustar touchpad
Partida pausada. Arraste o contorno do pad ou use os ajustes abaixo.|Game paused. Drag the pad outline or use the adjustments below.|Partida en pausa. Arrastra el contorno del pad o usa los ajustes de abajo.
Prévia antes de jogar. Arraste o contorno do pad ou use os ajustes abaixo.|Preview before playing. Drag the pad outline or use the adjustments below.|Vista previa antes de jugar. Arrastra el contorno del pad o usa los ajustes de abajo.
Prévia do touchpad antes de jogar|Touchpad preview before playing|Vista previa del touchpad antes de jugar
Carregando prévia do touchpad…|Loading touchpad preview…|Cargando vista previa del touchpad…
Os pads permanecem dentro da tela. Barra e sensores podem se mover por toda a altura da tela, inclusive atrás dos indicadores.|Pads stay inside the screen. The bar and sensors can move across the full screen height, including behind indicators.|Los pads permanecen dentro de la pantalla. La barra y los sensores pueden moverse por toda la altura, incluso detrás de los indicadores.
Esquerdo|Left|Izquierdo
Direito|Right|Derecho
Ver jogo|View game|Ver juego
Mostrar ajustes|Show adjustments|Mostrar ajustes
Restaurar esta orientação|Reset this orientation|Restaurar esta orientación
As mudanças aparecem na hora.|Changes appear immediately.|Los cambios aparecen al instante.
Salvar|Save|Guardar
Transparência|Opacity|Opacidad
Posição horizontal do pad|Horizontal pad position|Posición horizontal del pad
Posição vertical do pad|Vertical pad position|Posición vertical del pad
RETRATO|PORTRAIT|VERTICAL
PAISAGEM|LANDSCAPE|HORIZONTAL
Arraste para mover|Drag to move|Arrastra para mover
Ajustar touchpad · {0}|Adjust touchpad · {0}|Ajustar touchpad · {0}
Restaurar {0} nesta orientação|Reset {0} in this orientation|Restaurar {0} en esta orientación
Perfil {0}: ajustes exclusivos deste modo, separados em retrato e paisagem.|Profile {0}: settings specific to this mode, separate for portrait and landscape.|Perfil {0}: ajustes exclusivos de este modo, separados en vertical y horizontal.
Não foi possível salvar. Tente novamente ou cancele.|Unable to save. Try again or cancel.|No se pudo guardar. Inténtalo de nuevo o cancela.
Não foi possível abrir a prévia local.|Unable to open the local preview.|No se pudo abrir la vista previa local.
Pad a posicionar|Pad to position|Pad que se va a colocar
Comandos da partida|Game commands|Comandos de la partida
Ajustar velocidade|Adjust speed|Ajustar velocidad
Ajustar noteskin|Adjust noteskin|Ajustar noteskin
Ajustar fundo|Adjust background|Ajustar fondo
Ajustar rush|Adjust rush|Ajustar rush
Noteskin atual|Current noteskin|Noteskin actual
Voltar uma etapa|Go back one step|Retroceder un paso
Fechar Command Window|Close Command Window|Cerrar ventana de comandos
Selecionar comando|Select command|Seleccionar comando
Categorias|Categories|Categorías
Alterar o julgamento das notas|Change note judgment|Cambiar el juicio de las notas
A máquina joga com PERFECT. Pontuação não salva.|The machine plays with PERFECT. Scores are not saved.|La máquina juega con PERFECT. La puntuación no se guarda.
A máquina acerta todas as notas com PERFECT. Não salva recordes, histórico ou contagem de partidas.|The machine hits every note with PERFECT. Records, history and play counts are not saved.|La máquina acierta todas las notas con PERFECT. No se guardan récords, historial ni contador de partidas.
AUTOPLAY · PONTUAÇÃO NÃO SALVA|AUTOPLAY · SCORE NOT SAVED|AUTOPLAY · PUNTUACIÓN NO GUARDADA
· AUTOPLAY · Pontuação não salva.|· AUTOPLAY · Score not saved.|· AUTOPLAY · Puntuación no guardada.
Jogar manualmente e salvar resultados normalmente|Play manually and save results normally|Jugar manualmente y guardar los resultados normalmente
Ativar e ajustar touchpad com prévia|Enable and adjust touchpad with preview|Activar y ajustar touchpad con vista previa
Ativar ou desativar controles por toque|Enable or disable touch controls|Activar o desactivar controles táctiles
Editar tamanho, posição e transparência antes de jogar|Edit size, position and opacity before playing|Editar tamaño, posición y opacidad antes de jugar
Exibir o tempo dos acertos durante a partida|Show hit timing during gameplay|Mostrar el tiempo de los aciertos durante la partida
Ocultar o indicador e o resumo de timing.|Hide the timing indicator and summary.|Ocultar el indicador y el resumen de tiempos.
Mostrar FAST, NO TEMPO ou LATE a cada acerto.|Show FAST, ON TIME or LATE for each hit.|Mostrar FAST, A TIEMPO o LATE en cada acierto.
Mostrar em milissegundos quanto cada acerto adiantou ou atrasou.|Show how early or late each hit was in milliseconds.|Mostrar en milisegundos cuánto se adelantó o atrasó cada acierto.
Comandos restaurados|Commands reset|Comandos restaurados
DESATIVAR|DISABLE|DESACTIVAR
ATIVAR|ENABLE|ACTIVAR
AJUSTAR NA TELA|ADJUST ON SCREEN|AJUSTAR EN PANTALLA
ATIVAR AV|ENABLE AV|ACTIVAR AV
Usar o BPM configurado|Use the configured BPM|Usar el BPM configurado
Mude para um julgamento difícil|Switch to hard judgment|Cambiar a juicio difícil
Usar julgamento normal|Use normal judgment|Usar juicio normal
Escolhe um tema de nota aleatório|Choose a random note theme|Elegir un tema de notas aleatorio
Usar o tema de nota selecionado|Use the selected note theme|Usar el tema de notas seleccionado
Torna a zona de sensores invisível|Make the sensor area invisible|Hacer invisible la zona de sensores
Mostrar a zona de sensores|Show the sensor area|Mostrar la zona de sensores
As notas desaparecem do meio da tela|Notes disappear from the middle of the screen|Las notas desaparecen del centro de la pantalla
Mostrar as notas em toda a tela|Show notes across the entire screen|Mostrar las notas en toda la pantalla
Fazer as notas desaparecerem do meio da tela|Make notes disappear from the middle of the screen|Hacer desaparecer las notas del centro de la pantalla
RESTAURAR|RESET|RESTAURAR
Restaura os comandos padrão. Os recordes são preservados.|Restore default commands. Records are kept.|Restaurar los comandos predeterminados. Se conservan los récords.
Z e C ou setas esquerda e direita navegam. S ou Enter seleciona. Q, E ou Esc volta ou fecha. Z C Z C Z C abre a janela durante a seleção de música.|Navigate with Z and C or left and right arrows. S or Enter selects. Q, E or Esc goes back or closes. Z C Z C Z C opens the window during song selection.|Navega con Z y C o las flechas izquierda y derecha. S o Enter selecciona. Q, E o Esc vuelve o cierra. Z C Z C Z C abre la ventana durante la selección de canciones.
PARTIDA POR CONVITE|INVITE MATCH|PARTIDA POR INVITACIÓN
JOGAR POR CONVITE|PLAY BY INVITE|JUGAR POR INVITACIÓN
CRIAR CONVITE|CREATE INVITE|CREAR INVITACIÓN
ENTRAR COM CONVITE|JOIN WITH INVITE|ENTRAR CON INVITACIÓN
APLICAR CÓDIGO|APPLY CODE|APLICAR CÓDIGO
COPIAR CÓDIGO|COPY CODE|COPIAR CÓDIGO
BUSCAR JOGADOR|FIND PLAYER|BUSCAR JUGADOR
Buscar jogador|Find player|Buscar jugador
CONFIRMAR PARTIDA|CONFIRM MATCH|CONFIRMAR PARTIDA
CONFIRMAR|CONFIRM|CONFIRMAR
Código recebido|Received code|Código recibido
Seu código para enviar|Your code to send|Tu código para enviar
Seu avatar|Your avatar|Tu avatar
Avatar do oponente|Opponent avatar|Avatar del oponente
A música será sorteada entre os charts em comum nesta faixa.|The song will be drawn from the charts you share in this range.|La canción se sorteará entre los charts en común en este rango.
Confirme para buscar outro jogador nesta faixa.|Confirm to find another player in this range.|Confirma para buscar otro jugador en este rango.
Confirme para buscar outro jogador nesta faixa de nível.|Confirm to find another player in this level range.|Confirma para buscar otro jugador en este rango de nivel.
Crie um convite ou cole o convite recebido do seu amigo.|Create an invite or paste the invite from your friend.|Crea una invitación o pega la que recibiste de tu amigo.
Código copiado.|Code copied.|Código copiado.
Código selecionado. Copie e envie ao outro jogador.|Code selected. Copy it and send it to the other player.|Código seleccionado. Cópialo y envíalo al otro jugador.
Partida cancelada.|Match canceled.|Partida cancelada.
Oponente encontrado. Confirme para iniciar a partida. A música permanece surpresa.|Opponent found. Confirm to start. The song remains a surprise.|Oponente encontrado. Confirma para empezar. La canción sigue siendo una sorpresa.
Pronto! Aguardando a confirmação do outro jogador…|Ready! Waiting for the other player to confirm…|¡Listo! Esperando la confirmación del otro jugador…
Aguardando a conexão direta entre os dois navegadores...|Waiting for a direct connection between the two browsers...|Esperando la conexión directa entre los dos navegadores...
O criador envia um convite. O convidado devolve um código de resposta.|The host sends an invite. The guest returns a response code.|El anfitrión envía una invitación. El invitado devuelve un código de respuesta.
Cole o convite do seu amigo. Gere a resposta e envie o novo código de volta para ele.|Paste your friend's invite. Generate a response and send the new code back.|Pega la invitación de tu amigo. Genera la respuesta y envíale el nuevo código.
Envie seu código ao amigo. Depois cole aqui o código de resposta que ele devolver.|Send your code to your friend. Then paste their response code here.|Envía tu código a tu amigo. Luego pega aquí el código de respuesta que te devuelva.
Preparando o código de convite...|Preparing invite code...|Preparando el código de invitación...
Convite pronto. Copie o código inteiro e envie ao convidado.|Invite ready. Copy the entire code and send it to the guest.|Invitación lista. Copia el código completo y envíalo al invitado.
Envie este código de resposta para o criador. Mantenha esta página aberta.|Send this response code to the host. Keep this page open.|Envía este código de respuesta al anfitrión. Mantén abierta esta página.
A busca automática ainda não foi ativada nesta instalação. Use jogar por convite enquanto isso.|Automatic matchmaking is not enabled in this installation yet. Use invite matches for now.|La búsqueda automática aún no está activada en esta instalación. Usa las partidas por invitación por ahora.
A busca automática requer um serviço HTTPS.|Automatic matchmaking requires an HTTPS service.|La búsqueda automática requiere un servicio HTTPS.
Não foi possível acessar a busca automática. Tente novamente em instantes.|Unable to access automatic matchmaking. Try again shortly.|No se pudo acceder a la búsqueda automática. Inténtalo en unos instantes.
Nenhum chart disponível nesta faixa de nível.|No charts available in this level range.|No hay charts disponibles en este rango de nivel.
Vocês não têm um chart em comum nesta faixa e biblioteca.|You have no shared chart in this range and library.|No tenéis ningún chart en común en este rango y biblioteca.
Não foi possível verificar os charts. Confira a biblioteca e tente novamente.|Unable to check charts. Check the library and try again.|No se pudieron comprobar los charts. Comprueba la biblioteca e inténtalo de nuevo.
A conexão direta não foi concluída. Busque novamente ou tente outra rede.|The direct connection failed. Search again or try another network.|No se completó la conexión directa. Busca de nuevo o prueba otra red.
A conexão direta foi interrompida.|The direct connection was interrupted.|Se interrumpió la conexión directa.
A conexão com o outro jogador foi encerrada.|The connection to the other player was closed.|Se cerró la conexión con el otro jugador.
A conexão atrasou o início. Entre novamente na fila.|The connection delayed the start. Join the queue again.|La conexión retrasó el inicio. Vuelve a entrar en la cola.
A conexão da revanche foi encerrada. Busque novamente.|The rematch connection was closed. Search again.|Se cerró la conexión de la revancha. Busca de nuevo.
A conexão do convite foi perdida. Volte à seleção e gere um novo convite.|The invite connection was lost. Return to selection and generate a new invite.|Se perdió la conexión de la invitación. Vuelve a la selección y genera una nueva invitación.
A revanche estará disponível quando os dois terminarem.|A rematch will be available when both players finish.|La revancha estará disponible cuando ambos terminen.
A revanche não está disponível.|Rematch is unavailable.|La revancha no está disponible.
O rival perdeu a conexão.|The opponent lost connection.|El rival perdió la conexión.
O rival não está conectado.|The opponent is not connected.|El rival no está conectado.
Este navegador não oferece WebRTC.|This browser does not support WebRTC.|Este navegador no admite WebRTC.
Código inválido ou incompleto. Cole o código inteiro recebido do outro jogador.|Invalid or incomplete code. Paste the entire code from the other player.|Código no válido o incompleto. Pega el código completo del otro jugador.
O convite é de outra faixa. Selecione a mesma faixa que seu amigo.|The invite is for another range. Select the same range as your friend.|La invitación es para otro rango. Selecciona el mismo rango que tu amigo.
Não foi possível conectar. Confira a troca dos códigos e tente outra rede ou um novo convite.|Unable to connect. Check the exchanged codes and try another network or a new invite.|No se pudo conectar. Revisa el intercambio de códigos y prueba otra red o una nueva invitación.
Não foi possível conectar diretamente. Tente outra rede ou gere um novo convite.|Unable to connect directly. Try another network or generate a new invite.|No se pudo conectar directamente. Prueba otra red o genera una nueva invitación.
Não foi possível iniciar novamente. Tente outra vez.|Unable to start again. Please retry.|No se pudo volver a iniciar. Inténtalo de nuevo.
Não foi possível iniciar. Verifique a mensagem e tente novamente.|Unable to start. Check the message and try again.|No se pudo iniciar. Revisa el mensaje e inténtalo de nuevo.
Não foi possível iniciar a partida. Tente novamente.|Unable to start the match. Try again.|No se pudo iniciar la partida. Inténtalo de nuevo.
Não foi possível iniciar. Volte ao Online Matching para tentar novamente.|Unable to start. Return to Online Matching to try again.|No se pudo iniciar. Vuelve a Online Matching para intentarlo de nuevo.
SHIFT esquerdo indisponível nesta tela|Left SHIFT unavailable on this screen|SHIFT izquierdo no disponible en esta pantalla
SHIFT direito indisponível nesta tela|Right SHIFT unavailable on this screen|SHIFT derecho no disponible en esta pantalla
CO-OP INDISPONÍVEL|CO-OP UNAVAILABLE|CO-OP NO DISPONIBLE
CO-OP · PLATAFORMA E PONTUAÇÃO COMPARTILHADAS|CO-OP · SHARED PAD AND SCORE|CO-OP · PLATAFORMA Y PUNTUACIÓN COMPARTIDAS
CO-OP · PONTUAÇÃO DA EQUIPE|CO-OP · TEAM SCORE|CO-OP · PUNTUACIÓN DEL EQUIPO
PONTUAÇÃO DA EQUIPE|TEAM SCORE|PUNTUACIÓN DEL EQUIPO
{0} jogadores · nível {1}|{0} players · level {1}|{0} jugadores · nivel {1}
{0} jogadores · pontuação da equipe|{0} players · team score|{0} jugadores · puntuación del equipo
Plataforma de 10 sensores compartilhada, com vida e pontuação da equipe. No touch, todos usam os mesmos sensores. No teclado, cada participante pode usar os dois lados. Clique em uma tecla para alterar.|Shared 10-sensor pad with team life and score. On touch, everyone uses the same sensors. On keyboard, each player can use both sides. Click a key to change it.|Plataforma compartida de 10 sensores, con vida y puntuación de equipo. En táctil, todos usan los mismos sensores. En teclado, cada participante puede usar ambos lados. Haz clic en una tecla para cambiarla.
Use uma letra, número ou pontuação que ainda não esteja em uso.|Use a letter, number or punctuation mark that is not already in use.|Usa una letra, un número o un signo de puntuación que aún no esté en uso.
Novidades|What's new|Novedades
Não mostrar automaticamente|Do not show automatically|No mostrar automáticamente
Carregando novidades…|Loading updates…|Cargando novedades…
Não foi possível carregar as novidades. Tente novamente.|Unable to load updates. Try again.|No se pudieron cargar las novedades. Inténtalo de nuevo.
Tentar novamente|Try again|Intentar de nuevo
Informações|Information|Información
VERSÃO {0}|VERSION {0}|VERSIÓN {0}
Nova versão disponível|New version available|Nueva versión disponible
↑ Atualização disponível|↑ Update available|↑ Actualización disponible
Atualização do PIUWeb|PIUWeb update|Actualización de PIUWeb
Atualize o jogo para receber as últimas melhorias e correções.|Update the game to get the latest improvements and fixes.|Actualiza el juego para recibir las últimas mejoras y correcciones.
Agora não|Not now|Ahora no
Atualizar agora|Update now|Actualizar ahora
O jogo será reiniciado. Seus recordes e preferências serão mantidos.|The game will restart. Your records and preferences will be kept.|El juego se reiniciará. Se conservarán tus récords y preferencias.
Baixando os arquivos da nova versão…|Downloading the new version files…|Descargando los archivos de la nueva versión…
Não foi possível atualizar|Unable to update|No se pudo actualizar
Verifique a conexão e tente novamente. Seus dados foram mantidos.|Check your connection and try again. Your data has been kept.|Comprueba la conexión e inténtalo de nuevo. Se conservaron tus datos.
Fechar|Close|Cerrar
Seu nome|Your name|Tu nombre
Selecionar perfil|Select profile|Seleccionar perfil
Voltar à seleção de perfis|Back to profile selection|Volver a la selección de perfiles
Jogador original|Original player|Jugador original
PERFIL LOCAL|LOCAL PROFILE|PERFIL LOCAL
JOGADOR ORIGINAL|ORIGINAL PLAYER|JUGADOR ORIGINAL
SINGLE PLAYER · PERFIL LOCAL|SINGLE PLAYER · LOCAL PROFILE|UN JUGADOR · PERFIL LOCAL
SINGLE PLAYER · JOGADOR ORIGINAL|SINGLE PLAYER · ORIGINAL PLAYER|UN JUGADOR · JUGADOR ORIGINAL
Partidas jogadas|Plays|Partidas jugadas
Músicas com recorde|Songs with records|Canciones con récord
Stage Pass no histórico|Stage Pass in history|Stage Pass en el historial
Maior combo no histórico|Best combo in history|Mayor combo en el historial
Recordes por estilo|Records by style|Récords por estilo
Soma dos recordes salvos em cada estilo.|Sum of saved records for each style.|Suma de los récords guardados en cada estilo.
{0} música|{0} song|{0} canción
{0} pontos|{0} points|{0} puntos
Notas em Stage Pass|Stage Pass grades|Calificaciones en Stage Pass
Distribuição das partidas mantidas no histórico.|Distribution of plays kept in history.|Distribución de las partidas conservadas en el historial.
Plates conquistadas|Earned plates|Plates conseguidas
Somente partidas com Stage Pass no histórico.|Only Stage Pass plays in history.|Solo partidas con Stage Pass en el historial.
Nenhum resultado salvo|No saved results|No hay resultados guardados
Histórico indisponível|History unavailable|Historial no disponible
Pumbility indisponível|Pumbility unavailable|Pumbility no disponible
SUA META|YOUR GOAL|TU META
Remover meta|Remove goal|Eliminar meta
Definir meta|Set goal|Fijar meta
Meta selecionada|Selected goal|Meta seleccionada
{0} · Atual {1}|{0} · Current {1}|{0} · Actual {1}
{0} · Meta {1} · +{2} pts estimados|{0} · Target {1} · +{2} estimated pts|{0} · Meta {1} · +{2} pts estimados
Título inicial.|Starting title.|Título inicial.
{0} pontos no Top 50 {1}.|{0} points in the {1} Top 50.|{0} puntos en el Top 50 {1}.
{0} pontos no Top 50 geral.|{0} points in the overall Top 50.|{0} puntos en el Top 50 general.
{0} pontos no rating próprio de CO-OP.|{0} points in the CO-OP rating.|{0} puntos en el rating propio de CO-OP.
Stage Pass com SSS ou melhor em Scorpion King S15 (PRIME).|Stage Pass with SSS or better on Scorpion King S15 (PRIME).|Stage Pass con SSS o superior en Scorpion King S15 (PRIME).
Stage Pass com Rough Game ou melhor em Canon D S20.|Stage Pass with Rough Game or better on Canon D S20.|Stage Pass con Rough Game o superior en Canon D S20.
100 partidas no contador de partidas do jogador.|100 plays in the player's play counter.|100 partidas en el contador del jugador.
Conquista anterior importada e vinculada a este jogador.|Previous achievement imported and linked to this player.|Logro anterior importado y vinculado a este jugador.
Canon D S20 não consta da biblioteca local: o SSC disponível contém somente S3, S7 e S10.|Canon D S20 is not in the local library: the available SSC contains only S3, S7 and S10.|Canon D S20 no está en la biblioteca local: el SSC disponible solo contiene S3, S7 y S10.
O projeto ainda não calcula rating próprio de CO-OP.|The project does not yet calculate a separate CO-OP rating.|El proyecto aún no calcula un rating propio de CO-OP.
Não há importador de conquistas anteriores com vínculo de jogador.|There is no importer for previous achievements linked to a player.|No hay un importador de logros anteriores vinculados al jugador.
Títulos conquistados: {0}|Titles earned: {0}|Títulos conseguidos: {0}
Este título ainda está bloqueado.|This title is still locked.|Este título aún está bloqueado.
Moldura Neon|Neon frame|Marco de neón
Moldura Chama|Flame frame|Marco de llamas
Moldura Polar|Polar frame|Marco polar
Circuito Azul|Blue circuit|Circuito azul
Horizonte Violeta|Violet horizon|Horizonte violeta
Avatar clássico {0}|Classic avatar {0}|Avatar clásico {0}
{0} · retrato inspirado no personagem do banner.|{0} · portrait inspired by the banner character.|{0} · retrato inspirado en el personaje del banner.
Contorno verde luminoso para seu avatar.|Glowing green outline for your avatar.|Contorno verde luminoso para tu avatar.
Contorno laranja para seu avatar.|Orange outline for your avatar.|Contorno naranja para tu avatar.
Contorno azul para seu avatar.|Blue outline for your avatar.|Contorno azul para tu avatar.
Neon Pulsante|Pulsing neon|Neón pulsante
Eletricidade|Electricity|Electricidad
Chamas Vivas|Living flames|Llamas vivas
Descargas azuis ao redor do avatar.|Blue discharges around the avatar.|Descargas azules alrededor del avatar.
Brilho quente de chamas em movimento.|Warm glow of moving flames.|Brillo cálido de llamas en movimiento.
Confetes dourados para celebrar suas partidas.|Golden confetti to celebrate your plays.|Confeti dorado para celebrar tus partidas.
A Game Shop exige um perfil local.|The Game Shop requires a local profile.|La tienda requiere un perfil local.
Moedas insuficientes.|Not enough coins.|Monedas insuficientes.
Compre este item antes de equipar.|Buy this item before equipping it.|Compra este objeto antes de equiparlo.
Limite de moedas atingido.|Coin limit reached.|Límite de monedas alcanzado.
Medir novamente|Measure again|Medir de nuevo
Poucas batidas registradas. Repita e marque pelo menos 8 batidas.|Too few beats recorded. Repeat and tap at least 8 beats.|Se registraron pocos pulsos. Repite y marca al menos 8 pulsos.
As batidas variaram bastante. Tente novamente mantendo o ritmo.|The beats varied too much. Try again with a steady rhythm.|Los pulsos variaron demasiado. Inténtalo de nuevo manteniendo el ritmo.
Diferença no teste — atual {0} · com a sugestão {1}.|Test difference — current {0} · with suggestion {1}.|Diferencia en la prueba — actual {0} · con la sugerencia {1}.
TESTE DO OFFSET SUGERIDO|SUGGESTED OFFSET TEST|PRUEBA DEL OFFSET SUGERIDO
Teste em andamento. Marque cada batida.|Test in progress. Tap each beat.|Prueba en curso. Marca cada pulso.
Agora marque cada batida.|Now tap each beat.|Ahora marca cada pulso.
No tempo|On time|A tiempo
TESTE · {0}|TEST · {0}|PRUEBA · {0}
Offset salvo: {0}.|Offset saved: {0}.|Offset guardado: {0}.
PADRÕES|PATTERNS|PATRONES
Tamanho do pad|Pad size|Tamaño del pad
Altura dos sensores|Sensor height|Altura de los sensores
Posição da barra|Bar position|Posición de la barra
Altura da barra|Bar height|Altura de la barra
Aguarde um instante…|Please wait…|Espera un momento…
Carregando áudio…|Loading audio…|Cargando audio…
Áudio indisponível.|Audio unavailable.|Audio no disponible.
Não foi possível salvar a velocidade.|Unable to save speed.|No se pudo guardar la velocidad.
Não foi possível salvar os controles.|Unable to save controls.|No se pudieron guardar los controles.
Não foi possível verificar as músicas deste nível. Tente novamente.|Unable to check songs at this level. Try again.|No se pudieron comprobar las canciones de este nivel. Inténtalo de nuevo.
Não foi possível verificar os charts. Volte ao canal para tentar novamente.|Unable to check charts. Return to the channel to try again.|No se pudieron comprobar los charts. Vuelve al canal para intentarlo de nuevo.
Não foi possível carregar a biblioteca. Verifique a conexão e recarregue. Catálogo: {0}|Unable to load the library. Check your connection and reload. Catalog: {0}|No se pudo cargar la biblioteca. Comprueba la conexión y recarga. Catálogo: {0}
Não foi possível carregar a dificuldade (HTTP {0}).|Unable to load difficulty (HTTP {0}).|No se pudo cargar la dificultad (HTTP {0}).
Para carregar as músicas, execute iniciar-local.cmd e use o endereço HTTP aberto por ele. Não abra index.html por duplo clique.|To load songs, run iniciar-local.cmd and use the HTTP address it opens. Do not open index.html by double-clicking.|Para cargar las canciones, ejecuta iniciar-local.cmd y usa la dirección HTTP que abre. No abras index.html con doble clic.
Selecione uma música com áudio e uma dificuldade.|Select a song with audio and a difficulty.|Selecciona una canción con audio y una dificultad.
Esta música não possui arquivo SSC.|This song has no SSC file.|Esta canción no tiene archivo SSC.
Falha ao selecionar música: {0}|Failed to select song: {0}|Error al seleccionar canción: {0}
Falha ao verificar músicas|Failed to check songs|Error al comprobar canciones
Arquivo de recordes inválido.|Invalid records file.|Archivo de récords no válido.
Recordes locais inválidos.|Invalid local records.|Récords locales no válidos.
Histórico local inválido.|Invalid local history.|Historial local no válido.
Não foi possível ler os dados locais. Nenhum dado foi alterado.|Unable to read local data. No data was changed.|No se pudieron leer los datos locales. No se modificó ningún dato.
Não foi possível ler todos os dados locais. Nenhum dado foi alterado.|Unable to read all local data. No data was changed.|No se pudieron leer todos los datos locales. No se modificó ningún dato.
Não foi possível ler o recorde local.|Unable to read the local record.|No se pudo leer el récord local.
Não foi possível ler os recordes locais.|Unable to read local records.|No se pudieron leer los récords locales.
Não foi possível acessar o armazenamento local.|Unable to access local storage.|No se pudo acceder al almacenamiento local.
Não foi possível recuperar o resultado local.|Unable to recover the local result.|No se pudo recuperar el resultado local.
Não foi possível ler a última partida.|Unable to read the last play.|No se pudo leer la última partida.
Não foi possível salvar os dados locais: {0}|Unable to save local data: {0}|No se pudieron guardar los datos locales: {0}
Não foi possível ler os dados: {0}|Unable to read data: {0}|No se pudieron leer los datos: {0}
Não foi possível iniciar a partida: {0}|Unable to start the match: {0}|No se pudo iniciar la partida: {0}
Não foi possível continuar: {0}|Unable to continue: {0}|No se pudo continuar: {0}
Conexão interrompida.|Connection interrupted.|Conexión interrumpida.
Servidor indisponível.|Server unavailable.|Servidor no disponible.
Serviço de busca indisponível.|Matchmaking service unavailable.|Servicio de búsqueda no disponible.
Serviço de busca indisponível. Tente novamente.|Matchmaking service unavailable. Try again.|Servicio de búsqueda no disponible. Inténtalo de nuevo.
A conexão está congestionada.|The connection is congested.|La conexión está congestionada.
A partida ainda não começou.|The match has not started yet.|La partida aún no ha empezado.
A página do jogador foi fechada.|The player's page was closed.|Se cerró la página del jugador.
A rede não concluiu a conexão. Tente gerar um novo código.|The network could not complete the connection. Try generating a new code.|La red no completó la conexión. Prueba a generar un nuevo código.
As duas confirmações são necessárias.|Both confirmations are required.|Se necesitan ambas confirmaciones.
Convite incompatível.|Incompatible invite.|Invitación incompatible.
Chart incompatível com a faixa do convite.|Chart incompatible with the invite range.|Chart incompatible con el rango de la invitación.
Os arquivos SSC dos jogadores são diferentes.|The players' SSC files differ.|Los archivos SSC de los jugadores son diferentes.
O chart carregado não corresponde à partida.|The loaded chart does not match the game.|El chart cargado no corresponde a la partida.
O chart escolhido não está disponível nesta biblioteca.|The selected chart is not available in this library.|El chart elegido no está disponible en esta biblioteca.
Partida indisponível.|Match unavailable.|Partida no disponible.
Partida online já iniciada.|Online match already started.|La partida en línea ya ha empezado.
Informe um endereço HTTP ou HTTPS válido.|Enter a valid HTTP or HTTPS address.|Introduce una dirección HTTP o HTTPS válida.
O endereço informado não respondeu como servidor Online Matching.|The address did not respond as an Online Matching server.|La dirección no respondió como servidor de Online Matching.
Configuração da busca automática inválida.|Invalid automatic matchmaking configuration.|Configuración de búsqueda automática no válida.
Identificador da partida inválido.|Invalid match identifier.|Identificador de partida no válido.
Item equipado inválido.|Invalid equipped item.|Objeto equipado no válido.
Categoria inválida.|Invalid category.|Categoría no válida.
Chart carregado inválido.|Invalid loaded chart.|Chart cargado no válido.
Comando de partida inválido.|Invalid match command.|Comando de partida no válido.
Comando inválido.|Invalid command.|Comando no válido.
Combo atual inválido.|Invalid current combo.|Combo actual no válido.
Combo inválido.|Invalid combo.|Combo no válido.
Faixa ou lista de charts inválida.|Invalid range or chart list.|Rango o lista de charts no válidos.
Jogador inválido.|Invalid player.|Jugador no válido.
Julgamentos inválidos.|Invalid judgments.|Juicios no válidos.
Mensagem de conexão inválida.|Invalid connection message.|Mensaje de conexión no válido.
Mensagem inválida.|Invalid message.|Mensaje no válido.
Meta local inválida.|Invalid local goal.|Meta local no válida.
Muitas mensagens de conexão.|Too many connection messages.|Demasiados mensajes de conexión.
Perfil do convidado inválido.|Invalid guest profile.|Perfil de invitado no válido.
Sessão não corresponde à partida.|Session does not match the game.|La sesión no corresponde a la partida.
Routine suporta até quatro participantes nesta versão.|Routine supports up to four players in this version.|Routine admite hasta cuatro participantes en esta versión.
Resolução do chart Routine não suportada.|Unsupported Routine chart resolution.|Resolución de chart Routine no compatible.
Índice de dificuldade inválido|Invalid difficulty index|Índice de dificultad no válido
Desafio adicionado à lista: {0}|Challenge added to the list: {0}|Desafío añadido a la lista: {0}
Desafio já estava na lista|Challenge was already in the list|El desafío ya estaba en la lista
Máximo|Maximum|Máximo
(Máximo)|(Maximum)|(Máximo)
nível desconhecido|unknown level|nivel desconocido
RECORDES DESTE NAVEGADOR|RECORDS IN THIS BROWSER|RÉCORDS DE ESTE NAVEGADOR
SINGLE PLAYER [ {0} / {1} ] · ENTER CONFIRMAR|SINGLE PLAYER [ {0} / {1} ] · ENTER TO CONFIRM|UN JUGADOR [ {0} / {1} ] · ENTER PARA CONFIRMAR
SINGLE PLAYER [ {0} / {1} ] · RECORDES LOCAIS|SINGLE PLAYER [ {0} / {1} ] · LOCAL RECORDS|UN JUGADOR [ {0} / {1} ] · RÉCORDS LOCALES
Restaurar comandos|Reset all commands|Restablecer todos los comandos
Alterar velocidade das notas|Change the note speed|Cambiar la velocidad de las notas
Configurar velocidade automática|Set the speed of auto velocity|Configurar la velocidad automática
Alterar exibição do fundo|Change the background display|Cambiar la visualización del fondo
Alterar noteskin|Change the note skin|Cambiar la noteskin
Alterar velocidade de reprodução|Change the music playback speed|Cambiar la velocidad de reproducción
Ajustar sincronização da música|Adjust music synchronization|Ajustar la sincronización de la música
Velocidade das notas {0}X|Note speed {0}X|Velocidad de notas {0}X
Aumentar velocidade das notas em 0.5X|Increase note speed by 0.5X|Aumentar velocidad de notas en 0.5X
Velocidade mais {0}|Velocity plus {0}|Velocidad más {0}
Velocidade menos {0}|Velocity minus {0}|Velocidad menos {0}
Ativar fundo|Enable the background|Activar el fondo
Desativar fundo|Disable the background|Desactivar el fondo
Escurecer fundo|Darken the background|Oscurecer el fondo
Tema de notas {0}|Note skin {0}|Tema de notas {0}
Reprodução da música {0}%|Music playback {0}%|Reproducción de música {0}%
Restaurar offset da música|Reset music offset|Restablecer offset de música
Offset da música {0}s|Music offset {0}s|Offset de música {0}s
VELOCIDADE ATUAL|CURRENT SPEED|VELOCIDAD ACTUAL
BPM ATUAL|CURRENT BPM|BPM ACTUAL
VELOCIDADE AUTOMÁTICA|AUTO VELOCITY|VELOCIDAD AUTOMÁTICA
EXIBIÇÃO|DISPLAY|VISUALIZACIÓN
JULGAMENTO|JUDGE|JUICIO
TEMPO DOS ACERTOS|NOTE TIMING|TIEMPO DE ACIERTOS
VELOCIDADE DA MÚSICA|MUSIC RATE|VELOCIDAD DE MÚSICA
EFEITOS DA TELA|SCREEN EFFECTS|EFECTOS DE PANTALLA
MÚSICA|MUSIC|MÚSICA
DETALHES|DETAILS|DETALLES
NÍVEL ATUAL|CURRENT LEVEL|NIVEL ACTUAL
TOTAL DE MÚSICAS|SONG COUNT|TOTAL DE CANCIONES
EMPATE|DRAW|EMPATE
VITÓRIAS|WINS|VICTORIAS
DERROTAS|LOSSES|DERROTAS
PONTUAÇÃO TOTAL SINGLE|SCORE TOTAL SINGLE|PUNTUACIÓN TOTAL SINGLE
PONTUAÇÃO TOTAL DOUBLE|SCORE TOTAL DOUBLE|PUNTUACIÓN TOTAL DOUBLE
BUSCANDO|SEARCHING|BUSCANDO
CONCLUÍDO!|COMPLETE!|¡COMPLETADO!
JANELA DE COMANDOS|COMMAND WINDOW|VENTANA DE COMANDOS
COMANDOS|COMMAND|COMANDOS
JOGAR|CONTINUE TO LOBBY|JUGAR
SELECIONAR CANAL|SELECT CHANNEL|SELECCIONAR CANAL
SELECIONAR MÚSICA|SELECT MUSIC|SELECCIONAR CANCIÓN
JOGADOR|PLAYER|JUGADOR
ESPERANDO|WAITING|ESPERANDO
Você venceu|YOU WIN|GANASTE
Você perdeu|YOU LOSE|PERDISTE
Pontuações não serão salvas|Scores will not be recorded|Las puntuaciones no se guardarán
Partidas não salvas|Games not saved|Partidas no guardadas
Seu progresso não será salvo|Your progress will not be saved|Tu progreso no se guardará
Não aparecerá nos rankings|Will not appear in the leaderboards|No aparecerá en las clasificaciones
Dados e cache apagados!|CACHE AND DATA CLEARED!|¡DATOS Y CACHÉ BORRADOS!
ERRO!|ERROR!|¡ERROR!
Seu navegador não suporta vídeo HTML5.|Your browser does not support HTML5 video.|Tu navegador no admite vídeo HTML5.
Seu navegador não suporta áudio.|Your browser does not support the audio element.|Tu navegador no admite audio.
Erro: dados da música não carregados. Volte e tente novamente.|Error: Song data not loaded. Please go back and try again.|Error: datos de la canción no cargados. Vuelve e inténtalo de nuevo.
Créditos:|Credits:|Créditos:
Descrição:|Description:|Descripción:
Dificuldade:|Difficulty:|Dificultad:
Tipo do Step:|Step Type:|Tipo de Step:
Step Válido:|Valid Step:|Step válido:
Nível:|Level:|Nivel:
Modo de jogo:|Game Mode:|Modo de juego:
Nome ou artista|Name or artist|Nombre o artista
Largura dos sensores e notas|Sensor and note width|Ancho de sensores y notas
Largura da barra de vida|Life bar width|Ancho de la barra de vida
Espessura da barra de vida|Life bar thickness|Grosor de la barra de vida
Altura da barra e receptores|Bar and receptor height|Altura de barra y receptores
Idioma da interface|Interface language|Idioma de la interfaz
Abertura arcade|Arcade opening|Apertura arcade
Cancelar e voltar às músicas|Cancel and return to songs|Cancelar y volver a las canciones
Captura da tela de pontuação|Score screenshot|Captura de puntuación
Controle: teclado|Control: keyboard|Control: teclado
Controle: touchpad|Control: touchpad|Control: touchpad
Dados do jogador|Player data|Datos del jugador
Dados salvos neste navegador.|Data saved in this browser.|Datos guardados en este navegador.
Dificuldade anterior|Previous difficulty|Dificultad anterior
Próxima dificuldade|Next difficulty|Siguiente dificultad
Dificuldade e pontuações locais|Difficulty and local scores|Dificultad y puntuaciones locales
Dificuldades disponíveis|Available difficulties|Dificultades disponibles
Escolher dificuldade|Choose difficulty|Elegir dificultad
Estatísticas|Statistics|Estadísticas
Evolução em relação ao recorde anterior|Change from the previous record|Evolución respecto al récord anterior
Fechar histórico de partidas|Close play history|Cerrar historial de partidas
Fechar novidades|Close updates|Cerrar novedades
Fechar perfil do jogador|Close player profile|Cerrar perfil del jugador
Fechar prévia|Close preview|Cerrar vista previa
Habilidade local após a partida|Local ability after this play|Habilidad local tras la partida
Habilidade local, {0} pontos, sem faixa|Local ability, {0} points, unranked|Habilidad local, {0} puntos, sin rango
Habilidade local, {0} pontos, {1}|Local ability, {0} points, {1}|Habilidad local, {0} puntos, {1}
Imagem da música selecionada|Selected song image|Imagen de la canción seleccionada
Metas|Goals|Metas
Notas da versão|Release notes|Notas de la versión
Precisão dos julgamentos, sem bônus de combo: Perfect 100%, Great 60%, Good 20%, Bad 10% e Miss 0%.|Judgment accuracy without combo bonuses: Perfect 100%, Great 60%, Good 20%, Bad 10% and Miss 0%.|Precisión de juicios sin bonificación de combo: Perfect 100%, Great 60%, Good 20%, Bad 10% y Miss 0%.
Página anterior|Previous page|Página anterior
Próxima página|Next page|Siguiente página
Ranking local|Local ranking|Clasificación local
Recorde anterior e indicadores da partida|Previous record and game indicators|Récord anterior e indicadores de la partida
Resultado da música|Song result|Resultado de la canción
Resumo do tempo dos acertos da jogada atual|Hit timing summary for the current play|Resumen de tiempos de aciertos de la partida actual
Sequência do Full Mode|Full Mode sequence|Secuencia de Full Mode
Setas do código|Code arrows|Flechas del código
Voltar ao Command Window|Back to Command Window|Volver a la ventana de comandos
Canal anterior|Previous channel|Canal anterior
Centro, {0}|Center, {0}|Centro, {0}
Superior esquerda, {0}|Upper left, {0}|Superior izquierda, {0}
Superior direita, {0}|Upper right, {0}|Superior derecha, {0}
Inferior esquerda, {0}|Lower left, {0}|Inferior izquierda, {0}
Inferior direita, {0}|Lower right, {0}|Inferior derecha, {0}
Pausar música|Pause song|Pausar canción
AUTOPLAY: a máquina está jogando|AUTOPLAY: the machine is playing|AUTOPLAY: la máquina está jugando
Iniciar partida|Start game|Iniciar partida
Tudo pronto. Toque em Iniciar partida.|All ready. Tap Start game.|Todo listo. Toca Iniciar partida.
Editor visual do touchpad|Visual touchpad editor|Editor visual de touchpad
Resultado do rival|Opponent result|Resultado del rival
Avatar do rival|Opponent avatar|Avatar del rival
RESULTADO DO RIVAL|OPPONENT RESULT|RESULTADO DEL RIVAL
AGUARDANDO RESULTADO|WAITING FOR RESULT|ESPERANDO RESULTADO
Aguardando o rival terminar...|Waiting for the opponent to finish...|Esperando a que termine el rival...
Aguardando o outro jogador terminar...|Waiting for the other player to finish...|Esperando a que termine el otro jugador...
OPONENTE|OPPONENT|OPONENTE
RIVAL|OPPONENT|RIVAL
Rival|Opponent|Rival
Julgamentos da sua jogada e do rival|Judgments for your play and the opponent's|Juicios de tu partida y la del rival
CONFIRMAR · ONLINE MATCHING|CONFIRM · ONLINE MATCHING|CONFIRMAR · ONLINE MATCHING
REVANCHE|REMATCH|REVANCHA
VITÓRIA|WIN|VICTORIA
DERROTA|LOSS|DERROTA
EMPATE|DRAW|EMPATE
OPONENTE DESCONECTADO|OPPONENT DISCONNECTED|OPONENTE DESCONECTADO
ABANDONO|FORFEIT|ABANDONO
Revanche solicitada. Aguardando o rival…|Rematch requested. Waiting for the opponent…|Revancha solicitada. Esperando al rival…
O rival desconectou.|The opponent disconnected.|El rival se desconectó.
Atualize o jogo nos dois navegadores para usar a revanche.|Update the game in both browsers to use rematches.|Actualiza el juego en ambos navegadores para usar la revancha.
O rival saiu da revanche.|The opponent left the rematch.|El rival abandonó la revancha.
O rival quer revanche. Confirme para jogar novamente.|The opponent wants a rematch. Confirm to play again.|El rival quiere revancha. Confirma para volver a jugar.
Os dois precisam confirmar a revanche.|Both players must confirm the rematch.|Ambos jugadores deben confirmar la revancha.
Resultado online indisponível: {0}|Online result unavailable: {0}|Resultado en línea no disponible: {0}
Prazo da revanche encerrado. Volte ao Online Matching para buscar novamente.|The rematch window has expired. Return to Online Matching to search again.|Terminó el plazo de revancha. Vuelve a Online Matching para buscar de nuevo.
Aguardando os dois jogadores confirmarem…|Waiting for both players to confirm…|Esperando a que confirmen ambos jugadores…
Verificando charts: {0} de {1}…|Checking charts: {0} of {1}…|Comprobando charts: {0} de {1}…
Nenhum jogador encontrado em 60 segundos. Busca cancelada. Tente novamente.|No player found in 60 seconds. Search canceled. Try again.|No se encontró jugador en 60 segundos. Búsqueda cancelada. Inténtalo de nuevo.
Verificando os charts desta faixa…|Checking charts in this range…|Comprobando los charts de este rango…
Busca cancelada.|Search canceled.|Búsqueda cancelada.
Convite cancelado.|Invite canceled.|Invitación cancelada.
Esta mensagem pertence a outra rodada.|This message belongs to another round.|Este mensaje pertenece a otra ronda.
Termine a partida primeiro.|Finish the game first.|Termina la partida primero.
Crie um convite antes de aplicar a resposta.|Create an invite before applying the response.|Crea una invitación antes de aplicar la respuesta.
Essa resposta pertence a outro convite.|This response belongs to another invite.|Esta respuesta pertenece a otra invitación.
Mensagem incompleta.|Incomplete message.|Mensaje incompleto.
Mensagem de partida muito grande.|Game message too large.|Mensaje de partida demasiado grande.
Os jogadores selecionaram faixas diferentes.|Players selected different ranges.|Los jugadores seleccionaron rangos diferentes.
O convite foi desconectado.|The invite was disconnected.|La invitación se desconectó.
Aguarde o rival terminar a partida anterior para criar outro convite.|Wait for the opponent to finish the previous game before creating another invite.|Espera a que el rival termine la partida anterior para crear otra invitación.
FAVORITOS|FAVORITES|FAVORITOS
Favoritos|Favorites|Favoritos
Ativar touchpad|ACTIVATE TOUCHPAD|Activar touchpad
Confirmar step|CONFIRM STEP|Confirmar step
Salvar configuração|SAVE CONFIGURATION|Guardar configuración
Entendi ✓|GOT IT ✓|Entendido ✓
Entrar como convidado|ACCESS GUEST|Entrar como invitado
Criar batalha|CREATE BATTLE|Crear batalla
Avatar indisponível|Avatar unavailable|Avatar no disponible
Batalhas indisponíveis|Battles unavailable|Batallas no disponibles
Fechar cadastro|CLOSE REGISTER|Cerrar registro
Crie uma conta gratuita para aproveitar todos os recursos do jogo!|Create a free account to enjoy all the game features!|¡Crea una cuenta gratuita para disfrutar de todas las funciones del juego!
Digite o email|Enter email|Introduce el correo
Digite a senha|Enter password|Introduce la contraseña
Ainda não se cadastrou?|Isn't it yet registered?|¿Aún no te has registrado?
Cadastre-se agora!|Register now!|¡Regístrate ahora!
CADASTRAR|REGISTER|REGISTRARSE
⚠️ MODO CONVIDADO|⚠️ GUEST MODE|⚠️ MODO INVITADO
Jogando como|Playing as a|Jugando como
convidado|guest|invitado
, você|, you|, tú
NÃO terá acesso|WILL NOT have access|NO tendrás acceso
aos seguintes recursos:|to the following features:|a las siguientes funciones:
❌ Personalização|❌ Customization|❌ Personalización
❌ Ranking global|❌ Global Ranking|❌ Clasificación global
❌ Progressão de nível e XP|❌ Level and XP Progression|❌ Progresión de nivel y XP
❌ Histórico de partidas|❌ Match History|❌ Historial de partidas
❌ Modo multijogador|❌ Multiplayer Mode|❌ Modo multijugador
❌ Recordes pessoais|❌ Personal Records|❌ Récords personales
📋 NOVIDADES - ATUALIZAÇÕES|📋 CHANGELOG - UPDATES|📋 NOVEDADES - ACTUALIZACIONES
ATRASO DA MÚSICA:|DELAY OF MUSIC:|RETRASO DE MÚSICA:
ATRASOS:|DELAYS:|RETRASOS:
VELOCIDADES:|SPEEDS:|VELOCIDADES:
ROLAGENS:|SCROLLS:|DESPLAZAMIENTOS:
PARADAS:|STOPS:|PARADAS:
SALTOS:|WARPS:|SALTOS:
NOTAS ESPECIAIS:|TRICK NOTES:|NOTAS ESPECIALES:
Dica:|Tip:|Consejo:
NÍVEL|LEVEL|NIVEL
DIFICULDADE SELECIONADA|SELECTED DIFFICULTY|DIFICULTAD SELECCIONADA
ANTES DESTA PARTIDA|BEFORE THIS PLAY|ANTES DE ESTA PARTIDA
SUA JOGADA|YOUR PLAY|TU PARTIDA
PIUWEB PHOENIX 2 - Gameplay|PIUWEB PHOENIX 2 - Gameplay|PIUWEB PHOENIX 2 - Partida
Carregando…|Loading…|Cargando…
ESCOLHER CANAL|CHOOSE CHANNEL|ELEGIR CANAL
SIM|YES|SÍ
NÃO|NO|NO
{0} PARTIDAS|{0} PLAYS|{0} PARTIDAS
Imagem pronta para baixar ou compartilhar.|Image ready to download or share.|Imagen lista para descargar o compartir.
Imagem compartilhada.|Image shared.|Imagen compartida.
SEM RECORDE ANTERIOR|NO PREVIOUS RECORD|SIN RÉCORD ANTERIOR
Não foi possível pausar o áudio: {0}|Unable to pause audio: {0}|No se pudo pausar el audio: {0}
Não foi possível atualizar as moedas: {0}|Unable to update coins: {0}|No se pudieron actualizar las monedas: {0}
CO-OP · {0} jogadores|CO-OP · {0} players|CO-OP · {0} jugadores
CO-OP · {0} jogadores · ABRIR CANAL|CO-OP · {0} players · OPEN CHANNEL|CO-OP · {0} jugadores · ABRIR CANAL
Informe um nome de 1 a 24 caracteres.|Enter a name with 1 to 24 characters.|Introduce un nombre de 1 a 24 caracteres.
Escolha um avatar da lista.|Choose an avatar from the list.|Elige un avatar de la lista.
O servidor demorou para responder.|The server took too long to respond.|El servidor tardó demasiado en responder.
Sair da partida online|Leave online match|Salir de la partida en línea
PARTIDA ENCERRADA|MATCH ENDED|PARTIDA TERMINADA
Partida encerrada|Match ended|Partida terminada
{0} desistiu da partida.|{0} left the match.|{0} abandonó la partida.
O outro jogador|The other player|El otro jugador
A partida foi encerrada.|The match has ended.|La partida ha terminado.
VOLTAR AO ONLINE MATCHING|BACK TO ONLINE MATCHING|VOLVER A ONLINE MATCHING
Combo do oponente: {0}|Opponent combo: {0}|Combo del oponente: {0}
Aguardando os dois jogadores prontos…|Waiting for both players to be ready…|Esperando a que ambos jugadores estén listos…
Iniciando em {0}…|Starting in {0}…|Empezando en {0}…
Prepare-se para a partida!|Get ready for the match!|¡Prepárate para la partida!
Partida online encerrada.|Online match ended.|Partida en línea terminada.
superior esquerda|upper left|superior izquierda
superior direita|upper right|superior derecha
centro|center|centro
inferior esquerda|lower left|inferior izquierda
inferior direita|lower right|inferior derecha
O navegador não conseguiu decodificar o áudio. O arquivo pode estar corrompido ou usar um formato incompatível.|The browser could not decode the audio. The file may be corrupt or use an incompatible format.|El navegador no pudo decodificar el audio. El archivo puede estar dañado o usar un formato incompatible.
Arquivo de áudio não encontrado na biblioteca (HTTP 404).|Audio file not found in the library (HTTP 404).|Archivo de audio no encontrado en la biblioteca (HTTP 404).
O servidor da biblioteca recusou o áudio (HTTP {0}).|The library server rejected the audio (HTTP {0}).|El servidor de la biblioteca rechazó el audio (HTTP {0}).
Bloqueado: crie ou selecione um perfil|Locked: create or select a profile|Bloqueado: crea o selecciona un perfil
ONLINE MATCHING BLOQUEADO · CRIE OU SELECIONE UM PERFIL|ONLINE MATCHING LOCKED · CREATE OR SELECT A PROFILE|ONLINE MATCHING BLOQUEADO · CREA O SELECCIONA UN PERFIL
{0} · Bloqueado: sem músicas|{0} · Locked: no songs|{0} · Bloqueado: sin canciones
{0} · Bloqueado: crie ou selecione um perfil|{0} · Locked: create or select a profile|{0} · Bloqueado: crea o selecciona un perfil
{0} · Verificando músicas|{0} · Checking songs|{0} · Comprobando canciones
{0} · Falha ao verificar músicas|{0} · Failed to check songs|{0} · Error al comprobar canciones
FALHA NA CONSULTA · CONFIRME PARA TENTAR NOVAMENTE|CHECK FAILED · CONFIRM TO RETRY|ERROR DE CONSULTA · CONFIRMA PARA REINTENTAR
{0} · NÍVEL {1} · BLOQUEADO · SEM MÚSICAS|{0} · LEVEL {1} · LOCKED · NO SONGS|{0} · NIVEL {1} · BLOQUEADO · SIN CANCIONES
{0} · NÍVEL {1} · VERIFICANDO MÚSICAS…|{0} · LEVEL {1} · CHECKING SONGS…|{0} · NIVEL {1} · COMPROBANDO CANCIONES…
{0} · NÍVEL {1} · FALHA NA CONSULTA · CONFIRME PARA TENTAR NOVAMENTE|{0} · LEVEL {1} · CHECK FAILED · CONFIRM TO RETRY|{0} · NIVEL {1} · ERROR DE CONSULTA · CONFIRMA PARA REINTENTAR
{0} · NÍVEL {1} · {2} músicas · S / ENTER PARA CONFIRMAR|{0} · LEVEL {1} · {2} songs · S / ENTER TO CONFIRM|{0} · NIVEL {1} · {2} canciones · S / ENTER PARA CONFIRMAR
{0} · NÍVEL {1}|{0} · LEVEL {1}|{0} · NIVEL {1}
{0} nível desconhecido|{0} unknown level|{0} nivel desconocido
{0} · S / ENTER PARA CONFIRMAR|{0} · S / ENTER TO CONFIRM|{0} · S / ENTER PARA CONFIRMAR
S / ENTER PARA CONFIRMAR|S / ENTER TO CONFIRM|S / ENTER PARA CONFIRMAR
Gameplay da partida por convite|Invite match gameplay|Partida por invitación
RANDOM NOTE: tema sorteado ao iniciar a partida|RANDOM NOTE: theme drawn at the start of the game|RANDOM NOTE: tema sorteado al iniciar la partida
Resultado de {0}: {1}, {2} pontos, {3}|Result for {0}: {1}, {2} points, {3}|Resultado de {0}: {1}, {2} puntos, {3}
A biblioteca retornou uma página HTML no lugar do áudio. Verifique o endereço do arquivo.|The library returned an HTML page instead of audio. Check the file address.|La biblioteca devolvió una página HTML en lugar de audio. Comprueba la dirección del archivo.
O arquivo de áudio da biblioteca está vazio.|The library audio file is empty.|El archivo de audio de la biblioteca está vacío.
O download do áudio demorou demais. Verifique a conexão e tente novamente.|The audio download timed out. Check your connection and try again.|La descarga de audio tardó demasiado. Comprueba la conexión e inténtalo de nuevo.
Não foi possível baixar o áudio. Verifique a conexão e a permissão de acesso (CORS) da biblioteca.|Unable to download audio. Check your connection and the library's access permission (CORS).|No se pudo descargar el audio. Comprueba la conexión y el permiso de acceso (CORS) de la biblioteca.
Seleção de português do Brasil, inglês e espanhol nas configurações, com português como padrão.|Brazilian Portuguese, English and Spanish selection in settings, with Portuguese as the default.|Selección de portugués de Brasil, inglés y español en la configuración, con portugués como idioma predeterminado.
Dicionário central carregado uma vez, troca imediata dos textos e preferência salva neste navegador.|Central dictionary loaded once, immediate text switching and preference saved in this browser.|Diccionario central cargado una vez, cambio inmediato de textos y preferencia guardada en este navegador.
Traduções da interface, mensagens e controles acessíveis compartilhadas entre a seleção e a gameplay.|Interface, message and accessible control translations shared between selection and gameplay.|Traducciones de la interfaz, mensajes y controles accesibles compartidas entre la selección y la partida.
Recordes, histórico e preferências são armazenados neste navegador e dispositivo.|Records, history and preferences are stored in this browser and device.|Los récords, el historial y las preferencias se almacenan en este navegador y dispositivo.
O bloqueio de orientação depende do suporte do navegador e pode exigir tela cheia. Sensor respeita a rotação automática do aparelho.|Orientation locking depends on browser support and may require fullscreen. Sensor follows automatic device rotation.|El bloqueo de orientación depende del navegador y puede requerir pantalla completa. Sensor respeta la rotación automática del dispositivo.
`;
  const dictionary=Object.create(null);
  for(const row of rows.trim().split('\n')){
    const [pt,en,es]=row.split('|');
    if(!pt||en===undefined||es===undefined)throw new Error('Invalid translation: '+row);
    dictionary[pt]={'pt-BR':pt,en,es};
  }
  // Release notes are also part of the shared dictionary.
  Object.assign(dictionary,{
  "Contagem consistente dos julgamentos": {
    "pt-BR": "Contagem consistente dos julgamentos",
    "en": "Consistent judgment counts",
    "es": "Recuento coherente de juicios"
  },
  "Holds julgados em uma linha do tempo calculada pelos beats e TICKCOUNTS do chart, sem depender do FPS ou do tempo acumulado entre frames.": {
    "pt-BR": "Holds julgados em uma linha do tempo calculada pelos beats e TICKCOUNTS do chart, sem depender do FPS ou do tempo acumulado entre frames.",
    "en": "Holds are judged on a timeline calculated from the chart's beats and TICKCOUNTS, independently of FPS or accumulated frame time.",
    "es": "Los holds se juzgan según una línea temporal calculada con los beats y TICKCOUNTS del chart, independientemente de los FPS o del tiempo acumulado entre fotogramas."
  },
  "Removido o miss extra do início de holds não pressionados; frames lentos agora processam todas as linhas vencidas.": {
    "pt-BR": "Removido o miss extra do início de holds não pressionados; frames lentos agora processam todas as linhas vencidas.",
    "en": "Removed the extra miss at the beginning of unpressed holds; slow frames now process every elapsed row.",
    "es": "Se eliminó el miss adicional al inicio de los holds no pulsados; los fotogramas lentos procesan ahora todas las filas vencidas."
  },
  "Relógio de julgamentos acompanha o áudio e o fim natural da música conclui os julgamentos pendentes antes de enviar o resultado.": {
    "pt-BR": "Relógio de julgamentos acompanha o áudio e o fim natural da música conclui os julgamentos pendentes antes de enviar o resultado.",
    "en": "The judgment clock follows the audio, and the natural end of the song completes pending judgments before submitting results.",
    "es": "El reloj de juicios sigue al audio y el final natural de la canción completa los juicios pendientes antes de enviar el resultado."
  },
  "Lifestreaming S11 validada em nove taxas de quadros, com 443 julgamentos tanto errando tudo quanto no autoplay, usando o arquivo local analisado.": {
    "pt-BR": "Lifestreaming S11 validada em nove taxas de quadros, com 443 julgamentos tanto errando tudo quanto no autoplay, usando o arquivo local analisado.",
    "en": "Lifestreaming S11 was validated at nine frame rates, with 443 judgments both when missing everything and in autoplay, using the analyzed local file.",
    "es": "Lifestreaming S11 se validó en nueve tasas de fotogramas, con 443 juicios tanto fallando todo como en autoplay, usando el archivo local analizado."
  },
  "BACK e SHIFT da janela online": {
    "pt-BR": "BACK e SHIFT da janela online",
    "en": "BACK and SHIFT in the online window",
    "es": "BACK y SHIFT en la ventana en línea"
  },
  "BACK superiores mantidos ativos e na cor vermelha original em todas as etapas, permitindo voltar quando necessário.": {
    "pt-BR": "BACK superiores mantidos ativos e na cor vermelha original em todas as etapas, permitindo voltar quando necessário.",
    "en": "The upper BACK controls stay active and retain their original red color at every stage, allowing navigation back when needed.",
    "es": "Los BACK superiores permanecen activos y en su rojo original en todas las etapas, permitiendo volver cuando sea necesario."
  },
  "SHIFT inferiores permanecem cinza e desabilitados em toda a janela online, sem ação de voltar.": {
    "pt-BR": "SHIFT inferiores permanecem cinza e desabilitados em toda a janela online, sem ação de voltar.",
    "en": "The lower SHIFT controls remain gray and disabled throughout the online window, with no back action.",
    "es": "Los SHIFT inferiores permanecen grises y desactivados en toda la ventana en línea, sin acción de volver."
  },
  "Dimensões e posicionamento dos SHIFT no desktop alinhados às setas padrão da seleção; tamanhos mobile preservados.": {
    "pt-BR": "Dimensões e posicionamento dos SHIFT no desktop alinhados às setas padrão da seleção; tamanhos mobile preservados.",
    "en": "Desktop SHIFT dimensions and positioning match the standard selection arrows; mobile sizes are preserved.",
    "es": "Las dimensiones y la posición de SHIFT en escritorio coinciden con las flechas normales de selección; se conservan los tamaños móviles."
  },
  "Painel do Online Matching no desktop": {
    "pt-BR": "Painel do Online Matching no desktop",
    "en": "Online Matching panel on desktop",
    "es": "Panel de Online Matching en escritorio"
  },
  "Imagens, nomes, títulos e mensagens de busca ou confirmação mantidos dentro do painel vermelho, seguindo a organização do mobile.": {
    "pt-BR": "Imagens, nomes, títulos e mensagens de busca ou confirmação mantidos dentro do painel vermelho, seguindo a organização do mobile.",
    "en": "Images, names, titles and search or confirmation messages stay inside the red panel, following the mobile arrangement.",
    "es": "Las imágenes, nombres, títulos y mensajes de búsqueda o confirmación quedan dentro del panel rojo, siguiendo la organización móvil."
  },
  "Dois controles SHIFT simétricos dentro da janela online, com desabilitação real durante busca, confirmação e preparação.": {
    "pt-BR": "Dois controles SHIFT simétricos dentro da janela online, com desabilitação real durante busca, confirmação e preparação.",
    "en": "Two symmetrical SHIFT controls inside the online window are disabled during search, confirmation and preparation.",
    "es": "Dos controles SHIFT simétricos dentro de la ventana en línea se desactivan durante la búsqueda, confirmación y preparación."
  },
  "Setas do carrossel ocultadas enquanto a janela está aberta, eliminando controles duplicados no fundo.": {
    "pt-BR": "Setas do carrossel ocultadas enquanto a janela está aberta, eliminando controles duplicados no fundo.",
    "en": "Carousel arrows are hidden while the window is open, removing duplicate controls in the background.",
    "es": "Las flechas del carrusel se ocultan mientras la ventana está abierta, eliminando controles duplicados del fondo."
  },
  "Encaixe dos avatares pela altura": {
    "pt-BR": "Encaixe dos avatares pela altura",
    "en": "Avatar sizing by height",
    "es": "Ajuste de avatares por altura"
  },
  "Imagens dos jogadores dimensionadas pela altura no mobile, com largura proporcional à arte original.": {
    "pt-BR": "Imagens dos jogadores dimensionadas pela altura no mobile, com largura proporcional à arte original.",
    "en": "Player images on mobile are sized by height, with width proportional to the original artwork.",
    "es": "Las imágenes de los jugadores se dimensionan por altura en móvil, con ancho proporcional al arte original."
  },
  "Bloco de cada jogador acompanha a largura da imagem, mantendo o nome abaixo e respeitando o espaço disponível na tela.": {
    "pt-BR": "Bloco de cada jogador acompanha a largura da imagem, mantendo o nome abaixo e respeitando o espaço disponível na tela.",
    "en": "Each player block follows the image width, keeping the name below and respecting available screen space.",
    "es": "El bloque de cada jugador sigue el ancho de la imagen, manteniendo el nombre debajo y respetando el espacio disponible."
  },
  "Formato dos cartões de jogador": {
    "pt-BR": "Formato dos cartões de jogador",
    "en": "Player card format",
    "es": "Formato de las tarjetas de jugador"
  },
  "Cartões do Online Matching em formato retangular no celular horizontal, aproveitando as laterais do painel.": {
    "pt-BR": "Cartões do Online Matching em formato retangular no celular horizontal, aproveitando as laterais do painel.",
    "en": "Online Matching cards are rectangular on landscape phones, making use of the panel sides.",
    "es": "Las tarjetas de Online Matching son rectangulares en móviles horizontales, aprovechando los laterales del panel."
  },
  "Área da imagem ajustada sem proporção quadrada forçada, mantendo a arte inteira e os nomes abaixo.": {
    "pt-BR": "Área da imagem ajustada sem proporção quadrada forçada, mantendo a arte inteira e os nomes abaixo.",
    "en": "The image area no longer forces a square ratio, preserving the entire artwork with names below.",
    "es": "El área de imagen ya no fuerza una proporción cuadrada, conservando el arte completo y los nombres debajo."
  },
  "Imagens dos jogadores no mobile": {
    "pt-BR": "Imagens dos jogadores no mobile",
    "en": "Player images on mobile",
    "es": "Imágenes de jugadores en móvil"
  },
  "Avatares do Online Matching exibidos por inteiro, preservando a proporção original em vez de recortar a imagem.": {
    "pt-BR": "Avatares do Online Matching exibidos por inteiro, preservando a proporção original em vez de recortar a imagem.",
    "en": "Online Matching avatars are shown in full, preserving their original proportions instead of cropping.",
    "es": "Los avatares de Online Matching se muestran completos, conservando su proporción original en lugar de recortarlos."
  },
  "Cartões ampliados no celular horizontal e ajustados no vertical, mantendo nomes, confirmação, faixa de níveis e READY separados.": {
    "pt-BR": "Cartões ampliados no celular horizontal e ajustados no vertical, mantendo nomes, confirmação, faixa de níveis e READY separados.",
    "en": "Cards are enlarged on landscape phones and adjusted in portrait, keeping names, confirmation, level range and READY separate.",
    "es": "Las tarjetas se amplían en horizontal y se ajustan en vertical, manteniendo separados los nombres, la confirmación, el rango de niveles y READY."
  },
  "Controles e tempo limite da busca online": {
    "pt-BR": "Controles e tempo limite da busca online",
    "en": "Online search controls and timeout",
    "es": "Controles y tiempo límite de la búsqueda en línea"
  },
  "Os dois botões SHIFT ficam cinza e realmente desabilitados durante a busca, confirmação e preparação da partida.": {
    "pt-BR": "Os dois botões SHIFT ficam cinza e realmente desabilitados durante a busca, confirmação e preparação da partida.",
    "en": "Both SHIFT buttons become gray and disabled during search, confirmation and match preparation.",
    "es": "Ambos botones SHIFT quedan grises y desactivados durante la búsqueda, confirmación y preparación de la partida."
  },
  "Busca automática cancelada após 60 segundos sem conexão com um rival, com mensagem e liberação dos controles para tentar novamente.": {
    "pt-BR": "Busca automática cancelada após 60 segundos sem conexão com um rival, com mensagem e liberação dos controles para tentar novamente.",
    "en": "Automatic search is canceled after 60 seconds without an opponent connection, displaying a message and releasing controls to retry.",
    "es": "La búsqueda automática se cancela tras 60 segundos sin conexión con un rival, mostrando un mensaje y liberando los controles para reintentar."
  },
  "Temporizador removido ao encontrar o rival ou sair da busca; sessões recebidas após o cancelamento também são retiradas da fila.": {
    "pt-BR": "Temporizador removido ao encontrar o rival ou sair da busca; sessões recebidas após o cancelamento também são retiradas da fila.",
    "en": "The timer is cleared when an opponent is found or search is exited; sessions received after cancellation are also removed from the queue.",
    "es": "El temporizador se elimina al encontrar rival o salir de la búsqueda; las sesiones recibidas tras cancelar también se retiran de la cola."
  },
  "BACK direito no Online Matching": {
    "pt-BR": "BACK direito no Online Matching",
    "en": "Right BACK in Online Matching",
    "es": "BACK derecho en Online Matching"
  },
  "Botão BACK direito conectado ao fechamento da seleção online, preservando a faixa de nível escolhida.": {
    "pt-BR": "Botão BACK direito conectado ao fechamento da seleção online, preservando a faixa de nível escolhida.",
    "en": "The right BACK button closes online selection while preserving the selected level range.",
    "es": "El botón BACK derecho cierra la selección en línea y conserva el rango de nivel elegido."
  },
  "Seta de fundo ocultada durante a janela online para evitar um controle visível sem resposta ao clique.": {
    "pt-BR": "Seta de fundo ocultada durante a janela online para evitar um controle visível sem resposta ao clique.",
    "en": "The background arrow is hidden during the online window to avoid a visible unresponsive control.",
    "es": "La flecha del fondo se oculta durante la ventana en línea para evitar un control visible sin respuesta."
  },
  "Faixa de níveis do Online Matching": {
    "pt-BR": "Faixa de níveis do Online Matching",
    "en": "Online Matching level range",
    "es": "Rango de niveles de Online Matching"
  },
  "Faixa de níveis ampliada no celular horizontal, com círculos e indicador de nível mais legíveis.": {
    "pt-BR": "Faixa de níveis ampliada no celular horizontal, com círculos e indicador de nível mais legíveis.",
    "en": "The level range is larger on landscape phones, with clearer circles and level indicators.",
    "es": "El rango de niveles se amplía en móviles horizontales, con círculos e indicadores más legibles."
  },
  "Busca e confirmação reposicionadas para preservar o espaço da faixa de níveis e do READY.": {
    "pt-BR": "Busca e confirmação reposicionadas para preservar o espaço da faixa de níveis e do READY.",
    "en": "Search and confirmation are repositioned to preserve room for the level range and READY.",
    "es": "La búsqueda y la confirmación se recolocan para conservar el espacio del rango de niveles y READY."
  },
  "Pontuação no horizontal amplo": {
    "pt-BR": "Pontuação no horizontal amplo",
    "en": "Scores on wide landscape screens",
    "es": "Puntuación en horizontal amplio"
  },
  "Composições de vitória, derrota e resultado normal adaptadas à referência de 1054 × 450.": {
    "pt-BR": "Composições de vitória, derrota e resultado normal adaptadas à referência de 1054 × 450.",
    "en": "Win, loss and normal results are adapted to the 1054 × 450 reference.",
    "es": "Los resultados de victoria, derrota y normales se adaptan a la referencia de 1054 × 450."
  },
  "Cabeçalho em faixa única com música e nível, configurações na lateral esquerda e julgamentos centrais.": {
    "pt-BR": "Cabeçalho em faixa única com música e nível, configurações na lateral esquerda e julgamentos centrais.",
    "en": "A single-row header shows song and level, with settings on the left and judgments in the center.",
    "es": "Una cabecera de una sola fila muestra canción y nivel, con configuración a la izquierda y juicios centrales."
  },
  "Habilidade local abaixo do resultado do jogador no online; grades alinhados e botões em uma linha, mantendo os outros formatos de tela.": {
    "pt-BR": "Habilidade local abaixo do resultado do jogador no online; grades alinhados e botões em uma linha, mantendo os outros formatos de tela.",
    "en": "Local ability appears below the player's online result; grades align and buttons share one row, preserving other screen formats.",
    "es": "La habilidad local aparece debajo del resultado del jugador en línea; las calificaciones se alinean y los botones comparten una fila, conservando los demás formatos."
  },
  "Pontuação no celular vertical": {
    "pt-BR": "Pontuação no celular vertical",
    "en": "Scores on portrait phones",
    "es": "Puntuación en móviles verticales"
  },
  "Resultado normal reorganizado com grade ao lado do score, julgamentos abaixo e próxima música em destaque.": {
    "pt-BR": "Resultado normal reorganizado com grade ao lado do score, julgamentos abaixo e próxima música em destaque.",
    "en": "Normal results place the grade beside the score, judgments below and the next song prominently.",
    "es": "Los resultados normales sitúan la calificación junto a la puntuación, los juicios debajo y la siguiente canción destacada."
  },
  "Resultados online com perfis e scores lado a lado, grades alinhados, julgamentos comparativos e revanche em largura total.": {
    "pt-BR": "Resultados online com perfis e scores lado a lado, grades alinhados, julgamentos comparativos e revanche em largura total.",
    "en": "Online results show profiles and scores side by side, aligned grades, comparative judgments and a full-width rematch control.",
    "es": "Los resultados en línea muestran perfiles y puntuaciones lado a lado, calificaciones alineadas, juicios comparativos y revancha a todo lo ancho."
  },
  "Composições validadas em 390 × 844 e rolagem habilitada em telas menores, preservando desktop e celular horizontal.": {
    "pt-BR": "Composições validadas em 390 × 844 e rolagem habilitada em telas menores, preservando desktop e celular horizontal.",
    "en": "Layouts validated at 390 × 844, with scrolling on smaller screens, preserving desktop and landscape phones.",
    "es": "Diseños validados en 390 × 844, con desplazamiento en pantallas menores, conservando escritorio y móviles horizontales."
  },
  "Pontuação no celular horizontal": {
    "pt-BR": "Pontuação no celular horizontal",
    "en": "Scores on landscape phones",
    "es": "Puntuación en móviles horizontales"
  },
  "Layouts de vitória, derrota e resultado normal reorganizados com base em 844 × 390, com cabeçalho em três blocos e grades maiores.": {
    "pt-BR": "Layouts de vitória, derrota e resultado normal reorganizados com base em 844 × 390, com cabeçalho em três blocos e grades maiores.",
    "en": "Win, loss and normal layouts reorganized around 844 × 390, with a three-block header and larger grades.",
    "es": "Diseños de victoria, derrota y normales reorganizados para 844 × 390, con cabecera de tres bloques y calificaciones mayores."
  },
  "Precisão junto ao score, julgamentos centrais, habilidade local à direita e configurações acima dos botões.": {
    "pt-BR": "Precisão junto ao score, julgamentos centrais, habilidade local à direita e configurações acima dos botões.",
    "en": "Accuracy sits beside the score, judgments in the center, local ability on the right and settings above the buttons.",
    "es": "La precisión queda junto a la puntuación, los juicios en el centro, la habilidad local a la derecha y la configuración sobre los botones."
  },
  "Precisão do rival exibida no resultado online horizontal; ajustes para telas menores e dados extras sem cortar os controles.": {
    "pt-BR": "Precisão do rival exibida no resultado online horizontal; ajustes para telas menores e dados extras sem cortar os controles.",
    "en": "Opponent accuracy is shown in landscape online results; smaller screens and extra data are accommodated without clipping controls.",
    "es": "Se muestra la precisión del rival en resultados en línea horizontales; se ajustan pantallas menores y datos adicionales sin cortar controles."
  },
  "Novo layout desktop da pontuação": {
    "pt-BR": "Novo layout desktop da pontuação",
    "en": "New desktop score layout",
    "es": "Nuevo diseño de puntuación en escritorio"
  },
  "Cabeçalho em três cartões para jogador, música com nível e rival ou recorde pessoal.": {
    "pt-BR": "Cabeçalho em três cartões para jogador, música com nível e rival ou recorde pessoal.",
    "en": "A three-card header shows the player, song and level, and opponent or personal best.",
    "es": "Una cabecera de tres tarjetas muestra jugador, canción con nivel y rival o récord personal."
  },
  "Resultado normal com score, precisão e grade em destaque à esquerda e julgamentos e habilidade local à direita.": {
    "pt-BR": "Resultado normal com score, precisão e grade em destaque à esquerda e julgamentos e habilidade local à direita.",
    "en": "Normal results emphasize score, accuracy and grade on the left, with judgments and local ability on the right.",
    "es": "Los resultados normales destacan puntuación, precisión y calificación a la izquierda, con juicios y habilidad local a la derecha."
  },
  "Vitória e derrota com jogadores alinhados, julgamentos ao centro, aviso abaixo do grade e botão de revanche laranja entre confirmar e compartilhar.": {
    "pt-BR": "Vitória e derrota com jogadores alinhados, julgamentos ao centro, aviso abaixo do grade e botão de revanche laranja entre confirmar e compartilhar.",
    "en": "Wins and losses align players, center judgments, place notices below the grade and show an orange rematch button between confirm and share.",
    "es": "Las victorias y derrotas alinean jugadores, centran juicios, sitúan avisos bajo la calificación y muestran la revancha naranja entre confirmar y compartir."
  },
  "Composições mobile preservadas e prévia validada nos três cenários.": {
    "pt-BR": "Composições mobile preservadas e prévia validada nos três cenários.",
    "en": "Mobile layouts preserved; previews validated in all three scenarios.",
    "es": "Diseños móviles conservados; vista previa validada en los tres escenarios."
  },
  "Nível na tela de pontuação desktop": {
    "pt-BR": "Nível na tela de pontuação desktop",
    "en": "Level on the desktop score screen",
    "es": "Nivel en la pantalla de puntuación de escritorio"
  },
  "Indicador de nível centralizado acima da tabela de julgamentos no desktop, mantendo a tabela centralizada e preservando o layout mobile.": {
    "pt-BR": "Indicador de nível centralizado acima da tabela de julgamentos no desktop, mantendo a tabela centralizada e preservando o layout mobile.",
    "en": "The desktop level indicator is centered above the judgments table, keeping the table centered and preserving mobile layout.",
    "es": "El indicador de nivel de escritorio se centra sobre la tabla de juicios, manteniendo la tabla centrada y conservando el diseño móvil."
  },
  "Posicionamento do resultado online": {
    "pt-BR": "Posicionamento do resultado online",
    "en": "Online result positioning",
    "es": "Posición del resultado en línea"
  },
  "Bloco de julgamentos centralizado verticalmente no desktop.": {
    "pt-BR": "Bloco de julgamentos centralizado verticalmente no desktop.",
    "en": "The judgments block is vertically centered on desktop.",
    "es": "El bloque de juicios queda centrado verticalmente en escritorio."
  },
  "Vitória, derrota e demais avisos da batalha movidos para abaixo do grade do jogador, antes do plate.": {
    "pt-BR": "Vitória, derrota e demais avisos da batalha movidos para abaixo do grade do jogador, antes do plate.",
    "en": "Win, loss and other battle notices appear below the player's grade, before the plate.",
    "es": "Los avisos de victoria, derrota y otros de la batalla aparecen bajo la calificación del jugador, antes del plate."
  },
  "Tela de pontuação": {
    "pt-BR": "Tela de pontuação",
    "en": "Score screen",
    "es": "Pantalla de puntuación"
  },
  "Linha KCAL removida dos resultados normal e online, incluindo vitória, derrota e espera pelo rival.": {
    "pt-BR": "Linha KCAL removida dos resultados normal e online, incluindo vitória, derrota e espera pelo rival.",
    "en": "Removed the KCAL row from normal and online results, including wins, losses and waiting for the opponent.",
    "es": "Se eliminó la fila KCAL de los resultados normales y en línea, incluidas victorias, derrotas y espera del rival."
  },
  "Correção do seletor da prévia": {
    "pt-BR": "Correção do seletor da prévia",
    "en": "Preview selector fix",
    "es": "Corrección del selector de vista previa"
  },
  "Troca de tamanho da prévia corrigida para celular vertical, celular horizontal, desktop e horizontal amplo.": {
    "pt-BR": "Troca de tamanho da prévia corrigida para celular vertical, celular horizontal, desktop e horizontal amplo.",
    "en": "Fixed preview size switching for portrait phones, landscape phones, desktop and wide landscape.",
    "es": "Se corrigió el cambio de tamaño de vista previa para móvil vertical, móvil horizontal, escritorio y horizontal amplio."
  },
  "Prévia reproduzível com dimensões visíveis e teste automatizado das quatro opções.": {
    "pt-BR": "Prévia reproduzível com dimensões visíveis e teste automatizado das quatro opções.",
    "en": "Reproducible preview with visible dimensions and automated testing of all four options.",
    "es": "Vista previa reproducible con dimensiones visibles y prueba automatizada de las cuatro opciones."
  },
  "Grade em destaque no resultado normal": {
    "pt-BR": "Grade em destaque no resultado normal",
    "en": "Prominent grade in normal results",
    "es": "Calificación destacada en el resultado normal"
  },
  "Grade ampliado no resultado normal em celulares, nas orientações horizontal e vertical.": {
    "pt-BR": "Grade ampliado no resultado normal em celulares, nas orientações horizontal e vertical.",
    "en": "Larger grades in normal results on phones, in portrait and landscape.",
    "es": "Calificaciones mayores en resultados normales de móviles, en vertical y horizontal."
  },
  "Nível reposicionado junto ao título no mobile horizontal para liberar espaço para o grade, sem sobrepor score, plate ou recordes.": {
    "pt-BR": "Nível reposicionado junto ao título no mobile horizontal para liberar espaço para o grade, sem sobrepor score, plate ou recordes.",
    "en": "Level moved beside the title on landscape phones to make room for the grade without overlapping score, plate or records.",
    "es": "Nivel junto al título en móviles horizontales para dar espacio a la calificación sin superponer puntuación, plate ni récords."
  },
  "Grades em destaque no resultado online": {
    "pt-BR": "Grades em destaque no resultado online",
    "en": "Prominent grades in online results",
    "es": "Calificaciones destacadas en el resultado en línea"
  },
  "Grades ampliados nos dois lados, com score, grade e plate alinhados nas mesmas linhas.": {
    "pt-BR": "Grades ampliados nos dois lados, com score, grade e plate alinhados nas mesmas linhas.",
    "en": "Larger grades on both sides, with score, grade and plate aligned on the same rows.",
    "es": "Calificaciones mayores en ambos lados, con puntuación, calificación y plate alineados en las mismas filas."
  },
  "Nível junto ao título da música e indicadores pessoais no rodapé do mobile horizontal para preservar espaço para os grades.": {
    "pt-BR": "Nível junto ao título da música e indicadores pessoais no rodapé do mobile horizontal para preservar espaço para os grades.",
    "en": "Level beside the song title and personal indicators in the landscape phone footer preserve space for grades.",
    "es": "El nivel junto al título y los indicadores personales en el pie del móvil horizontal conservan espacio para las calificaciones."
  },
  "Ajustes na tela de pontuação": {
    "pt-BR": "Ajustes na tela de pontuação",
    "en": "Score screen adjustments",
    "es": "Ajustes en la pantalla de puntuación"
  },
  "Stage Pass e Novo recorde separados e remoção dos avisos de vida esgotada e suas explicações.": {
    "pt-BR": "Stage Pass e Novo recorde separados e remoção dos avisos de vida esgotada e suas explicações.",
    "en": "Separated Stage Pass and New Record, and removed life-depleted notices and explanations.",
    "es": "Se separaron Stage Pass y Nuevo récord y se eliminaron los avisos de vida agotada y sus explicaciones."
  },
  "Rótulos AV e Stage Break OFF sem bordas extras e com texto completo.": {
    "pt-BR": "Rótulos AV e Stage Break OFF sem bordas extras e com texto completo.",
    "en": "AV and Stage Break OFF labels have complete text without extra borders.",
    "es": "Los rótulos AV y Stage Break OFF muestran el texto completo sin bordes adicionales."
  },
  "Identificação do rival espelhada, com avatar, nome e título nas mesmas dimensões do jogador.": {
    "pt-BR": "Identificação do rival espelhada, com avatar, nome e título nas mesmas dimensões do jogador.",
    "en": "Mirrored opponent identification, with avatar, name and title matching the player's dimensions.",
    "es": "Identificación del rival reflejada, con avatar, nombre y título de las mismas dimensiones que los del jugador."
  },
  "Vitória e derrota no centro dos julgamentos, e botão de revanche laranja entre confirmar e compartilhar.": {
    "pt-BR": "Vitória e derrota no centro dos julgamentos, e botão de revanche laranja entre confirmar e compartilhar.",
    "en": "Win and loss notices in the center of the judgments, and an orange rematch button between confirm and share.",
    "es": "Avisos de victoria y derrota en el centro de los juicios y botón naranja de revancha entre confirmar y compartir."
  },
  "Online Matching no mobile": {
    "pt-BR": "Online Matching no mobile",
    "en": "Online Matching on mobile",
    "es": "Online Matching en móvil"
  },
  "Layout reorganizado nas orientações vertical e horizontal, com espaço separado para comandos, banner, carrossel e indicadores.": {
    "pt-BR": "Layout reorganizado nas orientações vertical e horizontal, com espaço separado para comandos, banner, carrossel e indicadores.",
    "en": "Portrait and landscape layouts reorganized with separate space for commands, banner, carousel and indicators.",
    "es": "Diseños vertical y horizontal reorganizados con espacio separado para comandos, banner, carrusel e indicadores."
  },
  "Cartões proporcionais ao banner, sem faixas vazias, e avatares quadrados na busca e confirmação.": {
    "pt-BR": "Cartões proporcionais ao banner, sem faixas vazias, e avatares quadrados na busca e confirmação.",
    "en": "Cards proportional to the banner without empty bands, and square avatars during search and confirmation.",
    "es": "Tarjetas proporcionales al banner sin franjas vacías y avatares cuadrados en búsqueda y confirmación."
  },
  "READY, convite, nomes dos jogadores e círculos reposicionados para evitar sobreposições em celulares e tablets.": {
    "pt-BR": "READY, convite, nomes dos jogadores e círculos reposicionados para evitar sobreposições em celulares e tablets.",
    "en": "READY, invites, player names and circles repositioned to avoid overlap on phones and tablets.",
    "es": "READY, invitaciones, nombres y círculos recolocados para evitar superposiciones en móviles y tabletas."
  },
  "Game Shop e personagens PHOENIX": {
    "pt-BR": "Game Shop e personagens PHOENIX",
    "en": "Game Shop and PHOENIX characters",
    "es": "Game Shop y personajes PHOENIX"
  },
  "Oito avatares exclusivos inspirados nos personagens dos banners de PHOENIX e PHOENIX 2.": {
    "pt-BR": "Oito avatares exclusivos inspirados nos personagens dos banners de PHOENIX e PHOENIX 2.",
    "en": "Eight exclusive avatars inspired by PHOENIX and PHOENIX 2 banner characters.",
    "es": "Ocho avatares exclusivos inspirados en los personajes de los banners de PHOENIX y PHOENIX 2."
  },
  "Nove avatares clássicos transferidos para a loja; perfis existentes mantêm acesso ao avatar original.": {
    "pt-BR": "Nove avatares clássicos transferidos para a loja; perfis existentes mantêm acesso ao avatar original.",
    "en": "Nine classic avatars moved to the shop; existing profiles retain their original avatar.",
    "es": "Nueve avatares clásicos trasladados a la tienda; los perfiles existentes conservan su avatar original."
  },
  "Molduras animadas, cartões de jogador no perfil e no online e acabamentos cosméticos Glacial e Solar para PHOENIX2.": {
    "pt-BR": "Molduras animadas, cartões de jogador no perfil e no online e acabamentos cosméticos Glacial e Solar para PHOENIX2.",
    "en": "Animated frames, player cards in profiles and online, and Glacial and Solar cosmetic finishes for PHOENIX2.",
    "es": "Marcos animados, tarjetas de jugador en perfiles y en línea y acabados cosméticos Glacial y Solar para PHOENIX2."
  },
  "Filtro por categoria, prévias dos itens e equipamento persistido por perfil.": {
    "pt-BR": "Filtro por categoria, prévias dos itens e equipamento persistido por perfil.",
    "en": "Category filter, item previews and equipment saved per profile.",
    "es": "Filtro por categoría, vista previa de objetos y equipamiento guardado por perfil."
  },
  "Revanche prioriza outra música quando houver alternativa em comum, mesmo com vários charts da música anterior.": {
    "pt-BR": "Revanche prioriza outra música quando houver alternativa em comum, mesmo com vários charts da música anterior.",
    "en": "Rematches prioritize a different song when a shared alternative exists, even with several charts of the previous song.",
    "es": "Las revanchas priorizan otra canción cuando existe una alternativa en común, incluso con varios charts de la anterior."
  },
  "Abas de metas e Game Shop": {
    "pt-BR": "Abas de metas e Game Shop",
    "en": "Goals and Game Shop tabs",
    "es": "Pestañas de metas y Game Shop"
  },
  "Metas de Pumbility e Game Shop agora possuem abas próprias, separadas dos dados gerais do Perfil.": {
    "pt-BR": "Metas de Pumbility e Game Shop agora possuem abas próprias, separadas dos dados gerais do Perfil.",
    "en": "Pumbility goals and Game Shop now have their own tabs, separate from general profile data.",
    "es": "Las metas de Pumbility y Game Shop tienen pestañas propias, separadas de los datos generales del perfil."
  },
  "Catálogo, saldo, compras e equipamento exibidos diretamente na aba Game Shop, sem janela adicional; navegação acessível pelo Perfil e pelo Histórico.": {
    "pt-BR": "Catálogo, saldo, compras e equipamento exibidos diretamente na aba Game Shop, sem janela adicional; navegação acessível pelo Perfil e pelo Histórico.",
    "en": "Catalog, balance, purchases and equipment appear directly in the Game Shop tab without an additional window; navigation is accessible from Profile and History.",
    "es": "Catálogo, saldo, compras y equipamiento aparecen en la pestaña Game Shop sin otra ventana; navegación accesible desde Perfil e Historial."
  },
  "Abas do perfil": {
    "pt-BR": "Abas do perfil",
    "en": "Profile tabs",
    "es": "Pestañas del perfil"
  },
  "Títulos e Ranking local agora possuem abas próprias, separadas do Perfil e acessíveis também pelo Histórico.": {
    "pt-BR": "Títulos e Ranking local agora possuem abas próprias, separadas do Perfil e acessíveis também pelo Histórico.",
    "en": "Titles and Local Ranking now have their own tabs, separate from Profile and also accessible from History.",
    "es": "Títulos y Clasificación local tienen pestañas propias, separadas de Perfil y accesibles también desde Historial."
  },
  "Navegação responsiva, aba ativa destacada e atualização dos dados ao trocar de perfil; abas de progressão permanecem bloqueadas para PIUWeb.": {
    "pt-BR": "Navegação responsiva, aba ativa destacada e atualização dos dados ao trocar de perfil; abas de progressão permanecem bloqueadas para PIUWeb.",
    "en": "Responsive navigation, highlighted active tab and data updates on profile changes; progression tabs remain locked for PIUWeb.",
    "es": "Navegación adaptable, pestaña activa destacada y actualización al cambiar de perfil; las pestañas de progresión siguen bloqueadas para PIUWeb."
  },
  "Revanche online, metas e Game Shop": {
    "pt-BR": "Revanche online, metas e Game Shop",
    "en": "Online rematches, goals and Game Shop",
    "es": "Revanchas en línea, metas y Game Shop"
  },
  "Revanche com confirmação dos dois jogadores, novo sorteio na mesma faixa e reutilização da conexão WebRTC, com isolamento das mensagens de cada rodada.": {
    "pt-BR": "Revanche com confirmação dos dois jogadores, novo sorteio na mesma faixa e reutilização da conexão WebRTC, com isolamento das mensagens de cada rodada.",
    "en": "Rematches require both players' confirmation, draw a new chart in the same range and reuse the WebRTC connection, isolating messages for each round.",
    "es": "Las revanchas requieren confirmación de ambos, sortean otro chart del mismo rango y reutilizan WebRTC, aislando los mensajes de cada ronda."
  },
  "Metas de Pumbility por perfil, com score-alvo, grade, ganho estimado no Top 50 e acompanhamento da conclusão.": {
    "pt-BR": "Metas de Pumbility por perfil, com score-alvo, grade, ganho estimado no Top 50 e acompanhamento da conclusão.",
    "en": "Per-profile Pumbility goals with target score, grade, estimated Top 50 gain and completion tracking.",
    "es": "Metas de Pumbility por perfil con puntuación objetivo, calificación, ganancia estimada en el Top 50 y seguimiento de cumplimiento."
  },
  "Game Shop com moedas por Stage Pass, compras de molduras e temas, equipamento persistido por perfil e proteção contra recompensa duplicada. Avatares e noteskins já disponíveis permanecem livres.": {
    "pt-BR": "Game Shop com moedas por Stage Pass, compras de molduras e temas, equipamento persistido por perfil e proteção contra recompensa duplicada. Avatares e noteskins já disponíveis permanecem livres.",
    "en": "Game Shop awards coins for Stage Pass, supports frame and theme purchases, saves equipment per profile and prevents duplicate rewards. Previously available avatars and noteskins remain free.",
    "es": "Game Shop da monedas por Stage Pass, permite comprar marcos y temas, guarda el equipamiento por perfil y evita recompensas duplicadas. Los avatares y noteskins anteriores siguen libres."
  },
  "Perfil obrigatório no Online Matching": {
    "pt-BR": "Perfil obrigatório no Online Matching",
    "en": "Required profile for Online Matching",
    "es": "Perfil obligatorio en Online Matching"
  },
  "Canal Online Matching permanece bloqueado para o perfil padrão PIUWeb, com cadeado e orientação para criar ou selecionar um perfil local.": {
    "pt-BR": "Canal Online Matching permanece bloqueado para o perfil padrão PIUWeb, com cadeado e orientação para criar ou selecionar um perfil local.",
    "en": "Online Matching stays locked for the default PIUWeb profile, with a padlock and instructions to create or select a local profile.",
    "es": "Online Matching permanece bloqueado para el perfil predeterminado PIUWeb, con candado e instrucciones para crear o seleccionar un perfil local."
  },
  "Proteção aplicada à seleção de faixas, busca automática, convites e confirmação; trocar para PIUWeb fecha a seleção e cancela a fila.": {
    "pt-BR": "Proteção aplicada à seleção de faixas, busca automática, convites e confirmação; trocar para PIUWeb fecha a seleção e cancela a fila.",
    "en": "Protection applies to range selection, automatic search, invites and confirmation; switching to PIUWeb closes selection and cancels the queue.",
    "es": "La protección se aplica a rangos, búsqueda automática, invitaciones y confirmación; cambiar a PIUWeb cierra la selección y cancela la cola."
  },
  "Animações do resultado online": {
    "pt-BR": "Animações do resultado online",
    "en": "Online result animations",
    "es": "Animaciones del resultado en línea"
  },
  "Online Matching preserva a contagem animada e os efeitos sonoros da tela de pontuação padrão, sem antecipar a exibição de grade e plate.": {
    "pt-BR": "Online Matching preserva a contagem animada e os efeitos sonoros da tela de pontuação padrão, sem antecipar a exibição de grade e plate.",
    "en": "Online Matching preserves standard score counting animations and sounds without showing the grade and plate early.",
    "es": "Online Matching conserva la cuenta animada y los sonidos normales sin anticipar la calificación y el plate."
  },
  "Score, julgamentos, max combo e kcal do rival usam a mesma animação; resultados recebidos depois animam sem reiniciar sua pontuação nem a música de fundo.": {
    "pt-BR": "Score, julgamentos, max combo e kcal do rival usam a mesma animação; resultados recebidos depois animam sem reiniciar sua pontuação nem a música de fundo.",
    "en": "Opponent score, judgments, max combo and kcal use the same animation; late results animate without restarting your score or background music.",
    "es": "La puntuación, juicios, combo máximo y kcal del rival usan la misma animación; los resultados tardíos se animan sin reiniciar tu puntuación ni la música."
  },
  "Comparação online deixa de usar os contadores do recorde pessoal, preservando o comportamento normal fora das partidas online.": {
    "pt-BR": "Comparação online deixa de usar os contadores do recorde pessoal, preservando o comportamento normal fora das partidas online.",
    "en": "Online comparison no longer uses personal-best counters, preserving normal behavior outside online matches.",
    "es": "La comparación en línea deja de usar contadores del récord personal, conservando el comportamiento normal fuera de las partidas en línea."
  },
  "Ativação da busca pública": {
    "pt-BR": "Ativação da busca pública",
    "en": "Public matchmaking activation",
    "es": "Activación de la búsqueda pública"
  },
  "Serviço de sinalização configurado em https://piu-phoenix2.onrender.com para conectar o GitHub Pages à busca automática.": {
    "pt-BR": "Serviço de sinalização configurado em https://piu-phoenix2.onrender.com para conectar o GitHub Pages à busca automática.",
    "en": "Signaling service configured at https://piu-phoenix2.onrender.com to connect GitHub Pages to automatic matchmaking.",
    "es": "Servicio de señalización configurado en https://piu-phoenix2.onrender.com para conectar GitHub Pages con la búsqueda automática."
  },
  "Teste local na porta 8766 continua usando a fila local, com configuração explícita preservada por instalação.": {
    "pt-BR": "Teste local na porta 8766 continua usando a fila local, com configuração explícita preservada por instalação.",
    "en": "Local testing on port 8766 still uses the local queue, preserving explicit per-installation configuration.",
    "es": "Las pruebas locales en el puerto 8766 siguen usando la cola local, conservando la configuración explícita de cada instalación."
  },
  "Busca automática com WebRTC": {
    "pt-BR": "Busca automática com WebRTC",
    "en": "Automatic matchmaking with WebRTC",
    "es": "Búsqueda automática con WebRTC"
  },
  "Fila pública por faixa e charts em comum, com troca automática da sinalização e gameplay preservada via WebRTC.": {
    "pt-BR": "Fila pública por faixa e charts em comum, com troca automática da sinalização e gameplay preservada via WebRTC.",
    "en": "Public queue by range and shared charts, with automatic signaling exchange and gameplay via WebRTC.",
    "es": "Cola pública por rango y charts comunes, con intercambio automático de señalización y partida por WebRTC."
  },
  "SEARCHING e COMPLETE sem copiar códigos, com configuração oculta do serviço e modo por convite mantido como alternativa.": {
    "pt-BR": "SEARCHING e COMPLETE sem copiar códigos, com configuração oculta do serviço e modo por convite mantido como alternativa.",
    "en": "SEARCHING and COMPLETE without copying codes, with hidden service configuration and invite mode retained as an alternative.",
    "es": "SEARCHING y COMPLETE sin copiar códigos, con configuración del servicio oculta e invitaciones como alternativa."
  },
  "Serviço Node.js configurável, cancelamento e expiração da fila, Docker e instruções de hospedagem; testes reais com dois navegadores em origens distintas.": {
    "pt-BR": "Serviço Node.js configurável, cancelamento e expiração da fila, Docker e instruções de hospedagem; testes reais com dois navegadores em origens distintas.",
    "en": "Configurable Node.js service, queue cancellation and expiration, Docker and hosting instructions; real tests with two browsers on different origins.",
    "es": "Servicio Node.js configurable, cancelación y caducidad de cola, Docker e instrucciones de alojamiento; pruebas reales con dos navegadores en orígenes distintos."
  },
  "Confirmação e gameplay online": {
    "pt-BR": "Confirmação e gameplay online",
    "en": "Online confirmation and gameplay",
    "es": "Confirmación y partida en línea"
  },
  "COMPLETE exibe instrução para confirmar em READY e aviso enquanto aguarda o outro jogador.": {
    "pt-BR": "COMPLETE exibe instrução para confirmar em READY e aviso enquanto aguarda o outro jogador.",
    "en": "COMPLETE displays instructions to confirm at READY and a notice while waiting for the other player.",
    "es": "COMPLETE muestra instrucciones para confirmar en READY y un aviso mientras se espera al otro jugador."
  },
  "Contagem de início usa o banner da música escolhida como plano de fundo.": {
    "pt-BR": "Contagem de início usa o banner da música escolhida como plano de fundo.",
    "en": "The start countdown uses the selected song banner as its background.",
    "es": "La cuenta atrás de inicio usa el banner de la canción elegida como fondo."
  },
  "Combo rival corrigido para permanecer visível sobre a gameplay nos dois jogadores.": {
    "pt-BR": "Combo rival corrigido para permanecer visível sobre a gameplay nos dois jogadores.",
    "en": "Fixed opponent combo visibility over gameplay for both players.",
    "es": "Se corrigió la visibilidad del combo rival sobre la partida de ambos jugadores."
  },
  "Setas da seleção READY": {
    "pt-BR": "Setas da seleção READY",
    "en": "READY selection arrows",
    "es": "Flechas de selección READY"
  },
  "Setas vermelha esquerda e azul direita do Online Matching com o mesmo tamanho e posicionamento das setas originais, no desktop e no celular.": {
    "pt-BR": "Setas vermelha esquerda e azul direita do Online Matching com o mesmo tamanho e posicionamento das setas originais, no desktop e no celular.",
    "en": "Online Matching's red left and blue right arrows match the size and positioning of the original arrows on desktop and mobile.",
    "es": "Las flechas roja izquierda y azul derecha de Online Matching coinciden en tamaño y posición con las originales en escritorio y móvil."
  },
  "Ajustes da batalha por convite": {
    "pt-BR": "Ajustes da batalha por convite",
    "en": "Invite battle adjustments",
    "es": "Ajustes de la batalla por invitación"
  },
  "Setas duplicadas e contorno amarelo do orb removidos; avatares redimensionados para evitar sobreposição com Single/Double ??.": {
    "pt-BR": "Setas duplicadas e contorno amarelo do orb removidos; avatares redimensionados para evitar sobreposição com Single/Double ??.",
    "en": "Removed duplicate arrows and the orb's yellow outline; resized avatars to avoid overlap with Single/Double ??.",
    "es": "Se eliminaron flechas duplicadas y el contorno amarillo del orb; se ajustaron avatares para evitar superposición con Single/Double ??."
  },
  "Desistência encerra a gameplay do rival, interrompe o áudio e informa o jogador que saiu, com retorno à faixa selecionada.": {
    "pt-BR": "Desistência encerra a gameplay do rival, interrompe o áudio e informa o jogador que saiu, com retorno à faixa selecionada.",
    "en": "Quitting ends the opponent's gameplay, stops audio and identifies who left, returning to the selected range.",
    "es": "Abandonar termina la partida rival, detiene el audio e indica quién salió, volviendo al rango seleccionado."
  },
  "Botões de saída online usam ícone com identificação acessível.": {
    "pt-BR": "Botões de saída online usam ícone com identificação acessível.",
    "en": "Online exit buttons use an icon with accessible identification.",
    "es": "Los botones de salida en línea usan un icono con identificación accesible."
  },
  "Partidas por convite no GitHub Pages": {
    "pt-BR": "Partidas por convite no GitHub Pages",
    "en": "Invite matches on GitHub Pages",
    "es": "Partidas por invitación en GitHub Pages"
  },
  "Online Matching adaptado para WebRTC com troca manual de convite e resposta, sem API de matchmaking ou servidor Node.js de partidas.": {
    "pt-BR": "Online Matching adaptado para WebRTC com troca manual de convite e resposta, sem API de matchmaking ou servidor Node.js de partidas.",
    "en": "Online Matching adapted to WebRTC with manual invite and response exchange, without a matchmaking API or Node.js game server.",
    "es": "Online Matching adaptado a WebRTC con intercambio manual de invitación y respuesta, sin API de búsqueda ni servidor de partidas Node.js."
  },
  "Conexão preservada na página principal durante a gameplay em tela cheia, com confirmação dos dois jogadores, música surpresa, combo rival e resultado comparativo.": {
    "pt-BR": "Conexão preservada na página principal durante a gameplay em tela cheia, com confirmação dos dois jogadores, música surpresa, combo rival e resultado comparativo.",
    "en": "Connection preserved on the main page during fullscreen gameplay, with both players confirming, surprise song, opponent combo and comparative result.",
    "es": "Conexión conservada en la página principal durante la partida en pantalla completa, con confirmación de ambos, canción sorpresa, combo rival y resultado comparativo."
  },
  "Códigos inválidos, faixas incompatíveis, ausência de charts em comum e cancelamentos são tratados; documentação atualizada com o uso no Pages e os limites de redes sem TURN.": {
    "pt-BR": "Códigos inválidos, faixas incompatíveis, ausência de charts em comum e cancelamentos são tratados; documentação atualizada com o uso no Pages e os limites de redes sem TURN.",
    "en": "Invalid codes, incompatible ranges, missing shared charts and cancellations are handled; documentation covers Pages usage and network limits without TURN.",
    "es": "Se gestionan códigos no válidos, rangos incompatibles, ausencia de charts comunes y cancelaciones; la documentación explica Pages y las limitaciones de red sin TURN."
  },
  "Apresentação do Online Matching": {
    "pt-BR": "Apresentação do Online Matching",
    "en": "Online Matching presentation",
    "es": "Presentación de Online Matching"
  },
  "A batalha reutiliza a tela de pontuação normal, preservando velocidade, BGA, noteskin, controles e modificadores utilizados, com os dados do rival no painel de comparação.": {
    "pt-BR": "A batalha reutiliza a tela de pontuação normal, preservando velocidade, BGA, noteskin, controles e modificadores utilizados, com os dados do rival no painel de comparação.",
    "en": "Battles reuse the normal score screen, preserving speed, BGA, noteskin, controls and modifiers, with opponent data in the comparison panel.",
    "es": "Las batallas reutilizan la pantalla de puntuación normal, conservando velocidad, BGA, noteskin, controles y modificadores, con los datos rivales en la comparación."
  },
  "Endereço do servidor oculto e resolvido automaticamente, preservando a configuração da instalação.": {
    "pt-BR": "Endereço do servidor oculto e resolvido automaticamente, preservando a configuração da instalação.",
    "en": "Server address is hidden and resolved automatically, preserving installation configuration.",
    "es": "La dirección del servidor está oculta y se resuelve automáticamente, conservando la configuración de la instalación."
  },
  "Seleção com orb ?? e READY, busca SEARCHING e confirmação COMPLETE em painéis sobre a seleção, seguindo as referências.": {
    "pt-BR": "Seleção com orb ?? e READY, busca SEARCHING e confirmação COMPLETE em painéis sobre a seleção, seguindo as referências.",
    "en": "Selection uses an ?? orb and READY, SEARCHING search and COMPLETE confirmation panels over selection, following the references.",
    "es": "La selección usa orb ?? y READY, búsqueda SEARCHING y confirmación COMPLETE en paneles sobre la selección, siguiendo las referencias."
  },
  "Fluxo e resultados da batalha online": {
    "pt-BR": "Fluxo e resultados da batalha online",
    "en": "Online battle flow and results",
    "es": "Flujo y resultados de la batalla en línea"
  },
  "Resultado dedicado com seu score, grade e plate à esquerda, rival à direita e comparação de PERFECT, GREAT, GOOD, BAD, MISS e MAX COMBO.": {
    "pt-BR": "Resultado dedicado com seu score, grade e plate à esquerda, rival à direita e comparação de PERFECT, GREAT, GOOD, BAD, MISS e MAX COMBO.",
    "en": "Dedicated result with your score, grade and plate on the left, opponent on the right and PERFECT, GREAT, GOOD, BAD, MISS and MAX COMBO comparison.",
    "es": "Resultado dedicado con tu puntuación, calificación y plate a la izquierda, rival a la derecha y comparación de PERFECT, GREAT, GOOD, BAD, MISS y MAX COMBO."
  },
  "Confirmar o resultado retorna à mesma faixa do Online Matching, sem selecionar nem reproduzir novamente a música jogada.": {
    "pt-BR": "Confirmar o resultado retorna à mesma faixa do Online Matching, sem selecionar nem reproduzir novamente a música jogada.",
    "en": "Confirming the result returns to the same Online Matching range without selecting or replaying the previous song.",
    "es": "Confirmar el resultado vuelve al mismo rango de Online Matching sin seleccionar ni reproducir la canción anterior."
  },
  "Command Window disponível antes da escolha da faixa, por ícones ou pela sequência Z C Z C Z C.": {
    "pt-BR": "Command Window disponível antes da escolha da faixa, por ícones ou pela sequência Z C Z C Z C.",
    "en": "Command Window available before range selection, via icons or the Z C Z C Z C sequence.",
    "es": "Command Window disponible antes de elegir rango, mediante iconos o la secuencia Z C Z C Z C."
  },
  "Busca com avatares, confirmação dos dois jogadores e música encoberta até o início da gameplay; durante a partida, aparece somente o combo atual do rival.": {
    "pt-BR": "Busca com avatares, confirmação dos dois jogadores e música encoberta até o início da gameplay; durante a partida, aparece somente o combo atual do rival.",
    "en": "Search shows avatars, requires both confirmations and conceals the song until gameplay; only the opponent's current combo appears during play.",
    "es": "La búsqueda muestra avatares, requiere ambas confirmaciones y oculta la canción hasta la partida; durante esta solo aparece el combo actual del rival."
  },
  "Visual do Online Matching": {
    "pt-BR": "Visual do Online Matching",
    "en": "Online Matching appearance",
    "es": "Aspecto de Online Matching"
  },
  "Removido o logo Phoenix 2 do canto superior direito da tela de Online Matching.": {
    "pt-BR": "Removido o logo Phoenix 2 do canto superior direito da tela de Online Matching.",
    "en": "Removed the Phoenix 2 logo from the top-right corner of Online Matching.",
    "es": "Se eliminó el logo Phoenix 2 de la esquina superior derecha de Online Matching."
  },
  "Online Matching": {
    "pt-BR": "Online Matching",
    "en": "Online Matching",
    "es": "Online Matching"
  },
  "Seleção de Single e Double com banner ampliado, carrossel inferior, contador 001/016 e orb ?? conforme a referência; a modal confirma a busca por oponente.": {
    "pt-BR": "Seleção de Single e Double com banner ampliado, carrossel inferior, contador 001/016 e orb ?? conforme a referência; a modal confirma a busca por oponente.",
    "en": "Single and Double selection with a larger banner, lower carousel, 001/016 counter and ?? orb following the reference; a modal confirms opponent search.",
    "es": "Selección de Single y Double con banner ampliado, carrusel inferior, contador 001/016 y orb ?? según la referencia; una ventana confirma la búsqueda de oponente."
  },
  "Servidor Node.js local e configurável para partidas reais entre dois jogadores, com fila, chart em comum, início coordenado, pontuação parcial e resultado do confronto.": {
    "pt-BR": "Servidor Node.js local e configurável para partidas reais entre dois jogadores, com fila, chart em comum, início coordenado, pontuação parcial e resultado do confronto.",
    "en": "Configurable local Node.js server for real two-player matches with queue, shared chart, coordinated start, partial scores and battle result.",
    "es": "Servidor Node.js local configurable para partidas reales entre dos jugadores con cola, chart común, inicio coordinado, puntuación parcial y resultado."
  },
  "Cancelamento, detecção de desconexão e verificação de compatibilidade dos charts, com instruções para testar e configurar a rede.": {
    "pt-BR": "Cancelamento, detecção de desconexão e verificação de compatibilidade dos charts, com instruções para testar e configurar a rede.",
    "en": "Cancellation, disconnection detection and chart compatibility checks, with network setup and testing instructions.",
    "es": "Cancelación, detección de desconexión y comprobación de charts, con instrucciones para configurar y probar la red."
  },
  "Ícones das noteskins": {
    "pt-BR": "Ícones das noteskins",
    "en": "Noteskin icons",
    "es": "Iconos de noteskins"
  },
  "Todas as noteskins sem arte dedicada usam seu ícone original dentro da moldura genérica, incluindo PRIME 2 ALT, HNS 1 e PSP 5.": {
    "pt-BR": "Todas as noteskins sem arte dedicada usam seu ícone original dentro da moldura genérica, incluindo PRIME 2 ALT, HNS 1 e PSP 5.",
    "en": "All noteskins without dedicated artwork use their original icon inside the generic frame, including PRIME 2 ALT, HNS 1 and PSP 5.",
    "es": "Todas las noteskins sin arte dedicado usan su icono original en el marco genérico, incluidas PRIME 2 ALT, HNS 1 y PSP 5."
  },
  "Ícone da noteskin Phoenix": {
    "pt-BR": "Ícone da noteskin Phoenix",
    "en": "Phoenix noteskin icon",
    "es": "Icono de noteskin Phoenix"
  },
  "A noteskin Phoenix 2 preserva seu ícone dentro da moldura genérica, em vez do nome em texto.": {
    "pt-BR": "A noteskin Phoenix 2 preserva seu ícone dentro da moldura genérica, em vez do nome em texto.",
    "en": "Phoenix 2 retains its icon inside the generic frame instead of a text name.",
    "es": "Phoenix 2 conserva su icono en el marco genérico en lugar del nombre en texto."
  },
  "Rótulo de velocidade": {
    "pt-BR": "Rótulo de velocidade",
    "en": "Speed label",
    "es": "Rótulo de velocidad"
  },
  "Removido SPEED dos ícones genéricos de velocidade, mantendo apenas o valor centralizado.": {
    "pt-BR": "Removido SPEED dos ícones genéricos de velocidade, mantendo apenas o valor centralizado.",
    "en": "Removed SPEED from generic speed icons, leaving only the centered value.",
    "es": "Se eliminó SPEED de los iconos genéricos de velocidad, dejando solo el valor centrado."
  },
  "Rótulos genéricos dos comandos": {
    "pt-BR": "Rótulos genéricos dos comandos",
    "en": "Generic command labels",
    "es": "Rótulos genéricos de comandos"
  },
  "Comandos sem arte própria usam Generic.png com texto branco em fonte pesada e inclinada, seguindo o visual Phoenix.": {
    "pt-BR": "Comandos sem arte própria usam Generic.png com texto branco em fonte pesada e inclinada, seguindo o visual Phoenix.",
    "en": "Commands without dedicated artwork use Generic.png with heavy italic white text, following the Phoenix style.",
    "es": "Los comandos sin arte propio usan Generic.png con texto blanco grueso e inclinado, siguiendo el estilo Phoenix."
  },
  "O mesmo acabamento aparece no Command Window, na seleção, na confirmação e nos resultados.": {
    "pt-BR": "O mesmo acabamento aparece no Command Window, na seleção, na confirmação e nos resultados.",
    "en": "The same finish appears in Command Window, selection, confirmation and results.",
    "es": "El mismo acabado aparece en Command Window, selección, confirmación y resultados."
  },
  "Canais do Full Mode": {
    "pt-BR": "Canais do Full Mode",
    "en": "Full Mode channels",
    "es": "Canales de Full Mode"
  },
  "O canal Basic Mode não aparece mais na lista de canais do Full Mode.": {
    "pt-BR": "O canal Basic Mode não aparece mais na lista de canais do Full Mode.",
    "en": "Basic Mode no longer appears in the Full Mode channel list.",
    "es": "Basic Mode deja de aparecer en la lista de canales de Full Mode."
  },
  "Ícones do Command Window": {
    "pt-BR": "Ícones do Command Window",
    "en": "Command Window icons",
    "es": "Iconos de Command Window"
  },
  "Aplicado o visual aprovado dos ícones Phoenix na seleção de músicas, confirmação, Command Window, configurações da partida e pontuação.": {
    "pt-BR": "Aplicado o visual aprovado dos ícones Phoenix na seleção de músicas, confirmação, Command Window, configurações da partida e pontuação.",
    "en": "Applied the approved Phoenix icon appearance to song selection, confirmation, Command Window, game settings and scores.",
    "es": "Se aplicó el aspecto aprobado de los iconos Phoenix en selección, confirmación, Command Window, configuración y puntuación."
  },
  "Velocidades, noteskins e modificadores com arte correspondente usam os mesmos ícones em todas as telas. Opções sem correspondência preservam sua identificação atual.": {
    "pt-BR": "Velocidades, noteskins e modificadores com arte correspondente usam os mesmos ícones em todas as telas. Opções sem correspondência preservam sua identificação atual.",
    "en": "Speeds, noteskins and modifiers with matching artwork use the same icons across screens. Unmatched options retain their identification.",
    "es": "Velocidades, noteskins y modificadores con arte correspondiente usan los mismos iconos en todas las pantallas. Las demás opciones conservan su identificación."
  },
  "O resultado também mostra os modificadores VANISH, FD, HJ e RANDOM NOTE usados na partida.": {
    "pt-BR": "O resultado também mostra os modificadores VANISH, FD, HJ e RANDOM NOTE usados na partida.",
    "en": "Results also display VANISH, FD, HJ and RANDOM NOTE modifiers used in the game.",
    "es": "El resultado también muestra los modificadores VANISH, FD, HJ y RANDOM NOTE usados en la partida."
  },
  "Emblemas no resultado e histórico": {
    "pt-BR": "Emblemas no resultado e histórico",
    "en": "Badges in results and history",
    "es": "Emblemas en resultados e historial"
  },
  "A tela de pontuação e o histórico usam as mesmas artes, proporções e alinhamento de SINGLE/DOUBLE e números do emblema selecionado.": {
    "pt-BR": "A tela de pontuação e o histórico usam as mesmas artes, proporções e alinhamento de SINGLE/DOUBLE e números do emblema selecionado.",
    "en": "Score screen and history share the same artwork, proportions and alignment for SINGLE/DOUBLE and selected level badge numbers.",
    "es": "La pantalla de puntuación y el historial comparten arte, proporciones y alineación de SINGLE/DOUBLE y números del emblema seleccionado."
  },
  "Os emblemas do histórico usam as molduras completas de Single e Double, mantendo a identificação de Half Double e CO-OP.": {
    "pt-BR": "Os emblemas do histórico usam as molduras completas de Single e Double, mantendo a identificação de Half Double e CO-OP.",
    "en": "History badges use complete Single and Double frames, retaining Half Double and CO-OP identification.",
    "es": "Los emblemas del historial usan los marcos completos de Single y Double, conservando la identificación de Half Double y CO-OP."
  },
  "Proporções do emblema de nível": {
    "pt-BR": "Proporções do emblema de nível",
    "en": "Level badge proportions",
    "es": "Proporciones del emblema de nivel"
  },
  "Ajustados a altura, o tamanho e o centro visual dos números e das inscrições do emblema selecionado conforme a referência.": {
    "pt-BR": "Ajustados a altura, o tamanho e o centro visual dos números e das inscrições do emblema selecionado conforme a referência.",
    "en": "Adjusted height, size and visual center of selected badge numbers and inscriptions to match the reference.",
    "es": "Se ajustaron altura, tamaño y centro visual de números e inscripciones del emblema seleccionado según la referencia."
  },
  "Alinhamento do nível selecionado": {
    "pt-BR": "Alinhamento do nível selecionado",
    "en": "Selected level alignment",
    "es": "Alineación del nivel seleccionado"
  },
  "Centralizados horizontalmente os números dentro do emblema de nível selecionado.": {
    "pt-BR": "Centralizados horizontalmente os números dentro do emblema de nível selecionado.",
    "en": "Horizontally centered the numbers inside the selected level badge.",
    "es": "Se centraron horizontalmente los números en el emblema de nivel seleccionado."
  },
  "Legibilidade do nível selecionado": {
    "pt-BR": "Legibilidade do nível selecionado",
    "en": "Selected level readability",
    "es": "Legibilidad del nivel seleccionado"
  },
  "O emblema destacado da confirmação usa números maiores e SINGLE/DOUBLE ampliados, com proporções ajustadas à referência e sem NEW ou setas laterais.": {
    "pt-BR": "O emblema destacado da confirmação usa números maiores e SINGLE/DOUBLE ampliados, com proporções ajustadas à referência e sem NEW ou setas laterais.",
    "en": "The highlighted confirmation badge uses larger numbers and SINGLE/DOUBLE text, with reference proportions and no NEW or side arrows.",
    "es": "El emblema destacado usa números y SINGLE/DOUBLE mayores, con proporciones de referencia y sin NEW ni flechas laterales."
  },
  "Arte dos níveis de música": {
    "pt-BR": "Arte dos níveis de música",
    "en": "Song level artwork",
    "es": "Arte de niveles de canción"
  },
  "Os números de nível usam as imagens dedicadas da pasta levels_numbers na seleção de músicas, confirmação e resultado.": {
    "pt-BR": "Os números de nível usam as imagens dedicadas da pasta levels_numbers na seleção de músicas, confirmação e resultado.",
    "en": "Level numbers use dedicated levels_numbers images in song selection, confirmation and results.",
    "es": "Los números de nivel usan imágenes de levels_numbers en selección de canciones, confirmación y resultado."
  },
  "As inscrições SINGLE e DOUBLE dos emblemas também usam suas artes próprias. Basic Mode mantém EASY, NORMAL e HARD; CO-OP mantém a identificação da equipe.": {
    "pt-BR": "As inscrições SINGLE e DOUBLE dos emblemas também usam suas artes próprias. Basic Mode mantém EASY, NORMAL e HARD; CO-OP mantém a identificação da equipe.",
    "en": "SINGLE and DOUBLE badge inscriptions also use their own artwork. Basic Mode retains EASY, NORMAL and HARD; CO-OP retains team identification.",
    "es": "Las inscripciones SINGLE y DOUBLE usan arte propio. Basic Mode mantiene EASY, NORMAL y HARD; CO-OP mantiene la identificación de equipo."
  },
  "Documentação e capturas": {
    "pt-BR": "Documentação e capturas",
    "en": "Documentation and screenshots",
    "es": "Documentación y capturas"
  },
  "README atualizado com Basic Mode, Full Mode, perfis locais, Pumbility, títulos e as melhorias da tela de resultados.": {
    "pt-BR": "README atualizado com Basic Mode, Full Mode, perfis locais, Pumbility, títulos e as melhorias da tela de resultados.",
    "en": "README updated with Basic Mode, Full Mode, local profiles, Pumbility, titles and result screen improvements.",
    "es": "README actualizado con Basic Mode, Full Mode, perfiles locales, Pumbility, títulos y mejoras de resultados."
  },
  "Capturas refeitas com a interface atual, incluindo Ready, seleção e criação de perfis, Basic Mode e perfil do jogador.": {
    "pt-BR": "Capturas refeitas com a interface atual, incluindo Ready, seleção e criação de perfis, Basic Mode e perfil do jogador.",
    "en": "Screenshots refreshed with the current interface, including Ready, profile selection and creation, Basic Mode and player profile.",
    "es": "Capturas actualizadas con la interfaz actual, incluidas Ready, selección y creación de perfiles, Basic Mode y perfil del jugador."
  },
  "Entrada imediata do grade e plate": {
    "pt-BR": "Entrada imediata do grade e plate",
    "en": "Immediate grade and plate entry",
    "es": "Entrada inmediata de calificación y plate"
  },
  "Grade e plate entram juntos assim que a contagem termina, sem pausa adicional ou espera pela decodificação das imagens.": {
    "pt-BR": "Grade e plate entram juntos assim que a contagem termina, sem pausa adicional ou espera pela decodificação das imagens.",
    "en": "Grade and plate appear together as soon as counting ends, without extra pause or image decoding delay.",
    "es": "Calificación y plate aparecen juntos al terminar la cuenta, sin pausa adicional ni espera de decodificación de imágenes."
  },
  "A animação de entrada foi reduzida de 0,9 para 0,45 segundo, mantendo o carregamento antecipado das imagens.": {
    "pt-BR": "A animação de entrada foi reduzida de 0,9 para 0,45 segundo, mantendo o carregamento antecipado das imagens.",
    "en": "Entry animation reduced from 0.9 to 0.45 seconds, retaining image preloading.",
    "es": "Animación de entrada reducida de 0,9 a 0,45 segundos, manteniendo la precarga de imágenes."
  },
  "Rótulos dos níveis do Basic Mode": {
    "pt-BR": "Rótulos dos níveis do Basic Mode",
    "en": "Basic Mode level labels",
    "es": "Rótulos de niveles de Basic Mode"
  },
  "EASY, NORMAL e HARD permanecem em uma linha nos orbs de nível, com tamanho de texto ajustado aos orbs compactos do celular.": {
    "pt-BR": "EASY, NORMAL e HARD permanecem em uma linha nos orbs de nível, com tamanho de texto ajustado aos orbs compactos do celular.",
    "en": "EASY, NORMAL and HARD remain on one line in level orbs, with text sized for compact mobile orbs.",
    "es": "EASY, NORMAL y HARD permanecen en una línea en los orbs, con texto ajustado a los orbs móviles compactos."
  },
  "Entrada dos perfis e efeitos sonoros": {
    "pt-BR": "Entrada dos perfis e efeitos sonoros",
    "en": "Profile entry and sound effects",
    "es": "Entrada de perfiles y efectos sonoros"
  },
  "Perfis criados entram diretamente no Full Mode; PIUWeb continua iniciando no Basic Mode.": {
    "pt-BR": "Perfis criados entram diretamente no Full Mode; PIUWeb continua iniciando no Basic Mode.",
    "en": "Created profiles enter Full Mode directly; PIUWeb continues to start in Basic Mode.",
    "es": "Los perfiles creados entran directamente en Full Mode; PIUWeb sigue empezando en Basic Mode."
  },
  "Adicionados efeitos sonoros ao abrir as modais de perfis, selecionar um jogador, criar um perfil e escolher um avatar.": {
    "pt-BR": "Adicionados efeitos sonoros ao abrir as modais de perfis, selecionar um jogador, criar um perfil e escolher um avatar.",
    "en": "Added sounds for opening profile dialogs, selecting a player, creating a profile and choosing an avatar.",
    "es": "Se añadieron sonidos al abrir perfiles, seleccionar jugador, crear perfil y elegir avatar."
  },
  "Progressão exclusiva dos perfis criados": {
    "pt-BR": "Progressão exclusiva dos perfis criados",
    "en": "Progression exclusive to created profiles",
    "es": "Progresión exclusiva de perfiles creados"
  },
  "O jogador original PIUWeb não exibe Pumbility, emblemas ou títulos na seleção, barra do jogador, perfil e resultados, nem participa do ranking de Pumbility.": {
    "pt-BR": "O jogador original PIUWeb não exibe Pumbility, emblemas ou títulos na seleção, barra do jogador, perfil e resultados, nem participa do ranking de Pumbility.",
    "en": "The original PIUWeb player does not show Pumbility, badges or titles in selection, player bar, profile or results, and does not join the Pumbility ranking.",
    "es": "El jugador original PIUWeb no muestra Pumbility, emblemas ni títulos en selección, barra, perfil o resultados y no participa en la clasificación."
  },
  "PIUWeb não recebe títulos nem promoção de Pumbility. Esses recursos ficam disponíveis somente para perfis locais criados.": {
    "pt-BR": "PIUWeb não recebe títulos nem promoção de Pumbility. Esses recursos ficam disponíveis somente para perfis locais criados.",
    "en": "PIUWeb does not receive titles or Pumbility promotions. These features are available only to created local profiles.",
    "es": "PIUWeb no recibe títulos ni promociones de Pumbility. Estas funciones solo están disponibles para perfiles locales creados."
  },
  "Basic Mode do jogador PIUWeb": {
    "pt-BR": "Basic Mode do jogador PIUWeb",
    "en": "Basic Mode for PIUWeb",
    "es": "Basic Mode del jugador PIUWeb"
  },
  "Selecionar o jogador original PIUWeb reinicia o modo em Basic, mesmo que o Full Mode já tenha sido desbloqueado na aba.": {
    "pt-BR": "Selecionar o jogador original PIUWeb reinicia o modo em Basic, mesmo que o Full Mode já tenha sido desbloqueado na aba.",
    "en": "Selecting the original PIUWeb player resets to Basic Mode even if Full Mode was already unlocked in the tab.",
    "es": "Seleccionar PIUWeb reinicia el modo en Basic aunque Full Mode ya estuviera desbloqueado en la pestaña."
  },
  "A entrada no jogo com PIUWeb também garante o Basic Mode e restaura seu catálogo inicial.": {
    "pt-BR": "A entrada no jogo com PIUWeb também garante o Basic Mode e restaura seu catálogo inicial.",
    "en": "Entering the game with PIUWeb also ensures Basic Mode and restores its initial catalog.",
    "es": "Entrar con PIUWeb también garantiza Basic Mode y restaura su catálogo inicial."
  },
  "Seleção de jogadores": {
    "pt-BR": "Seleção de jogadores",
    "en": "Player selection",
    "es": "Selección de jugadores"
  },
  "Cada perfil na seleção exibe avatar, nome, título equipado, pontos de Pumbility e emblema do próprio jogador.": {
    "pt-BR": "Cada perfil na seleção exibe avatar, nome, título equipado, pontos de Pumbility e emblema do próprio jogador.",
    "en": "Each profile displays its avatar, name, equipped title, Pumbility points and badge in player selection.",
    "es": "Cada perfil muestra avatar, nombre, título equipado, puntos de Pumbility y emblema en la selección."
  },
  "A criação de perfil foi movida para uma modal separada, acessível pelo botão Criar novo perfil, com retorno à seleção.": {
    "pt-BR": "A criação de perfil foi movida para uma modal separada, acessível pelo botão Criar novo perfil, com retorno à seleção.",
    "en": "Profile creation moved to a separate dialog, opened by Create New Profile, with a return to selection.",
    "es": "La creación de perfil pasa a una ventana separada, accesible con Crear nuevo perfil y con retorno a la selección."
  },
  "Histórico por perfil": {
    "pt-BR": "Histórico por perfil",
    "en": "Per-profile history",
    "es": "Historial por perfil"
  },
  "O histórico filtra as partidas pelo perfil selecionado e identifica o jogador no cabeçalho.": {
    "pt-BR": "O histórico filtra as partidas pelo perfil selecionado e identifica o jogador no cabeçalho.",
    "en": "History filters plays by the selected profile and identifies the player in its header.",
    "es": "El historial filtra partidas por el perfil seleccionado e identifica al jugador en la cabecera."
  },
  "Novas partidas guardam o ID do perfil da partida. Trocar de perfil atualiza o histórico aberto e reinicia filtros e paginação.": {
    "pt-BR": "Novas partidas guardam o ID do perfil da partida. Trocar de perfil atualiza o histórico aberto e reinicia filtros e paginação.",
    "en": "New plays store the game profile ID. Changing profiles updates open history and resets filters and pagination.",
    "es": "Las partidas nuevas guardan el ID del perfil. Cambiar de perfil actualiza el historial abierto y reinicia filtros y paginación."
  },
  "Perfis novos começam com histórico próprio; copiar dados do jogador original exige marcar a opção explicitamente.": {
    "pt-BR": "Perfis novos começam com histórico próprio; copiar dados do jogador original exige marcar a opção explicitamente.",
    "en": "New profiles start with their own history; copying original player data requires explicitly selecting the option.",
    "es": "Los perfiles nuevos empiezan con historial propio; copiar datos del jugador original requiere marcar la opción explícitamente."
  },
  "Contagem fluida dos resultados": {
    "pt-BR": "Contagem fluida dos resultados",
    "en": "Smooth result counting",
    "es": "Cuenta fluida de resultados"
  },
  "Score, Perfect, Great, Good, Bad, Miss e Max Combo são atualizados a cada quadro da tela, sem o limite anterior de 30 atualizações por segundo.": {
    "pt-BR": "Score, Perfect, Great, Good, Bad, Miss e Max Combo são atualizados a cada quadro da tela, sem o limite anterior de 30 atualizações por segundo.",
    "en": "Score, Perfect, Great, Good, Bad, Miss and Max Combo update every display frame, removing the previous 30-updates-per-second limit.",
    "es": "Puntuación, Perfect, Great, Good, Bad, Miss y Max Combo se actualizan en cada fotograma, sin el límite anterior de 30 veces por segundo."
  },
  "A contagem reutiliza os mesmos nós de texto e os valores finais formatados, reduzindo o trabalho por quadro.": {
    "pt-BR": "A contagem reutiliza os mesmos nós de texto e os valores finais formatados, reduzindo o trabalho por quadro.",
    "en": "Counting reuses the same text nodes and final formatted values, reducing work per frame.",
    "es": "La cuenta reutiliza los mismos nodos de texto y valores finales formateados, reduciendo el trabajo por fotograma."
  },
  "Ao retornar de uma partida, a biblioteca é baixada em paralelo e sua leitura e reconstrução aguardam o fim da contagem. Avançar para a próxima música libera essa espera imediatamente.": {
    "pt-BR": "Ao retornar de uma partida, a biblioteca é baixada em paralelo e sua leitura e reconstrução aguardam o fim da contagem. Avançar para a próxima música libera essa espera imediatamente.",
    "en": "After a game, the library downloads in parallel; parsing and rebuilding wait for counting to finish. Moving to the next song immediately releases the wait.",
    "es": "Tras una partida, la biblioteca se descarga en paralelo; su lectura y reconstrucción esperan al final de la cuenta. Avanzar a la siguiente canción libera la espera."
  },
  "Fluidez da tela de pontuação": {
    "pt-BR": "Fluidez da tela de pontuação",
    "en": "Score screen smoothness",
    "es": "Fluidez de la pantalla de puntuación"
  },
  "As imagens das notas, plates e promoção são preparadas durante a contagem, com limite de espera para evitar o bloqueio das animações.": {
    "pt-BR": "As imagens das notas, plates e promoção são preparadas durante a contagem, com limite de espera para evitar o bloqueio das animações.",
    "en": "Grade, plate and promotion images are prepared during counting, with a timeout to avoid blocking animations.",
    "es": "Las imágenes de calificaciones, plates y promoción se preparan durante la cuenta, con tiempo límite para evitar bloquear animaciones."
  },
  "A contagem tem uma finalização de segurança quando os quadros de animação são interrompidos pelo navegador.": {
    "pt-BR": "A contagem tem uma finalização de segurança quando os quadros de animação são interrompidos pelo navegador.",
    "en": "Counting has a safety completion when animation frames are interrupted by the browser.",
    "es": "La cuenta tiene una finalización de seguridad cuando el navegador interrumpe los fotogramas de animación."
  },
  "O perfil ativo é consultado diretamente, sem percorrer todo o armazenamento local a cada leitura.": {
    "pt-BR": "O perfil ativo é consultado diretamente, sem percorrer todo o armazenamento local a cada leitura.",
    "en": "The active profile is read directly without scanning all local storage each time.",
    "es": "El perfil activo se consulta directamente sin recorrer todo el almacenamiento local en cada lectura."
  },
  "Checkbox dos perfis locais": {
    "pt-BR": "Checkbox dos perfis locais",
    "en": "Local profile checkboxes",
    "es": "Casillas de perfiles locales"
  },
  "Corrigido o símbolo de marcação dos checkboxes e preservado o tamanho da caixa na opção de copiar dados do jogador original.": {
    "pt-BR": "Corrigido o símbolo de marcação dos checkboxes e preservado o tamanho da caixa na opção de copiar dados do jogador original.",
    "en": "Fixed checkbox tick symbols and preserved box size in the option to copy original player data.",
    "es": "Se corrigieron las marcas de las casillas y se conservó su tamaño en la opción de copiar datos del jugador original."
  },
  "Perfis locais, títulos e Pumbility": {
    "pt-BR": "Perfis locais, títulos e Pumbility",
    "en": "Local profiles, titles and Pumbility",
    "es": "Perfiles locales, títulos y Pumbility"
  },
  "A tela de Ready permite criar e selecionar perfis locais com nome e um dos 40 avatares, separando recordes, histórico, contador e conquistas por jogador.": {
    "pt-BR": "A tela de Ready permite criar e selecionar perfis locais com nome e um dos 40 avatares, separando recordes, histórico, contador e conquistas por jogador.",
    "en": "Ready allows creating and selecting local profiles with a name and one of 40 avatars, separating records, history, play counts and achievements by player.",
    "es": "Ready permite crear y seleccionar perfiles con nombre y uno de 40 avatares, separando récords, historial, contador y logros por jugador."
  },
  "O primeiro perfil pode copiar os dados do jogador original. Os dados originais continuam disponíveis.": {
    "pt-BR": "O primeiro perfil pode copiar os dados do jogador original. Os dados originais continuam disponíveis.",
    "en": "The first profile can copy original player data. Original data remains available.",
    "es": "El primer perfil puede copiar los datos del jugador original. Los datos originales siguen disponibles."
  },
  "O Pumbility usa o Top 50 geral e calcula também os Top 50 de Single e Double, com títulos por pontos e emblemas de Bronze a Abyss Absolute.": {
    "pt-BR": "O Pumbility usa o Top 50 geral e calcula também os Top 50 de Single e Double, com títulos por pontos e emblemas de Bronze a Abyss Absolute.",
    "en": "Pumbility uses the overall Top 50 and also calculates Single and Double Top 50 lists, with point-based titles and Bronze through Abyss Absolute badges.",
    "es": "Pumbility usa el Top 50 general y calcula los Top 50 de Single y Double, con títulos por puntos y emblemas de Bronze a Abyss Absolute."
  },
  "O perfil oferece títulos conquistados e bloqueados, requisitos, progresso, escolha de título, recálculo de conquistas e ranking dos perfis deste navegador.": {
    "pt-BR": "O perfil oferece títulos conquistados e bloqueados, requisitos, progresso, escolha de título, recálculo de conquistas e ranking dos perfis deste navegador.",
    "en": "The profile offers earned and locked titles, requirements, progress, title selection, achievement recalculation and rankings of this browser's profiles.",
    "es": "El perfil ofrece títulos conseguidos y bloqueados, requisitos, progreso, selección de título, recálculo de logros y clasificación de los perfiles del navegador."
  },
  "Títulos são avaliados após as partidas manuais. Scorpion King S15 pode conceder TWIST S LV.1; GOLD MEMBER usa o contador de partidas. Títulos que dependem de dados ausentes informam o motivo.": {
    "pt-BR": "Títulos são avaliados após as partidas manuais. Scorpion King S15 pode conceder TWIST S LV.1; GOLD MEMBER usa o contador de partidas. Títulos que dependem de dados ausentes informam o motivo.",
    "en": "Titles are evaluated after manual games. Scorpion King S15 can grant TWIST S LV.1; GOLD MEMBER uses play count. Titles requiring missing data explain why.",
    "es": "Los títulos se evalúan tras partidas manuales. Scorpion King S15 puede otorgar TWIST S LV.1; GOLD MEMBER usa el contador de partidas. Los títulos con datos ausentes explican el motivo."
  },
  "Som da promoção de Pumbility": {
    "pt-BR": "Som da promoção de Pumbility",
    "en": "Pumbility promotion sound",
    "es": "Sonido de promoción de Pumbility"
  },
  "Adicionado o efeito sonoro de subida de nível ao início da animação de promoção de Pumbility.": {
    "pt-BR": "Adicionado o efeito sonoro de subida de nível ao início da animação de promoção de Pumbility.",
    "en": "Added a level-up sound at the beginning of the Pumbility promotion animation.",
    "es": "Se añadió el sonido de subida de nivel al inicio de la animación de promoción de Pumbility."
  },
  "Texto de promoção": {
    "pt-BR": "Texto de promoção",
    "en": "Promotion text",
    "es": "Texto de promoción"
  },
  "Corrigida a mensagem de promoção de Pumbility para SUBIU DE NÍVEL!.": {
    "pt-BR": "Corrigida a mensagem de promoção de Pumbility para SUBIU DE NÍVEL!.",
    "en": "Fixed the Pumbility promotion message to LEVEL UP!.",
    "es": "Se corrigió el mensaje de promoción de Pumbility a ¡SUBISTE DE NIVEL!."
  },
  "Animação de promoção no Full Mode": {
    "pt-BR": "Animação de promoção no Full Mode",
    "en": "Full Mode promotion animation",
    "es": "Animación de promoción en Full Mode"
  },
  "Ao conquistar uma faixa de Pumbility, o resultado exibe o novo emblema e o ganho de pontos depois da contagem da pontuação.": {
    "pt-BR": "Ao conquistar uma faixa de Pumbility, o resultado exibe o novo emblema e o ganho de pontos depois da contagem da pontuação.",
    "en": "On reaching a Pumbility tier, results display the new badge and points gained after score counting.",
    "es": "Al alcanzar un rango de Pumbility, el resultado muestra el nuevo emblema y los puntos ganados después de la cuenta."
  },
  "Habilidade na barra do jogador": {
    "pt-BR": "Habilidade na barra do jogador",
    "en": "Ability in the player bar",
    "es": "Habilidad en la barra del jugador"
  },
  "O indicador de habilidade ao lado do avatar aparece apenas no Full Mode.": {
    "pt-BR": "O indicador de habilidade ao lado do avatar aparece apenas no Full Mode.",
    "en": "The ability indicator beside the avatar appears only in Full Mode.",
    "es": "El indicador de habilidad junto al avatar aparece solo en Full Mode."
  },
  "A barra do jogador mostra os pontos de Habilidade local acima do emblema da faixa, à esquerda do avatar.": {
    "pt-BR": "A barra do jogador mostra os pontos de Habilidade local acima do emblema da faixa, à esquerda do avatar.",
    "en": "The player bar shows Local Ability points above the tier badge, to the left of the avatar.",
    "es": "La barra muestra los puntos de habilidad local sobre el emblema del rango, a la izquierda del avatar."
  },
  "Velocidade no Basic Mode": {
    "pt-BR": "Velocidade no Basic Mode",
    "en": "Speed in Basic Mode",
    "es": "Velocidad en Basic Mode"
  },
  "Uma sessão nova começa em X2. A Command Window do Basic Mode oferece somente a velocidade das notas.": {
    "pt-BR": "Uma sessão nova começa em X2. A Command Window do Basic Mode oferece somente a velocidade das notas.",
    "en": "A new session starts at X2. Basic Mode's Command Window offers only note speed.",
    "es": "Una sesión nueva empieza en X2. Command Window de Basic Mode solo ofrece velocidad de las notas."
  },
  "A velocidade ajustada no Basic Mode é salva na aba, separada das preferências do Full Mode.": {
    "pt-BR": "A velocidade ajustada no Basic Mode é salva na aba, separada das preferências do Full Mode.",
    "en": "Basic Mode speed is saved in the tab, separately from Full Mode preferences.",
    "es": "La velocidad de Basic Mode se guarda en la pestaña, separada de las preferencias de Full Mode."
  },
  "Catálogo do Basic Mode": {
    "pt-BR": "Catálogo do Basic Mode",
    "en": "Basic Mode catalog",
    "es": "Catálogo de Basic Mode"
  },
  "As músicas da pasta 22-PHOENIX 2 formam o catálogo inicial do Basic Mode.": {
    "pt-BR": "As músicas da pasta 22-PHOENIX 2 formam o catálogo inicial do Basic Mode.",
    "en": "Songs from the 22-PHOENIX 2 folder form the initial Basic Mode catalog.",
    "es": "Las canciones de la carpeta 22-PHOENIX 2 forman el catálogo inicial de Basic Mode."
  },
  "Seleção de níveis no Basic Mode": {
    "pt-BR": "Seleção de níveis no Basic Mode",
    "en": "Basic Mode level selection",
    "es": "Selección de niveles en Basic Mode"
  },
  "Easy, Normal e Hard aparecem em uma fileira maior, com destaque dourado no nível selecionado.": {
    "pt-BR": "Easy, Normal e Hard aparecem em uma fileira maior, com destaque dourado no nível selecionado.",
    "en": "Easy, Normal and Hard appear in a larger row, with gold highlighting on the selected level.",
    "es": "Easy, Normal y Hard aparecen en una fila mayor, con el nivel seleccionado destacado en dorado."
  },
  "A tela dá espaço à arte da música e mantém os controles de voltar, trocar de nível e confirmar visíveis.": {
    "pt-BR": "A tela dá espaço à arte da música e mantém os controles de voltar, trocar de nível e confirmar visíveis.",
    "en": "The screen leaves room for song artwork and keeps back, level-change and confirmation controls visible.",
    "es": "La pantalla deja espacio al arte de la canción y mantiene visibles los controles de volver, cambiar nivel y confirmar."
  },
  "Paleta do Basic Mode": {
    "pt-BR": "Paleta do Basic Mode",
    "en": "Basic Mode palette",
    "es": "Paleta de Basic Mode"
  },
  "O Basic Mode tem contornos dourados e identifica as três dificuldades por cor: Easy azul, Normal amarela e Hard vermelha.": {
    "pt-BR": "O Basic Mode tem contornos dourados e identifica as três dificuldades por cor: Easy azul, Normal amarela e Hard vermelha.",
    "en": "Basic Mode has gold outlines and color-coded difficulties: blue Easy, yellow Normal and red Hard.",
    "es": "Basic Mode tiene contornos dorados y dificultades por color: Easy azul, Normal amarilla y Hard roja."
  },
  "A tela de confirmação e o resultado preservam a identificação do nível escolhido.": {
    "pt-BR": "A tela de confirmação e o resultado preservam a identificação do nível escolhido.",
    "en": "Confirmation and results preserve the selected level's identification.",
    "es": "Confirmación y resultado conservan la identificación del nivel elegido."
  },
  "Basic Mode e Full Mode": {
    "pt-BR": "Basic Mode e Full Mode",
    "en": "Basic Mode and Full Mode",
    "es": "Basic Mode y Full Mode"
  },
  "O jogo começa em Basic Mode, com até três dificuldades Single por música no canal inicial.": {
    "pt-BR": "O jogo começa em Basic Mode, com até três dificuldades Single por música no canal inicial.",
    "en": "The game starts in Basic Mode with up to three Single difficulties per song in the initial channel.",
    "es": "El juego empieza en Basic Mode con hasta tres dificultades Single por canción en el canal inicial."
  },
  "A sequência Z, Q, S, E, C, E, S, Q, Z desbloqueia o Full Mode pelo teclado ou pelas setas na tela.": {
    "pt-BR": "A sequência Z, Q, S, E, C, E, S, Q, Z desbloqueia o Full Mode pelo teclado ou pelas setas na tela.",
    "en": "The Z, Q, S, E, C, E, S, Q, Z sequence unlocks Full Mode using the keyboard or on-screen arrows.",
    "es": "La secuencia Z, Q, S, E, C, E, S, Q, Z desbloquea Full Mode con teclado o flechas en pantalla."
  },
  "Emblemas de habilidade local": {
    "pt-BR": "Emblemas de habilidade local",
    "en": "Local ability badges",
    "es": "Emblemas de habilidad local"
  },
  "O perfil e o resultado mostram o emblema da faixa atual do jogador.": {
    "pt-BR": "O perfil e o resultado mostram o emblema da faixa atual do jogador.",
    "en": "Profile and results show the player's current tier badge.",
    "es": "El perfil y el resultado muestran el emblema del rango actual del jugador."
  },
  "O perfil informa quantos pontos faltam para a próxima faixa.": {
    "pt-BR": "O perfil informa quantos pontos faltam para a próxima faixa.",
    "en": "The profile shows how many points remain until the next tier.",
    "es": "El perfil indica cuántos puntos faltan para el siguiente rango."
  },
  "Habilidade local": {
    "pt-BR": "Habilidade local",
    "en": "Local ability",
    "es": "Habilidad local"
  },
  "O perfil mostra um índice calculado pelos 20 melhores charts solo concluídos em velocidade normal, com a contribuição de cada chart.": {
    "pt-BR": "O perfil mostra um índice calculado pelos 20 melhores charts solo concluídos em velocidade normal, com a contribuição de cada chart.",
    "en": "The profile shows an index calculated from the 20 best solo charts completed at normal speed, including each chart's contribution.",
    "es": "El perfil muestra un índice calculado con los 20 mejores charts individuales completados a velocidad normal, con la contribución de cada uno."
  },
  "O resultado exibe o índice atualizado e o ganho da partida quando um recorde aumenta a habilidade local.": {
    "pt-BR": "O resultado exibe o índice atualizado e o ganho da partida quando um recorde aumenta a habilidade local.",
    "en": "Results show the updated index and game gain when a record increases local ability.",
    "es": "El resultado muestra el índice actualizado y la ganancia cuando un récord aumenta la habilidad local."
  },
  "O placar do recorde anterior foi ajustado para caber na coluna do resultado no desktop.": {
    "pt-BR": "O placar do recorde anterior foi ajustado para caber na coluna do resultado no desktop.",
    "en": "The previous record score was adjusted to fit the desktop result column.",
    "es": "La puntuación del récord anterior se ajustó para caber en la columna del resultado en escritorio."
  },
  "Note Timing": {
    "pt-BR": "Note Timing",
    "en": "Note Timing",
    "es": "Note Timing"
  },
  "A Command Window oferece OFF, FAST/LATE ou milissegundos como feedback de tempo durante as partidas manuais.": {
    "pt-BR": "A Command Window oferece OFF, FAST/LATE ou milissegundos como feedback de tempo durante as partidas manuais.",
    "en": "Command Window offers OFF, FAST/LATE or milliseconds as timing feedback during manual games.",
    "es": "Command Window ofrece OFF, FAST/LATE o milisegundos como información de tiempo en partidas manuales."
  },
  "O resultado mostra a média do desvio e quantos acertos foram adiantados, no tempo ou atrasados.": {
    "pt-BR": "O resultado mostra a média do desvio e quantos acertos foram adiantados, no tempo ou atrasados.",
    "en": "Results show average timing deviation and counts of early, on-time and late hits.",
    "es": "El resultado muestra la desviación media y los aciertos adelantados, a tiempo o atrasados."
  },
  "Blocos de comandos nas seleções": {
    "pt-BR": "Blocos de comandos nas seleções",
    "en": "Command blocks in selection screens",
    "es": "Bloques de comandos en las selecciones"
  },
  "Os mesmos blocos de comandos aparecem na seleção de músicas, níveis e canais, com visual, ordem e controles compartilhados.": {
    "pt-BR": "Os mesmos blocos de comandos aparecem na seleção de músicas, níveis e canais, com visual, ordem e controles compartilhados.",
    "en": "The same command blocks appear in song, level and channel selection, sharing appearance, order and controls.",
    "es": "Los mismos bloques de comandos aparecen en selección de canciones, niveles y canales, compartiendo aspecto, orden y controles."
  },
  "Correção da tela inicial": {
    "pt-BR": "Correção da tela inicial",
    "en": "Opening screen fix",
    "es": "Corrección de la pantalla inicial"
  },
  "Corrigida a sobreposição do logo, do texto da versão e do botão de início na transição para a seleção de músicas.": {
    "pt-BR": "Corrigida a sobreposição do logo, do texto da versão e do botão de início na transição para a seleção de músicas.",
    "en": "Fixed overlap between logo, version text and start button during the transition to song selection.",
    "es": "Se corrigió la superposición del logo, la versión y el botón de inicio al pasar a la selección de canciones."
  },
  "Calibração com uma única seta": {
    "pt-BR": "Calibração com uma única seta",
    "en": "Single-arrow calibration",
    "es": "Calibración con una sola flecha"
  },
  "A medição e o teste da calibração no celular usam apenas a seta central amarela, com um único receptor e botão de toque.": {
    "pt-BR": "A medição e o teste da calibração no celular usam apenas a seta central amarela, com um único receptor e botão de toque.",
    "en": "Mobile calibration measurement and testing use only the yellow center arrow, with one receptor and touch button.",
    "es": "La medición y prueba de calibración móvil usan solo la flecha central amarilla, con un receptor y botón táctil."
  },
  "Calibração de áudio com setas no celular": {
    "pt-BR": "Calibração de áudio com setas no celular",
    "en": "Mobile arrow audio calibration",
    "es": "Calibración de audio con flechas en móvil"
  },
  "A calibração guiada no celular usa cinco pistas, receptores e uma sequência de setas ao ritmo do metrônomo. A sugestão ainda pode ser testada antes de salvar.": {
    "pt-BR": "A calibração guiada no celular usa cinco pistas, receptores e uma sequência de setas ao ritmo do metrônomo. A sugestão ainda pode ser testada antes de salvar.",
    "en": "Guided mobile calibration uses five lanes, receptors and an arrow sequence in time with the metronome. Suggestions can still be tested before saving.",
    "es": "La calibración guiada móvil usa cinco pistas, receptores y una secuencia de flechas al ritmo del metrónomo. La sugerencia se puede probar antes de guardar."
  },
  "Navegação do Command Window": {
    "pt-BR": "Navegação do Command Window",
    "en": "Command Window navigation",
    "es": "Navegación de Command Window"
  },
  "No celular, o painel flutua sobre a seleção sem rolagem. Trocar de categoria recolhe as opções e volta à fileira principal.": {
    "pt-BR": "No celular, o painel flutua sobre a seleção sem rolagem. Trocar de categoria recolhe as opções e volta à fileira principal.",
    "en": "On mobile, the panel floats over selection without scrolling. Changing categories collapses options and returns to the main row.",
    "es": "En móvil, el panel flota sobre la selección sin desplazamiento. Cambiar de categoría recoge las opciones y vuelve a la fila principal."
  },
  "Command Window unificado": {
    "pt-BR": "Command Window unificado",
    "en": "Unified Command Window",
    "es": "Command Window unificado"
  },
  "O Command Window do celular agora usa o carrossel de comandos do desktop, com alvos de toque maiores e posicionamento adaptado à orientação.": {
    "pt-BR": "O Command Window do celular agora usa o carrossel de comandos do desktop, com alvos de toque maiores e posicionamento adaptado à orientação.",
    "en": "Mobile Command Window now uses the desktop command carousel, with larger touch targets and orientation-aware positioning.",
    "es": "Command Window móvil usa el carrusel de escritorio, con áreas táctiles mayores y posición adaptada a la orientación."
  },
  "Espaçamento do Command Window no desktop": {
    "pt-BR": "Espaçamento do Command Window no desktop",
    "en": "Desktop Command Window spacing",
    "es": "Espaciado de Command Window en escritorio"
  },
  "O painel mantém uma folga ao lado da coluna de comandos, inclusive com o bloco AUTOPLAY visível.": {
    "pt-BR": "O painel mantém uma folga ao lado da coluna de comandos, inclusive com o bloco AUTOPLAY visível.",
    "en": "The panel keeps space beside the command column, even with the AUTOPLAY block visible.",
    "es": "El panel mantiene espacio junto a la columna de comandos, incluso con AUTOPLAY visible."
  },
  "Barra do jogador nas seleções": {
    "pt-BR": "Barra do jogador nas seleções",
    "en": "Player bar in selection screens",
    "es": "Barra del jugador en las selecciones"
  },
  "Unificada a barra do jogador entre a seleção de música e de nível, incluindo os atalhos de perfil, configurações e histórico.": {
    "pt-BR": "Unificada a barra do jogador entre a seleção de música e de nível, incluindo os atalhos de perfil, configurações e histórico.",
    "en": "Unified the player bar between song and level selection, including profile, settings and history shortcuts.",
    "es": "Se unificó la barra del jugador entre canciones y niveles, con accesos a perfil, configuración e historial."
  },
  "Efeito elétrico da barra de vida": {
    "pt-BR": "Efeito elétrico da barra de vida",
    "en": "Electric life bar effect",
    "es": "Efecto eléctrico de la barra de vida"
  },
  "Aplicada a nova animação de 24 quadros da barra de vida no Single e no Double, com recorte alinhado à moldura.": {
    "pt-BR": "Aplicada a nova animação de 24 quadros da barra de vida no Single e no Double, com recorte alinhado à moldura.",
    "en": "Applied the new 24-frame life bar animation to Single and Double, with clipping aligned to the frame.",
    "es": "Se aplicó la nueva animación de 24 fotogramas de la barra de vida en Single y Double, con recorte alineado al marco."
  },
  "Selo de nível no resultado do desktop": {
    "pt-BR": "Selo de nível no resultado do desktop",
    "en": "Desktop result level badge",
    "es": "Emblema de nivel en el resultado de escritorio"
  },
  "Ampliados o nome do modo e o número dentro do selo de nível no resultado do desktop.": {
    "pt-BR": "Ampliados o nome do modo e o número dentro do selo de nível no resultado do desktop.",
    "en": "Enlarged the mode name and number inside the desktop result level badge.",
    "es": "Se ampliaron el nombre del modo y el número en el emblema del resultado de escritorio."
  },
  "Calibração guiada de áudio": {
    "pt-BR": "Calibração guiada de áudio",
    "en": "Guided audio calibration",
    "es": "Calibración guiada de audio"
  },
  "Adicionado metrônomo nas Configurações para medir a sincronia pelo teclado ou toque, testar a sugestão e salvar o offset com precisão de milissegundos.": {
    "pt-BR": "Adicionado metrônomo nas Configurações para medir a sincronia pelo teclado ou toque, testar a sugestão e salvar o offset com precisão de milissegundos.",
    "en": "Added a metronome in Settings to measure synchronization by keyboard or touch, test the suggestion and save the offset with millisecond precision.",
    "es": "Se añadió un metrónomo en Configuración para medir la sincronización por teclado o toque, probar la sugerencia y guardar el offset con precisión de milisegundos."
  },
  "Command Window no desktop": {
    "pt-BR": "Command Window no desktop",
    "en": "Desktop Command Window",
    "es": "Command Window en escritorio"
  },
  "Ampliadas ligeiramente a largura e a altura da janela de comandos no desktop.": {
    "pt-BR": "Ampliadas ligeiramente a largura e a altura da janela de comandos no desktop.",
    "en": "Slightly increased desktop command window width and height.",
    "es": "Se ampliaron ligeramente el ancho y la altura de la ventana de comandos en escritorio."
  },
  "Alinhamento da PRIME 2 ALT": {
    "pt-BR": "Alinhamento da PRIME 2 ALT",
    "en": "PRIME 2 ALT alignment",
    "es": "Alineación de PRIME 2 ALT"
  },
  "Corrigidos os seis quadros das setas Up Right e Down Right para alinhar as notas com as respectivas pistas e os holds.": {
    "pt-BR": "Corrigidos os seis quadros das setas Up Right e Down Right para alinhar as notas com as respectivas pistas e os holds.",
    "en": "Fixed all six Up Right and Down Right arrow frames to align notes with their lanes and holds.",
    "es": "Se corrigieron los seis fotogramas de Up Right y Down Right para alinear notas con sus pistas y holds."
  },
  "Novas noteskins": {
    "pt-BR": "Novas noteskins",
    "en": "New noteskins",
    "es": "Nuevas noteskins"
  },
  "Adicionadas PRIME 2 ALT, HNS 1, PSP 5, XX, XX MOBILE, JUMP e JONATHAN ao menu de noteskins.": {
    "pt-BR": "Adicionadas PRIME 2 ALT, HNS 1, PSP 5, XX, XX MOBILE, JUMP e JONATHAN ao menu de noteskins.",
    "en": "Added PRIME 2 ALT, HNS 1, PSP 5, XX, XX MOBILE, JUMP and JONATHAN to the noteskin menu.",
    "es": "Se añadieron PRIME 2 ALT, HNS 1, PSP 5, XX, XX MOBILE, JUMP y JONATHAN al menú de noteskins."
  },
  "Noteskin padrão PHOENIX 2": {
    "pt-BR": "Noteskin padrão PHOENIX 2",
    "en": "Default PHOENIX 2 noteskin",
    "es": "Noteskin predeterminada PHOENIX 2"
  },
  "Definida a PHOENIX 2 como noteskin padrão em novas configurações, comandos, inicialização do gameplay e demonstração, mantendo escolhas já salvas.": {
    "pt-BR": "Definida a PHOENIX 2 como noteskin padrão em novas configurações, comandos, inicialização do gameplay e demonstração, mantendo escolhas já salvas.",
    "en": "Set PHOENIX 2 as the default noteskin for new settings, commands, gameplay startup and demo, preserving saved choices.",
    "es": "Se estableció PHOENIX 2 como noteskin predeterminada en configuraciones nuevas, comandos, inicio y demostración, conservando las elecciones guardadas."
  },
  "AUTOPLAY proporcional por dispositivo": {
    "pt-BR": "AUTOPLAY proporcional por dispositivo",
    "en": "Device-proportional AUTOPLAY",
    "es": "AUTOPLAY proporcional por dispositivo"
  },
  "No mobile em paisagem, os controles ficam em uma fileira com AUTOPLAY ampliado; no PC, o painel permanece em coluna e apenas o bloco AUTOPLAY recebe largura suficiente para o texto.": {
    "pt-BR": "No mobile em paisagem, os controles ficam em uma fileira com AUTOPLAY ampliado; no PC, o painel permanece em coluna e apenas o bloco AUTOPLAY recebe largura suficiente para o texto.",
    "en": "On landscape mobile, controls share a row with a wider AUTOPLAY block; on PC, the panel stays in a column and only AUTOPLAY gains enough width for its text.",
    "es": "En móvil horizontal los controles comparten una fila con AUTOPLAY ampliado; en PC siguen en columna y solo AUTOPLAY gana ancho para el texto."
  },
  "Controles largos exclusivos do mobile": {
    "pt-BR": "Controles largos exclusivos do mobile",
    "en": "Wide controls exclusive to mobile",
    "es": "Controles anchos exclusivos de móvil"
  },
  "Restaurada a disposição original dos controles no PC; a fileira horizontal e o bloco AUTOPLAY ampliado ficam restritos ao mobile.": {
    "pt-BR": "Restaurada a disposição original dos controles no PC; a fileira horizontal e o bloco AUTOPLAY ampliado ficam restritos ao mobile.",
    "en": "Restored the original PC control arrangement; the horizontal row and wider AUTOPLAY block are limited to mobile.",
    "es": "Se restauró la disposición original de PC; la fila horizontal y AUTOPLAY ampliado quedan limitados al móvil."
  },
  "Ordem dos controles ajustada": {
    "pt-BR": "Ordem dos controles ajustada",
    "en": "Adjusted control order",
    "es": "Orden de controles ajustado"
  },
  "Alinhados os controles do PC na ordem SPEED, noteskin, BGA, teclado e AUTOPLAY, seguindo a referência visual.": {
    "pt-BR": "Alinhados os controles do PC na ordem SPEED, noteskin, BGA, teclado e AUTOPLAY, seguindo a referência visual.",
    "en": "Aligned PC controls in SPEED, noteskin, BGA, keyboard and AUTOPLAY order, following the visual reference.",
    "es": "Se alinearon los controles de PC en orden SPEED, noteskin, BGA, teclado y AUTOPLAY, siguiendo la referencia."
  },
  "Controles do PC em fileira": {
    "pt-BR": "Controles do PC em fileira",
    "en": "PC controls in a row",
    "es": "Controles de PC en fila"
  },
  "Organizado o painel de opções do PC em uma fileira horizontal no topo, com o bloco AUTOPLAY ampliado e alinhado aos demais controles.": {
    "pt-BR": "Organizado o painel de opções do PC em uma fileira horizontal no topo, com o bloco AUTOPLAY ampliado e alinhado aos demais controles.",
    "en": "PC options arranged in a top horizontal row, with a wider AUTOPLAY block aligned to other controls.",
    "es": "Opciones de PC organizadas en una fila horizontal superior, con AUTOPLAY ampliado y alineado con los demás controles."
  },
  "AUTOPLAY em bloco largo no PC": {
    "pt-BR": "AUTOPLAY em bloco largo no PC",
    "en": "Wide AUTOPLAY block on PC",
    "es": "Bloque AUTOPLAY ancho en PC"
  },
  "Ajustado o bloco AUTOPLAY no PC para acompanhar os demais controles na mesma fileira, com largura suficiente para exibir AUTOPLAY e ON em duas linhas.": {
    "pt-BR": "Ajustado o bloco AUTOPLAY no PC para acompanhar os demais controles na mesma fileira, com largura suficiente para exibir AUTOPLAY e ON em duas linhas.",
    "en": "Adjusted PC AUTOPLAY to share the row with other controls, wide enough to show AUTOPLAY and ON on two lines.",
    "es": "Se ajustó AUTOPLAY en PC para compartir fila con los demás controles y mostrar AUTOPLAY y ON en dos líneas."
  },
  "Bloco AUTOPLAY ampliado no mobile": {
    "pt-BR": "Bloco AUTOPLAY ampliado no mobile",
    "en": "Wider AUTOPLAY block on mobile",
    "es": "Bloque AUTOPLAY ampliado en móvil"
  },
  "Aumentada a largura do bloco AUTOPLAY no mobile para manter a palavra completa na primeira linha e o estado ON na segunda.": {
    "pt-BR": "Aumentada a largura do bloco AUTOPLAY no mobile para manter a palavra completa na primeira linha e o estado ON na segunda.",
    "en": "Increased mobile AUTOPLAY width to keep the full word on the first line and ON on the second.",
    "es": "Se amplió AUTOPLAY en móvil para mantener la palabra completa en la primera línea y ON en la segunda."
  },
  "Rótulo AUTOPLAY sem quebra": {
    "pt-BR": "Rótulo AUTOPLAY sem quebra",
    "en": "Unbroken AUTOPLAY label",
    "es": "Rótulo AUTOPLAY sin saltos"
  },
  "Impedida a quebra da palavra AUTOPLAY nos modificadores do HUD, mantendo o rótulo inteiro em uma linha no celular.": {
    "pt-BR": "Impedida a quebra da palavra AUTOPLAY nos modificadores do HUD, mantendo o rótulo inteiro em uma linha no celular.",
    "en": "Prevented AUTOPLAY from wrapping in HUD modifiers, keeping the full label on one line on phones.",
    "es": "Se evitó dividir AUTOPLAY en los modificadores del HUD, manteniéndolo en una línea en móvil."
  },
  "Resultado desktop no formato arcade": {
    "pt-BR": "Resultado desktop no formato arcade",
    "en": "Arcade-style desktop results",
    "es": "Resultados de escritorio en formato arcade"
  },
  "Reorganizado o resultado desktop com modificadores na lateral, pontuação e premiações maiores à esquerda e selo do nível acima do início de uma tabela mais compacta. Preservado o layout mobile em paisagem.": {
    "pt-BR": "Reorganizado o resultado desktop com modificadores na lateral, pontuação e premiações maiores à esquerda e selo do nível acima do início de uma tabela mais compacta. Preservado o layout mobile em paisagem.",
    "en": "Reorganized desktop results with side modifiers, larger score and awards on the left and a level badge above a compact table. Mobile landscape layout preserved.",
    "es": "Se reorganizaron los resultados de escritorio con modificadores laterales, puntuación y premios mayores a la izquierda y emblema sobre una tabla compacta. Se conservó el diseño móvil horizontal."
  },
  "Resultado desktop restaurado": {
    "pt-BR": "Resultado desktop restaurado",
    "en": "Restored desktop results",
    "es": "Resultado de escritorio restaurado"
  },
  "Restaurados no desktop o selo do nível acima da tabela, seus tamanhos e o espaçamento anterior da pontuação. Mantida a apresentação aprovada no mobile em paisagem.": {
    "pt-BR": "Restaurados no desktop o selo do nível acima da tabela, seus tamanhos e o espaçamento anterior da pontuação. Mantida a apresentação aprovada no mobile em paisagem.",
    "en": "Restored the desktop level badge above the table, its sizes and earlier score spacing. Approved landscape mobile presentation preserved.",
    "es": "Se restauraron el emblema sobre la tabla, sus tamaños y el espaciado anterior en escritorio. Se conservó el diseño móvil horizontal aprobado."
  },
  "Ajustes de resultado exclusivos do mobile": {
    "pt-BR": "Ajustes de resultado exclusivos do mobile",
    "en": "Mobile-only result adjustments",
    "es": "Ajustes de resultado exclusivos de móvil"
  },
  "Limitados ao mobile em paisagem os campos de precisão e AUTOPLAY junto aos modificadores e o aumento do grade e plate. Restaurada a apresentação anterior desses elementos no desktop.": {
    "pt-BR": "Limitados ao mobile em paisagem os campos de precisão e AUTOPLAY junto aos modificadores e o aumento do grade e plate. Restaurada a apresentação anterior desses elementos no desktop.",
    "en": "Accuracy and AUTOPLAY beside modifiers and larger grade and plate are limited to landscape mobile. Restored their previous desktop presentation.",
    "es": "Precisión y AUTOPLAY junto a modificadores y calificación y plate mayores se limitan al móvil horizontal. Se restauró su presentación anterior en escritorio."
  },
  "Precisão e AUTOPLAY junto aos modificadores": {
    "pt-BR": "Precisão e AUTOPLAY junto aos modificadores",
    "en": "Accuracy and AUTOPLAY beside modifiers",
    "es": "Precisión y AUTOPLAY junto a modificadores"
  },
  "Movidos a precisão e o AUTOPLAY para campos junto às configurações da partida em paisagem, com grade e plate maiores.": {
    "pt-BR": "Movidos a precisão e o AUTOPLAY para campos junto às configurações da partida em paisagem, com grade e plate maiores.",
    "en": "Moved accuracy and AUTOPLAY beside game settings in landscape, with larger grade and plate.",
    "es": "Se movieron precisión y AUTOPLAY junto a la configuración en horizontal, con calificación y plate mayores."
  },
  "Posição lateral do selo em paisagem": {
    "pt-BR": "Posição lateral do selo em paisagem",
    "en": "Side badge position in landscape",
    "es": "Posición lateral del emblema en horizontal"
  },
  "Deslocado o selo do nível para o espaço marcado entre a pontuação e a tabela, junto ao topo, preservando o destaque e a leitura dos dados.": {
    "pt-BR": "Deslocado o selo do nível para o espaço marcado entre a pontuação e a tabela, junto ao topo, preservando o destaque e a leitura dos dados.",
    "en": "Moved the level badge into the marked space between score and table near the top, preserving emphasis and readability.",
    "es": "Se movió el emblema al espacio indicado entre puntuación y tabla, cerca de la parte superior, conservando el destaque y la lectura."
  },
  "Nível acima do SCORE em paisagem": {
    "pt-BR": "Nível acima do SCORE em paisagem",
    "en": "Level above SCORE in landscape",
    "es": "Nivel sobre SCORE en horizontal"
  },
  "Movido o selo do nível para acima do SCORE da jogada atual e restaurado o alinhamento central dos nomes dos julgamentos.": {
    "pt-BR": "Movido o selo do nível para acima do SCORE da jogada atual e restaurado o alinhamento central dos nomes dos julgamentos.",
    "en": "Moved the level badge above the current play's SCORE and restored centered judgment names.",
    "es": "Se movió el emblema sobre SCORE de la partida actual y se restauró el centrado de los nombres de juicios."
  },
  "Selo em primeiro plano e ampliado": {
    "pt-BR": "Selo em primeiro plano e ampliado",
    "en": "Larger foreground badge",
    "es": "Emblema ampliado en primer plano"
  },
  "Aumentado novamente o selo do nível no resultado em paisagem e corrigida sua camada para aparecer à frente das linhas da tabela, mantendo a posição central.": {
    "pt-BR": "Aumentado novamente o selo do nível no resultado em paisagem e corrigida sua camada para aparecer à frente das linhas da tabela, mantendo a posição central.",
    "en": "Enlarged the landscape result level badge again and fixed its layer to appear in front of table rows, retaining its central position.",
    "es": "Se amplió de nuevo el emblema en horizontal y se corrigió su capa para aparecer delante de las filas, manteniendo su posición central."
  },
  "Selo central e maior em paisagem": {
    "pt-BR": "Selo central e maior em paisagem",
    "en": "Larger centered badge in landscape",
    "es": "Emblema central mayor en horizontal"
  },
  "Centralizado o selo do nível no meio da tela de resultado e aumentado seu tamanho em cerca de 30%, com os julgamentos alinhados à direita para manter a leitura.": {
    "pt-BR": "Centralizado o selo do nível no meio da tela de resultado e aumentado seu tamanho em cerca de 30%, com os julgamentos alinhados à direita para manter a leitura.",
    "en": "Centered the level badge in the result screen and increased it by about 30%, aligning judgments right to retain readability.",
    "es": "Se centró el emblema en la pantalla de resultados y se amplió aproximadamente un 30 %, alineando los juicios a la derecha para conservar la lectura."
  },
  "Nível centralizado no resultado em paisagem": {
    "pt-BR": "Nível centralizado no resultado em paisagem",
    "en": "Centered level in landscape results",
    "es": "Nivel centrado en el resultado horizontal"
  },
  "Movido o selo do nível para o meio da tabela, entre os números e os nomes dos julgamentos, liberando espaço vertical no resultado em paisagem.": {
    "pt-BR": "Movido o selo do nível para o meio da tabela, entre os números e os nomes dos julgamentos, liberando espaço vertical no resultado em paisagem.",
    "en": "Moved the level badge into the middle of the table between numbers and judgment names, freeing vertical space in landscape.",
    "es": "Se movió el emblema al centro de la tabla entre números y nombres de juicios, liberando espacio vertical en horizontal."
  },
  "README e capturas atualizados": {
    "pt-BR": "README e capturas atualizados",
    "en": "Updated README and screenshots",
    "es": "README y capturas actualizados"
  },
  "Atualizados o README e as capturas da aplicação para documentar as noteskins PHOENIX, o AUTOPLAY, a barra elétrica, os resultados sem rolagem em paisagem e os controles atuais.": {
    "pt-BR": "Atualizados o README e as capturas da aplicação para documentar as noteskins PHOENIX, o AUTOPLAY, a barra elétrica, os resultados sem rolagem em paisagem e os controles atuais.",
    "en": "Updated README and screenshots to document PHOENIX noteskins, AUTOPLAY, the electric bar, scroll-free landscape results and current controls.",
    "es": "Se actualizaron README y capturas para documentar noteskins PHOENIX, AUTOPLAY, barra eléctrica, resultados horizontales sin desplazamiento y controles actuales."
  },
  "Resultado em paisagem sem rolagem": {
    "pt-BR": "Resultado em paisagem sem rolagem",
    "en": "Scroll-free landscape results",
    "es": "Resultados horizontales sin desplazamiento"
  },
  "Ajustada a tela de resultado em paisagem para distribuir cabeçalho, pontuação, julgamentos, recorde anterior e controles dentro da altura disponível, sem rolagem ou sobreposição do rodapé.": {
    "pt-BR": "Ajustada a tela de resultado em paisagem para distribuir cabeçalho, pontuação, julgamentos, recorde anterior e controles dentro da altura disponível, sem rolagem ou sobreposição do rodapé.",
    "en": "Adjusted landscape results to fit header, score, judgments, previous record and controls within available height, without scrolling or footer overlap.",
    "es": "Se ajustaron resultados horizontales para encajar cabecera, puntuación, juicios, récord anterior y controles en la altura disponible, sin desplazamiento ni superposición del pie."
  },
  "Adaptados tamanhos de textos, grades e ícones à altura da tela, incluindo resultados CO-OP, AUTOPLAY e primeira partida sem recorde.": {
    "pt-BR": "Adaptados tamanhos de textos, grades e ícones à altura da tela, incluindo resultados CO-OP, AUTOPLAY e primeira partida sem recorde.",
    "en": "Text, grade and icon sizes adapt to screen height, including CO-OP, AUTOPLAY and first-play results without a record.",
    "es": "Los tamaños de textos, calificaciones e iconos se adaptan a la altura, incluidos CO-OP, AUTOPLAY y primera partida sin récord."
  },
  "Animação interna contínua da PHOENIX 2": {
    "pt-BR": "Animação interna contínua da PHOENIX 2",
    "en": "Continuous PHOENIX 2 internal animation",
    "es": "Animación interna continua de PHOENIX 2"
  },
  "Suavizado o movimento da arte original com duas camadas na mesma velocidade e transição gradual entre ciclos, eliminando o salto ao reiniciar a animação.": {
    "pt-BR": "Suavizado o movimento da arte original com duas camadas na mesma velocidade e transição gradual entre ciclos, eliminando o salto ao reiniciar a animação.",
    "en": "Smoothed original artwork movement with two layers at the same speed and gradual transitions between cycles, removing the restart jump.",
    "es": "Se suavizó el movimiento del arte original con dos capas a igual velocidad y transición gradual entre ciclos, eliminando el salto al reiniciar."
  },
  "Mantidos os contornos externos, o sentido das setas e o processamento na GPU sem redesenhos ou novas texturas por quadro.": {
    "pt-BR": "Mantidos os contornos externos, o sentido das setas e o processamento na GPU sem redesenhos ou novas texturas por quadro.",
    "en": "Outer outlines, arrow directions and GPU processing are preserved, without redraws or new textures per frame.",
    "es": "Se conservan contornos externos, dirección de flechas y procesamiento GPU, sin redibujos ni texturas nuevas por fotograma."
  },
  "Movimento da arte interna original": {
    "pt-BR": "Movimento da arte interna original",
    "en": "Original internal artwork movement",
    "es": "Movimiento del arte interno original"
  },
  "Removido o desenho procedural que alterava as setas. A animação agora desloca os pixels dos desenhos internos da própria textura PHOENIX 2, na direção de cada seta, preservando os contornos externos.": {
    "pt-BR": "Removido o desenho procedural que alterava as setas. A animação agora desloca os pixels dos desenhos internos da própria textura PHOENIX 2, na direção de cada seta, preservando os contornos externos.",
    "en": "Removed the procedural drawing that changed arrows. Animation now shifts the original PHOENIX 2 texture's internal pixels in each arrow's direction, preserving outer outlines.",
    "es": "Se eliminó el dibujo procedural que alteraba las flechas. La animación desplaza los píxeles internos de la textura PHOENIX 2 en la dirección de cada flecha, conservando contornos externos."
  },
  "Desenhos internos em movimento direcional": {
    "pt-BR": "Desenhos internos em movimento direcional",
    "en": "Directional internal artwork movement",
    "es": "Movimiento direccional del arte interno"
  },
  "Os desenhos internos das setas azuis e vermelhas da PHOENIX 2 agora deslizam na direção de cada seta, incluindo cabeças e pontas dos longs, mantendo o contorno externo fixo.": {
    "pt-BR": "Os desenhos internos das setas azuis e vermelhas da PHOENIX 2 agora deslizam na direção de cada seta, incluindo cabeças e pontas dos longs, mantendo o contorno externo fixo.",
    "en": "Internal artwork of PHOENIX 2 blue and red arrows now slides in each arrow's direction, including hold heads and tails, keeping outer outlines fixed.",
    "es": "El arte interno de las flechas azules y rojas PHOENIX 2 se desliza en su dirección, incluidas cabezas y puntas de holds, con contorno externo fijo."
  },
  "Mantido o processamento na GPU, sem novas texturas ou desenhos por quadro, com pausa e movimento reduzido.": {
    "pt-BR": "Mantido o processamento na GPU, sem novas texturas ou desenhos por quadro, com pausa e movimento reduzido.",
    "en": "GPU processing preserved without new textures or drawings per frame, with pause and reduced motion support.",
    "es": "Se conserva el procesamiento GPU sin texturas ni dibujos nuevos por fotograma, con pausa y movimiento reducido."
  },
  "Movimento nas setas PHOENIX 2": {
    "pt-BR": "Movimento nas setas PHOENIX 2",
    "en": "PHOENIX 2 arrow movement",
    "es": "Movimiento en flechas PHOENIX 2"
  },
  "Adicionado brilho em movimento no interior das setas azuis e vermelhas, incluindo cabeças e pontas dos longs, preservando as bordas e o encaixe dos corpos.": {
    "pt-BR": "Adicionado brilho em movimento no interior das setas azuis e vermelhas, incluindo cabeças e pontas dos longs, preservando as bordas e o encaixe dos corpos.",
    "en": "Added moving glow inside blue and red arrows, including hold heads and tails, preserving borders and body alignment.",
    "es": "Se añadió brillo móvil en flechas azules y rojas, incluidas cabezas y puntas de holds, conservando bordes y alineación del cuerpo."
  },
  "A animação usa a GPU sem redesenhar canvas ou reenviar texturas, acompanha a pausa e respeita a preferência por movimento reduzido.": {
    "pt-BR": "A animação usa a GPU sem redesenhar canvas ou reenviar texturas, acompanha a pausa e respeita a preferência por movimento reduzido.",
    "en": "GPU animation needs no canvas redraws or texture uploads, pauses with gameplay and respects reduced motion.",
    "es": "La animación GPU no redibuja canvas ni reenvía texturas, sigue la pausa y respeta el movimiento reducido."
  },
  "Encaixe contínuo dos longs PHOENIX 2": {
    "pt-BR": "Encaixe contínuo dos longs PHOENIX 2",
    "en": "Seamless PHOENIX 2 holds",
    "es": "Unión continua de holds PHOENIX 2"
  },
  "Alinhados os corpos dos longs com suas pontas nas cinco direções e nos seis quadros da animação, incluindo bordas brancas e faixas internas, para eliminar os degraus na junção.": {
    "pt-BR": "Alinhados os corpos dos longs com suas pontas nas cinco direções e nos seis quadros da animação, incluindo bordas brancas e faixas internas, para eliminar os degraus na junção.",
    "en": "Aligned hold bodies and tails in all five directions and six animation frames, including white borders and inner stripes, eliminating steps at the join.",
    "es": "Se alinearon cuerpos y puntas de holds en cinco direcciones y seis fotogramas, incluidos bordes blancos y franjas internas, eliminando escalones en la unión."
  },
  "Arquivos atualizados da PHOENIX 2": {
    "pt-BR": "Arquivos atualizados da PHOENIX 2",
    "en": "Updated PHOENIX 2 files",
    "es": "Archivos actualizados de PHOENIX 2"
  },
  "Substituídos os arquivos da noteskin PHOENIX 2 pelo novo pacote fornecido, incluindo a ponta central dourada própria, notas, receptores, corpos, pontas, brilho, efeito de acerto e logo.": {
    "pt-BR": "Substituídos os arquivos da noteskin PHOENIX 2 pelo novo pacote fornecido, incluindo a ponta central dourada própria, notas, receptores, corpos, pontas, brilho, efeito de acerto e logo.",
    "en": "Replaced PHOENIX 2 files with the new supplied package, including its own golden center tail, notes, receptors, bodies, tails, glow, hit effect and logo.",
    "es": "Se sustituyeron los archivos PHOENIX 2 por el nuevo paquete suministrado, con punta central dorada propia, notas, receptores, cuerpos, puntas, brillo, efecto de acierto y logo."
  },
  "Removidas as adaptações de recorte e redimensionamento usadas no pacote anterior. Os novos atlas são preservados no formato original, com atualização do cache das texturas.": {
    "pt-BR": "Removidas as adaptações de recorte e redimensionamento usadas no pacote anterior. Os novos atlas são preservados no formato original, com atualização do cache das texturas.",
    "en": "Removed crop and resize adaptations used for the previous package. New atlases retain their original format, with texture cache updates.",
    "es": "Se eliminaron adaptaciones de recorte y tamaño del paquete anterior. Los nuevos atlas conservan el formato original, actualizando la caché de texturas."
  },
  "AUTOPLAY discreto abaixo do combo": {
    "pt-BR": "AUTOPLAY discreto abaixo do combo",
    "en": "Subtle AUTOPLAY below combo",
    "es": "AUTOPLAY discreto bajo el combo"
  },
  "Reduzida a inscrição AUTOPLAY e removido seu quadro. O aviso acompanha a posição abaixo dos números do combo, permanece visível mesmo quando o combo desaparece e se ajusta à orientação da tela.": {
    "pt-BR": "Reduzida a inscrição AUTOPLAY e removido seu quadro. O aviso acompanha a posição abaixo dos números do combo, permanece visível mesmo quando o combo desaparece e se ajusta à orientação da tela.",
    "en": "Reduced the AUTOPLAY label and removed its box. It stays below combo numbers, remains visible when combo disappears and adapts to screen orientation.",
    "es": "Se redujo AUTOPLAY y se eliminó su marco. El aviso sigue debajo del combo, permanece visible cuando este desaparece y se adapta a la orientación."
  },
  "Identificação central do AUTOPLAY": {
    "pt-BR": "Identificação central do AUTOPLAY",
    "en": "Centered AUTOPLAY identification",
    "es": "Identificación central de AUTOPLAY"
  },
  "Adicionada uma inscrição AUTOPLAY no centro da gameplay enquanto a máquina joga, visível no desktop e no celular, sem bloquear os controles por toque.": {
    "pt-BR": "Adicionada uma inscrição AUTOPLAY no centro da gameplay enquanto a máquina joga, visível no desktop e no celular, sem bloquear os controles por toque.",
    "en": "Added AUTOPLAY text in the gameplay center while the machine plays, visible on desktop and mobile without blocking touch controls.",
    "es": "Se añadió AUTOPLAY en el centro de la partida mientras juega la máquina, visible en escritorio y móvil sin bloquear controles táctiles."
  },
  "AUTOPLAY no Command Window": {
    "pt-BR": "AUTOPLAY no Command Window",
    "en": "AUTOPLAY in Command Window",
    "es": "AUTOPLAY en Command Window"
  },
  "Adicionada a opção AUTOPLAY ON/OFF no Command Window de desktop e celular. A máquina acerta notas, acordes e longs com PERFECT, com identificação na gameplay.": {
    "pt-BR": "Adicionada a opção AUTOPLAY ON/OFF no Command Window de desktop e celular. A máquina acerta notas, acordes e longs com PERFECT, com identificação na gameplay.",
    "en": "Added AUTOPLAY ON/OFF to desktop and mobile Command Window. The machine hits notes, chords and holds with PERFECT, identified during gameplay.",
    "es": "Se añadió AUTOPLAY ON/OFF a Command Window de escritorio y móvil. La máquina acierta notas, acordes y holds con PERFECT, identificado durante la partida."
  },
  "A pontuação do AUTOPLAY aparece na tela de resultado como não salva, sem gerar recorde, histórico ou contagem de partidas. Jogar novamente mantém a configuração usada.": {
    "pt-BR": "A pontuação do AUTOPLAY aparece na tela de resultado como não salva, sem gerar recorde, histórico ou contagem de partidas. Jogar novamente mantém a configuração usada.",
    "en": "AUTOPLAY scores appear as unsaved in results, without records, history or play counts. Playing again retains the configuration.",
    "es": "La puntuación AUTOPLAY aparece como no guardada, sin récords, historial ni contador. Volver a jugar conserva la configuración."
  },
  "Desempenho da barra elétrica": {
    "pt-BR": "Desempenho da barra elétrica",
    "en": "Electric bar performance",
    "es": "Rendimiento de la barra eléctrica"
  },
  "Substituído o desenho de raios e desfoques em tempo real por uma animação pré-renderizada, eliminando os redesenhos de canvas e envios contínuos de textura à GPU durante a gameplay.": {
    "pt-BR": "Substituído o desenho de raios e desfoques em tempo real por uma animação pré-renderizada, eliminando os redesenhos de canvas e envios contínuos de textura à GPU durante a gameplay.",
    "en": "Replaced real-time lightning and blur drawing with prerendered animation, eliminating canvas redraws and continuous GPU texture uploads during gameplay.",
    "es": "Se sustituyeron rayos y desenfoques en tiempo real por animación prerenderizada, eliminando redibujos de canvas y envíos continuos de textura a la GPU durante la partida."
  },
  "Mantidos o efeito acima de 90 de combo, o acompanhamento da vida, a pausa e o suporte a movimento reduzido, com atlas menores para Single e Double.": {
    "pt-BR": "Mantidos o efeito acima de 90 de combo, o acompanhamento da vida, a pausa e o suporte a movimento reduzido, com atlas menores para Single e Double.",
    "en": "Preserved the effect above 90 combo, life tracking, pause and reduced motion, with smaller Single and Double atlases.",
    "es": "Se conservó el efecto por encima de 90 de combo, seguimiento de vida, pausa y movimiento reducido, con atlas menores para Single y Double."
  },
  "Noteskin PHOENIX 2": {
    "pt-BR": "Noteskin PHOENIX 2",
    "en": "PHOENIX 2 noteskin",
    "es": "Noteskin PHOENIX 2"
  },
  "Adicionada PHOENIX 2 como opção separada no seletor de noteskins, com os arquivos fornecidos de notas, receptores, corpos dos longs, pontas direcionais e efeito de acerto.": {
    "pt-BR": "Adicionada PHOENIX 2 como opção separada no seletor de noteskins, com os arquivos fornecidos de notas, receptores, corpos dos longs, pontas direcionais e efeito de acerto.",
    "en": "Added PHOENIX 2 as a separate noteskin option using the supplied notes, receptors, hold bodies, directional tails and hit effects.",
    "es": "Se añadió PHOENIX 2 como opción separada con las notas, receptores, cuerpos de holds, puntas direccionales y efectos suministrados."
  },
  "Ajustadas as margens dos atlas para preservar a proporção das notas e o acabamento dos longs. A ponta central dourada usa o arquivo PHOENIX enviado anteriormente, ausente no novo pacote.": {
    "pt-BR": "Ajustadas as margens dos atlas para preservar a proporção das notas e o acabamento dos longs. A ponta central dourada usa o arquivo PHOENIX enviado anteriormente, ausente no novo pacote.",
    "en": "Adjusted atlas margins to preserve note proportions and hold finishes. The golden center tail uses the earlier PHOENIX file, absent from the new package.",
    "es": "Se ajustaron los márgenes de atlas para conservar proporciones de notas y acabados de holds. La punta central dorada usa el archivo PHOENIX anterior, ausente en el paquete nuevo."
  },
  "Correção das pontas dos longs PHOENIX": {
    "pt-BR": "Correção das pontas dos longs PHOENIX",
    "en": "PHOENIX hold tail fixes",
    "es": "Corrección de puntas de holds PHOENIX"
  },
  "Corrigido o encontro entre o corpo e as cinco pontas originais dos longs: o corpo agora termina no início da imagem de acabamento, sem ultrapassar a seta.": {
    "pt-BR": "Corrigido o encontro entre o corpo e as cinco pontas originais dos longs: o corpo agora termina no início da imagem de acabamento, sem ultrapassar a seta.",
    "en": "Fixed the join between hold bodies and all five original tails: the body now ends where the finishing image starts, without extending past the arrow.",
    "es": "Se corrigió la unión de cuerpos y cinco puntas originales de holds: el cuerpo termina al inicio de la imagen final sin sobrepasar la flecha."
  },
  "Noteskin PHOENIX com os arquivos fornecidos": {
    "pt-BR": "Noteskin PHOENIX com os arquivos fornecidos",
    "en": "PHOENIX noteskin using supplied files",
    "es": "Noteskin PHOENIX con los archivos suministrados"
  },
  "Adicionada a noteskin PHOENIX ao seletor usando a arte do pacote z3phoenix fornecido pelo usuário, com animações nas cinco direções e receptores próprios.": {
    "pt-BR": "Adicionada a noteskin PHOENIX ao seletor usando a arte do pacote z3phoenix fornecido pelo usuário, com animações nas cinco direções e receptores próprios.",
    "en": "Added PHOENIX to the selector using the user-supplied z3phoenix artwork, with five-direction animations and dedicated receptors.",
    "es": "Se añadió PHOENIX al selector con el arte z3phoenix suministrado, con animaciones en cinco direcciones y receptores propios."
  },
  "Integrados os corpos e as cinco pontas animadas dos holds, incluindo a ponta dourada central, e os seis quadros do efeito de acerto.": {
    "pt-BR": "Integrados os corpos e as cinco pontas animadas dos holds, incluindo a ponta dourada central, e os seis quadros do efeito de acerto.",
    "en": "Integrated hold bodies, five animated tails including the golden center tail, and six hit-effect frames.",
    "es": "Se integraron cuerpos de holds, cinco puntas animadas incluida la central dorada y seis fotogramas del efecto de acierto."
  },
  "Corrigida uma camada de escurecimento que continuava visível mesmo marcada como oculta, preservando as cores originais das notas.": {
    "pt-BR": "Corrigida uma camada de escurecimento que continuava visível mesmo marcada como oculta, preservando as cores originais das notas.",
    "en": "Fixed a darkening layer that remained visible despite being hidden, preserving original note colors.",
    "es": "Se corrigió una capa de oscurecimiento que seguía visible pese a estar oculta, conservando los colores originales."
  },
  "Barra de vida elétrica durante a partida": {
    "pt-BR": "Barra de vida elétrica durante a partida",
    "en": "Electric life bar during gameplay",
    "es": "Barra de vida eléctrica durante la partida"
  },
  "Aplicado ao jogo o efeito elétrico aprovado, ativado pelo combo atual a partir de 91 e desligado ao cair para 90 ou menos, incluindo quebra de combo.": {
    "pt-BR": "Aplicado ao jogo o efeito elétrico aprovado, ativado pelo combo atual a partir de 91 e desligado ao cair para 90 ou menos, incluindo quebra de combo.",
    "en": "Applied the approved electric effect, activated at current combo 91 and disabled at 90 or below, including combo breaks.",
    "es": "Se aplicó el efecto eléctrico aprobado, activado desde combo actual 91 y desactivado en 90 o menos, incluida la rotura del combo."
  },
  "O efeito acompanha a posição e o tamanho da barra nos modos Single, Double e Half Double, respeita a pausa e mantém iluminação estática com movimento reduzido.": {
    "pt-BR": "O efeito acompanha a posição e o tamanho da barra nos modos Single, Double e Half Double, respeita a pausa e mantém iluminação estática com movimento reduzido.",
    "en": "The effect follows life bar position and size in Single, Double and Half Double, respects pause and uses static lighting with reduced motion.",
    "es": "El efecto sigue posición y tamaño de la barra en Single, Double y Half Double, respeta la pausa y usa iluminación estática con movimiento reducido."
  },
  "Restaurado o efeito elétrico anterior": {
    "pt-BR": "Restaurado o efeito elétrico anterior",
    "en": "Previous electric effect restored",
    "es": "Efecto eléctrico anterior restaurado"
  },
  "Restaurada a primeira animação elétrica da prévia da barra de vida, com os relâmpagos mais rápidos e irregulares, conforme preferência do usuário.": {
    "pt-BR": "Restaurada a primeira animação elétrica da prévia da barra de vida, com os relâmpagos mais rápidos e irregulares, conforme preferência do usuário.",
    "en": "Restored the first life bar preview animation, with faster, irregular lightning, following the user's preference.",
    "es": "Se restauró la primera animación de vista previa de la barra, con rayos más rápidos e irregulares, según la preferencia del usuario."
  },
  "Prévia da barra elétrica mais fluida": {
    "pt-BR": "Prévia da barra elétrica mais fluida",
    "en": "Smoother electric bar preview",
    "es": "Vista previa de barra eléctrica más fluida"
  },
  "Suavizados os relâmpagos, as partículas e o brilho da prévia com movimento contínuo, eliminando as trocas bruscas de posição entre quadros.": {
    "pt-BR": "Suavizados os relâmpagos, as partículas e o brilho da prévia com movimento contínuo, eliminando as trocas bruscas de posição entre quadros.",
    "en": "Smoothed preview lightning, particles and glow with continuous movement, eliminating sudden frame-to-frame position changes.",
    "es": "Se suavizaron rayos, partículas y brillo con movimiento continuo, eliminando cambios bruscos de posición entre fotogramas."
  },
  "Mantida a ativação da eletricidade apenas com combo acima de 90.": {
    "pt-BR": "Mantida a ativação da eletricidade apenas com combo acima de 90.",
    "en": "Electricity still activates only above 90 combo.",
    "es": "La electricidad sigue activándose solo por encima de 90 de combo."
  },
  "Prévia da barra de vida elétrica por combo": {
    "pt-BR": "Prévia da barra de vida elétrica por combo",
    "en": "Combo-driven electric life bar preview",
    "es": "Vista previa de barra eléctrica por combo"
  },
  "Criada uma prévia animada independente da barra de vida com borda elétrica azul-ciano e relâmpagos, inspirada nas referências enviadas.": {
    "pt-BR": "Criada uma prévia animada independente da barra de vida com borda elétrica azul-ciano e relâmpagos, inspirada nas referências enviadas.",
    "en": "Created a standalone animated life bar preview with a cyan-blue electric border and lightning, inspired by the supplied references.",
    "es": "Se creó una vista previa animada independiente de la barra con borde eléctrico azul cian y rayos, inspirada en las referencias."
  },
  "A demonstração permite testar o efeito ativo a partir de combo 91 e seu desligamento ao cair para 90 ou menos, incluindo quebra de combo.": {
    "pt-BR": "A demonstração permite testar o efeito ativo a partir de combo 91 e seu desligamento ao cair para 90 ou menos, incluindo quebra de combo.",
    "en": "The demo tests activation from combo 91 and deactivation at 90 or below, including combo breaks.",
    "es": "La demostración prueba la activación desde combo 91 y desactivación en 90 o menos, incluida la rotura del combo."
  },
  "Remoção da prévia da noteskin Phoenix 2": {
    "pt-BR": "Remoção da prévia da noteskin Phoenix 2",
    "en": "Phoenix 2 noteskin preview removed",
    "es": "Eliminación de la vista previa de noteskin Phoenix 2"
  },
  "Desfeita a criação da prévia da noteskin Phoenix 2, com remoção da página de demonstração, imagens e animação.": {
    "pt-BR": "Desfeita a criação da prévia da noteskin Phoenix 2, com remoção da página de demonstração, imagens e animação.",
    "en": "Undid the Phoenix 2 noteskin preview, removing its demo page, images and animation.",
    "es": "Se deshizo la vista previa de noteskin Phoenix 2, eliminando la página de demostración, imágenes y animación."
  },
  "Touchpad sem margem em cima e embaixo": {
    "pt-BR": "Touchpad sem margem em cima e embaixo",
    "en": "Touchpad without top and bottom margins",
    "es": "Touchpad sin márgenes superior e inferior"
  },
  "O ajuste manual do touchpad permite encostar os pads também nas bordas superior e inferior da tela, sem cortar as setas.": {
    "pt-BR": "O ajuste manual do touchpad permite encostar os pads também nas bordas superior e inferior da tela, sem cortar as setas.",
    "en": "Manual touchpad adjustment allows pads to touch the screen's top and bottom edges without clipping arrows.",
    "es": "El ajuste manual permite llevar los pads a los bordes superior e inferior sin cortar flechas."
  },
  "Ampliado o deslocamento vertical para alcançar toda a altura da tela, tanto arrastando quanto pelo controle de posição, em retrato e paisagem.": {
    "pt-BR": "Ampliado o deslocamento vertical para alcançar toda a altura da tela, tanto arrastando quanto pelo controle de posição, em retrato e paisagem.",
    "en": "Expanded vertical movement across the full screen height, by dragging or position controls, in portrait and landscape.",
    "es": "Se amplió el movimiento vertical a toda la pantalla, arrastrando o con controles de posición, en vertical y horizontal."
  },
  "Touchpad nas bordas e indicadores no celular deitado": {
    "pt-BR": "Touchpad nas bordas e indicadores no celular deitado",
    "en": "Touchpad edges and landscape phone indicators",
    "es": "Touchpad en los bordes e indicadores en móvil horizontal"
  },
  "Removida a margem lateral mínima do ajuste do touchpad para permitir encostar os pads nas bordas da tela.": {
    "pt-BR": "Removida a margem lateral mínima do ajuste do touchpad para permitir encostar os pads nas bordas da tela.",
    "en": "Removed the minimum side margin so touchpads can reach screen edges.",
    "es": "Se eliminó el margen lateral mínimo para llevar los pads a los bordes."
  },
  "No celular em orientação horizontal, os ícones das configurações ficam ao lado do STAGE, liberando a área dos pads.": {
    "pt-BR": "No celular em orientação horizontal, os ícones das configurações ficam ao lado do STAGE, liberando a área dos pads.",
    "en": "On landscape phones, settings icons sit beside STAGE, freeing the pad area.",
    "es": "En móviles horizontales, los iconos de configuración quedan junto a STAGE, liberando el área de los pads."
  },
  "Brilho no aviso e zoom do READY": {
    "pt-BR": "Brilho no aviso e zoom do READY",
    "en": "Prompt glow and READY zoom",
    "es": "Brillo del aviso y zoom de READY"
  },
  "O aviso Press Center Step agora recebe o mesmo brilho amarelo pulsante do step.": {
    "pt-BR": "O aviso Press Center Step agora recebe o mesmo brilho amarelo pulsante do step.",
    "en": "Press Center Step now receives the same pulsing yellow glow as the step.",
    "es": "Press Center Step recibe el mismo brillo amarillo pulsante del step."
  },
  "A imagem READY aumenta e diminui continuamente após o primeiro toque, com animação pausada durante a entrada no jogo e desativada na preferência de movimento reduzido.": {
    "pt-BR": "A imagem READY aumenta e diminui continuamente após o primeiro toque, com animação pausada durante a entrada no jogo e desativada na preferência de movimento reduzido.",
    "en": "READY continually scales after the first tap; animation pauses during game entry and is disabled for reduced motion.",
    "es": "READY aumenta y disminuye tras el primer toque; la animación se pausa al entrar y se desactiva con movimiento reducido."
  },
  "Step iluminado e READY na abertura": {
    "pt-BR": "Step iluminado e READY na abertura",
    "en": "Illuminated step and READY opening",
    "es": "Step iluminado y READY en la apertura"
  },
  "Adicionado brilho amarelo pulsante ao redor do step da abertura, inspirado na referência arcade, com iluminação estática quando o movimento reduzido está ativo.": {
    "pt-BR": "Adicionado brilho amarelo pulsante ao redor do step da abertura, inspirado na referência arcade, com iluminação estática quando o movimento reduzido está ativo.",
    "en": "Added pulsing yellow glow around the opening step, inspired by the arcade reference, with static lighting for reduced motion.",
    "es": "Se añadió brillo amarillo pulsante al step inicial, inspirado en arcade, con iluminación estática para movimiento reducido."
  },
  "O primeiro toque em qualquer área da abertura revela a imagem READY abaixo do step e libera o áudio. A próxima ativação do step inicia a entrada no jogo.": {
    "pt-BR": "O primeiro toque em qualquer área da abertura revela a imagem READY abaixo do step e libera o áudio. A próxima ativação do step inicia a entrada no jogo.",
    "en": "The first tap anywhere on the opening reveals READY below the step and unlocks audio. The next step activation starts game entry.",
    "es": "El primer toque en cualquier parte de la apertura muestra READY bajo el step y activa el audio. La siguiente activación inicia la entrada al juego."
  },
  "Font Awesome na prévia da pontuação": {
    "pt-BR": "Font Awesome na prévia da pontuação",
    "en": "Font Awesome in the score preview",
    "es": "Font Awesome en la vista previa de puntuación"
  },
  "Adicionado Font Awesome Free 6.7.2 com arquivos locais e licença, disponível sem conexão externa.": {
    "pt-BR": "Adicionado Font Awesome Free 6.7.2 com arquivos locais e licença, disponível sem conexão externa.",
    "en": "Added Font Awesome Free 6.7.2 with local files and license, requiring no external connection.",
    "es": "Se añadió Font Awesome Free 6.7.2 con archivos y licencia locales, sin conexión externa."
  },
  "Indicadores de teclado, velocidade, BGA e Rush usam ícones com nomes acessíveis. Botões de repetir, próxima música e compartilhar receberam ícones e rótulos mais curtos.": {
    "pt-BR": "Indicadores de teclado, velocidade, BGA e Rush usam ícones com nomes acessíveis. Botões de repetir, próxima música e compartilhar receberam ícones e rótulos mais curtos.",
    "en": "Keyboard, speed, BGA and Rush indicators use accessible icons. Retry, next song and share buttons have icons and shorter labels.",
    "es": "Los indicadores de teclado, velocidad, BGA y Rush usan iconos accesibles. Repetir, siguiente canción y compartir tienen iconos y rótulos más cortos."
  },
  "Ajuda em espaço próprio na prévia": {
    "pt-BR": "Ajuda em espaço próprio na prévia",
    "en": "Dedicated preview help space",
    "es": "Espacio propio de ayuda en la vista previa"
  },
  "Movido o botão de ajuda para uma coluna exclusiva no cabeçalho da prévia, separado das configurações e das informações da partida.": {
    "pt-BR": "Movido o botão de ajuda para uma coluna exclusiva no cabeçalho da prévia, separado das configurações e das informações da partida.",
    "en": "Moved help into its own preview header column, separate from settings and game information.",
    "es": "Se movió la ayuda a una columna propia de la cabecera, separada de configuración e información de la partida."
  },
  "Prévia do resultado mais limpa": {
    "pt-BR": "Prévia do resultado mais limpa",
    "en": "Cleaner result preview",
    "es": "Vista previa de resultado más limpia"
  },
  "Removido o bloco Vida esgotada da área principal da prévia da pontuação.": {
    "pt-BR": "Removido o bloco Vida esgotada da área principal da prévia da pontuação.",
    "en": "Removed the Life Depleted block from the main score preview area.",
    "es": "Se eliminó Vida agotada del área principal de la vista previa de puntuación."
  },
  "O botão de ajuda fica junto da configuração Stage Break, com as explicações disponíveis apenas no modal.": {
    "pt-BR": "O botão de ajuda fica junto da configuração Stage Break, com as explicações disponíveis apenas no modal.",
    "en": "The help button sits beside Stage Break settings, with explanations only in the modal.",
    "es": "El botón de ayuda queda junto a Stage Break, con explicaciones solo en la ventana."
  },
  "Explicação em modal na prévia do resultado": {
    "pt-BR": "Explicação em modal na prévia do resultado",
    "en": "Result preview explanations in a modal",
    "es": "Explicaciones en ventana de la vista previa"
  },
  "Movidas as explicações de Stage Break, grade e precisão para um modal separado na prévia, aberto pelo botão de ajuda junto do resultado da partida.": {
    "pt-BR": "Movidas as explicações de Stage Break, grade e precisão para um modal separado na prévia, aberto pelo botão de ajuda junto do resultado da partida.",
    "en": "Moved Stage Break, grade and accuracy explanations into a separate preview modal, opened by the help button beside the game result.",
    "es": "Se movieron las explicaciones de Stage Break, calificación y precisión a una ventana separada, abierta con ayuda junto al resultado."
  },
  "Removida a faixa de explicação da tela principal da prévia para liberar espaço para a pontuação e os julgamentos.": {
    "pt-BR": "Removida a faixa de explicação da tela principal da prévia para liberar espaço para a pontuação e os julgamentos.",
    "en": "Removed the explanation strip from the main preview to free room for score and judgments.",
    "es": "Se eliminó la franja de explicación de la vista principal para dar espacio a puntuación y juicios."
  },
  "Prévia do resultado sem rolagem": {
    "pt-BR": "Prévia do resultado sem rolagem",
    "en": "Scroll-free result preview",
    "es": "Vista previa del resultado sin desplazamiento"
  },
  "Adicionada uma prévia visual independente da tela de pontuação, com todos os blocos organizados para caber na tela em desktop e celular.": {
    "pt-BR": "Adicionada uma prévia visual independente da tela de pontuação, com todos os blocos organizados para caber na tela em desktop e celular.",
    "en": "Added a standalone score screen preview, arranging every block to fit desktop and phone screens.",
    "es": "Se añadió una vista previa independiente con todos los bloques organizados para caber en escritorio y móvil."
  },
  "A prévia permite comparar Stage Pass, vida esgotada, grade F, ausência de recorde, Single e CO-OP x2, x3 e x4 antes da aprovação do layout.": {
    "pt-BR": "A prévia permite comparar Stage Pass, vida esgotada, grade F, ausência de recorde, Single e CO-OP x2, x3 e x4 antes da aprovação do layout.",
    "en": "The preview compares Stage Pass, depleted life, grade F, no record, Single and CO-OP x2, x3 and x4 before layout approval.",
    "es": "La vista previa compara Stage Pass, vida agotada, calificación F, ausencia de récord, Single y CO-OP x2, x3 y x4 antes de aprobar el diseño."
  },
  "Resultado mais completo e nova tentativa": {
    "pt-BR": "Resultado mais completo e nova tentativa",
    "en": "More complete results and retry",
    "es": "Resultado más completo y nuevo intento"
  },
  "Separada a configuração Stage Break OFF do resultado Vida esgotada, com explicação do grade cinza e preservação da aparência do grade F.": {
    "pt-BR": "Separada a configuração Stage Break OFF do resultado Vida esgotada, com explicação do grade cinza e preservação da aparência do grade F.",
    "en": "Separated Stage Break OFF from Life Depleted results, explaining gray grades and preserving grade F's appearance.",
    "es": "Se separó Stage Break OFF de Vida agotada, explicando la calificación gris y conservando el aspecto de F."
  },
  "Incluída a precisão percentual dos julgamentos sem bônus de combo e a evolução de score, misses e max combo em relação ao recorde anterior.": {
    "pt-BR": "Incluída a precisão percentual dos julgamentos sem bônus de combo e a evolução de score, misses e max combo em relação ao recorde anterior.",
    "en": "Added judgment accuracy percentage without combo bonuses, plus score, miss and max combo changes from the previous record.",
    "es": "Se añadió precisión porcentual sin bonificación de combo y evolución de puntuación, misses y combo máximo respecto al récord anterior."
  },
  "Pontuação da equipe em destaque no CO-OP, com mais espaço para os ícones x2, x3 e x4.": {
    "pt-BR": "Pontuação da equipe em destaque no CO-OP, com mais espaço para os ícones x2, x3 e x4.",
    "en": "Team score highlighted in CO-OP, with more room for x2, x3 and x4 icons.",
    "es": "Puntuación de equipo destacada en CO-OP, con más espacio para iconos x2, x3 y x4."
  },
  "Sem recorde anterior, a tela mostra Primeira partida neste step e oculta os campos vazios de comparação.": {
    "pt-BR": "Sem recorde anterior, a tela mostra Primeira partida neste step e oculta os campos vazios de comparação.",
    "en": "Without a previous record, the screen shows First Play on This Chart and hides empty comparison fields.",
    "es": "Sin récord anterior, se muestra Primera partida en este chart y se ocultan campos vacíos de comparación."
  },
  "Novo botão Jogar novamente repete o mesmo step com as configurações da partida, incluindo controles cooperativos e layout de toque.": {
    "pt-BR": "Novo botão Jogar novamente repete o mesmo step com as configurações da partida, incluindo controles cooperativos e layout de toque.",
    "en": "New Play Again button repeats the same chart with the game's settings, including cooperative controls and touch layout.",
    "es": "El nuevo botón Volver a jugar repite el chart con la configuración de la partida, incluidos controles cooperativos y diseño táctil."
  },
  "Ícones CO-OP e grade F no resultado": {
    "pt-BR": "Ícones CO-OP e grade F no resultado",
    "en": "CO-OP icons and grade F in results",
    "es": "Iconos CO-OP y calificación F en resultados"
  },
  "Ajustados os ícones CO-OP x2, x3 e x4 para aparecerem inteiros na tela de resultado, em desktop e mobile.": {
    "pt-BR": "Ajustados os ícones CO-OP x2, x3 e x4 para aparecerem inteiros na tela de resultado, em desktop e mobile.",
    "en": "Adjusted CO-OP x2, x3 and x4 icons to display fully on desktop and mobile results.",
    "es": "Se ajustaron iconos CO-OP x2, x3 y x4 para mostrarse completos en resultados de escritorio y móvil."
  },
  "O grade F mantém sua aparência original independentemente do Stage Break, sem receber o filtro cinza.": {
    "pt-BR": "O grade F mantém sua aparência original independentemente do Stage Break, sem receber o filtro cinza.",
    "en": "Grade F retains its original appearance regardless of Stage Break, without a gray filter.",
    "es": "La calificación F conserva su aspecto original independientemente de Stage Break, sin filtro gris."
  },
  "Steps cooperativos nos canais originais": {
    "pt-BR": "Steps cooperativos nos canais originais",
    "en": "Cooperative charts in original channels",
    "es": "Charts cooperativos en los canales originales"
  },
  "Steps CO-OP aparecem e podem ser selecionados junto das demais dificuldades nos canais originais das músicas, sem precisar abrir o canal CO-OP.": {
    "pt-BR": "Steps CO-OP aparecem e podem ser selecionados junto das demais dificuldades nos canais originais das músicas, sem precisar abrir o canal CO-OP.",
    "en": "CO-OP charts appear alongside other difficulties in original song channels, without opening the CO-OP channel.",
    "es": "Los charts CO-OP aparecen junto a las demás dificultades en los canales originales, sin abrir el canal CO-OP."
  },
  "Mantidos o canal CO-OP exclusivo para steps cooperativos e os filtros de Difficulty Zone sem steps CO-OP.": {
    "pt-BR": "Mantidos o canal CO-OP exclusivo para steps cooperativos e os filtros de Difficulty Zone sem steps CO-OP.",
    "en": "The dedicated CO-OP channel and Difficulty Zone filters excluding CO-OP remain available.",
    "es": "Se mantienen el canal exclusivo CO-OP y los filtros Difficulty Zone sin charts CO-OP."
  },
  "Favoritos ao pressionar e segurar": {
    "pt-BR": "Favoritos ao pressionar e segurar",
    "en": "Press-and-hold favorites",
    "es": "Favoritos al mantener pulsado"
  },
  "Restaurado o gesto de pressionar e segurar nas músicas das pontas do carrossel, tanto com mouse quanto por toque.": {
    "pt-BR": "Restaurado o gesto de pressionar e segurar nas músicas das pontas do carrossel, tanto com mouse quanto por toque.",
    "en": "Restored press-and-hold on songs at carousel edges, with mouse and touch.",
    "es": "Se restauró mantener pulsado en canciones de los extremos del carrusel, con ratón y toque."
  },
  "Músicas sem banner também podem ser adicionadas e removidas dos favoritos pelo mesmo gesto, sem abrir a confirmação da partida.": {
    "pt-BR": "Músicas sem banner também podem ser adicionadas e removidas dos favoritos pelo mesmo gesto, sem abrir a confirmação da partida.",
    "en": "Songs without a banner can also be added to or removed from favorites using the same gesture, without opening game confirmation.",
    "es": "Las canciones sin banner también se añaden o eliminan de favoritos con el mismo gesto, sin abrir la confirmación."
  },
  "Retorno na seleção de canais": {
    "pt-BR": "Retorno na seleção de canais",
    "en": "Back navigation in channel selection",
    "es": "Volver en selección de canales"
  },
  "Na seleção principal de canais, os botões BACK ficam cinza e desativados, e os atalhos Q, E e Esc não retornam à seleção anterior de músicas.": {
    "pt-BR": "Na seleção principal de canais, os botões BACK ficam cinza e desativados, e os atalhos Q, E e Esc não retornam à seleção anterior de músicas.",
    "en": "On the main channel screen, BACK buttons are gray and disabled; Q, E and Esc do not return to previous song selection.",
    "es": "En la pantalla principal de canales, BACK está gris y desactivado; Q, E y Esc no vuelven a las canciones anteriores."
  },
  "A navegação e a confirmação de canais continuam disponíveis. O retorno permanece ativo dentro de SERIES ZONE e da seleção de níveis.": {
    "pt-BR": "A navegação e a confirmação de canais continuam disponíveis. O retorno permanece ativo dentro de SERIES ZONE e da seleção de níveis.",
    "en": "Channel navigation and confirmation remain available. Back stays active inside SERIES ZONE and level selection.",
    "es": "Siguen disponibles navegación y confirmación de canales. Volver continúa activo en SERIES ZONE y selección de niveles."
  },
  "Imagens dos canais em SERIES ZONE": {
    "pt-BR": "Imagens dos canais em SERIES ZONE",
    "en": "Channel images in SERIES ZONE",
    "es": "Imágenes de canales en SERIES ZONE"
  },
  "Corrigida a substituição dos ícones das séries pelo banner da última música selecionada.": {
    "pt-BR": "Corrigida a substituição dos ícones das séries pelo banner da última música selecionada.",
    "en": "Fixed series icons being replaced by the last selected song banner.",
    "es": "Se corrigió la sustitución de iconos de series por el banner de la última canción."
  },
  "O ícone próprio de cada canal tem prioridade sobre banners da biblioteca e sobre imagens de músicas, inclusive ao voltar da pontuação.": {
    "pt-BR": "O ícone próprio de cada canal tem prioridade sobre banners da biblioteca e sobre imagens de músicas, inclusive ao voltar da pontuação.",
    "en": "Each channel's own icon takes priority over library banners and song images, including after returning from results.",
    "es": "El icono propio del canal tiene prioridad sobre banners e imágenes de canciones, incluso al volver del resultado."
  },
  "Organização de SERIES ZONE": {
    "pt-BR": "Organização de SERIES ZONE",
    "en": "SERIES ZONE organization",
    "es": "Organización de SERIES ZONE"
  },
  "1ST~ZERO, NX~NXA, FIESTA~FIESTA2, PRIME, PRIME 2, XX, PHOENIX e PHOENIX 2 ficam dentro de SERIES ZONE, sem aparecer separados na lista principal de canais.": {
    "pt-BR": "1ST~ZERO, NX~NXA, FIESTA~FIESTA2, PRIME, PRIME 2, XX, PHOENIX e PHOENIX 2 ficam dentro de SERIES ZONE, sem aparecer separados na lista principal de canais.",
    "en": "1ST~ZERO, NX~NXA, FIESTA~FIESTA2, PRIME, PRIME 2, XX, PHOENIX and PHOENIX 2 are inside SERIES ZONE instead of separate main-channel entries.",
    "es": "1ST~ZERO, NX~NXA, FIESTA~FIESTA2, PRIME, PRIME 2, XX, PHOENIX y PHOENIX 2 quedan en SERIES ZONE en lugar de entradas separadas en los canales principales."
  },
  "Navegação por série antes de escolher a música, com retorno de músicas para séries e de séries para os canais principais.": {
    "pt-BR": "Navegação por série antes de escolher a música, com retorno de músicas para séries e de séries para os canais principais.",
    "en": "Choose a series before a song, with back navigation from songs to series and series to main channels.",
    "es": "Se elige serie antes de canción, con retorno de canciones a series y de series a canales principales."
  },
  "Mantidos o bloqueio das séries vazias, os favoritos e o retorno à mesma música e dificuldade após a pontuação, em desktop e mobile.": {
    "pt-BR": "Mantidos o bloqueio das séries vazias, os favoritos e o retorno à mesma música e dificuldade após a pontuação, em desktop e mobile.",
    "en": "Empty-series locks, favorites and return to the same song and difficulty after results are preserved on desktop and mobile.",
    "es": "Se conservan bloqueo de series vacías, favoritos y retorno a la misma canción y dificultad tras el resultado, en escritorio y móvil."
  },
  "Encerramento das notas do chart": {
    "pt-BR": "Encerramento das notas do chart",
    "en": "Chart note termination",
    "es": "Cierre de notas del chart"
  },
  "Corrigido o SyntaxError quando a última linha de notas termina diretamente com ponto e vírgula, sem quebra de linha intermediária.": {
    "pt-BR": "Corrigido o SyntaxError quando a última linha de notas termina diretamente com ponto e vírgula, sem quebra de linha intermediária.",
    "en": "Fixed SyntaxError when the final note row ends directly with a semicolon, without an intervening newline.",
    "es": "Se corrigió SyntaxError cuando la última fila termina directamente con punto y coma, sin salto de línea."
  },
  "Separadores de medidas na mesma linha também são aceitos, preservando a quantidade de linhas, os beats e os tempos dos holds.": {
    "pt-BR": "Separadores de medidas na mesma linha também são aceitos, preservando a quantidade de linhas, os beats e os tempos dos holds.",
    "en": "Same-line measure separators are accepted, preserving row counts, beats and hold times.",
    "es": "Se aceptan separadores de compás en la misma línea, conservando filas, beats y tiempos de holds."
  },
  "Verificados os arquivos locais de Tek -Club Copenhagen- e Hypnosis (SynthWulf Mix), incluindo seus charts Routine.": {
    "pt-BR": "Verificados os arquivos locais de Tek -Club Copenhagen- e Hypnosis (SynthWulf Mix), incluindo seus charts Routine.",
    "en": "Verified local Tek -Club Copenhagen- and Hypnosis (SynthWulf Mix) files, including Routine charts.",
    "es": "Se verificaron los archivos locales de Tek -Club Copenhagen- e Hypnosis (SynthWulf Mix), incluidos sus charts Routine."
  },
  "Leitura de notas compactadas": {
    "pt-BR": "Leitura de notas compactadas",
    "en": "Compressed note parsing",
    "es": "Lectura de notas comprimidas"
  },
  "Corrigido o SyntaxError ao carregar marcações Xsanity como {108}, {208} e {308}, presentes no arquivo local de Destr0yer e em outros charts.": {
    "pt-BR": "Corrigido o SyntaxError ao carregar marcações Xsanity como {108}, {208} e {308}, presentes no arquivo local de Destr0yer e em outros charts.",
    "en": "Fixed SyntaxError when loading Xsanity markers such as {108}, {208} and {308}, present in local Destr0yer and other charts.",
    "es": "Se corrigió SyntaxError al cargar marcas Xsanity como {108}, {208} y {308}, presentes en Destr0yer local y otros charts."
  },
  "Cada marcação compactada ocupa um único sensor e preserva o tipo de nota, os atributos e os tempos do chart.": {
    "pt-BR": "Cada marcação compactada ocupa um único sensor e preserva o tipo de nota, os atributos e os tempos do chart.",
    "en": "Each compressed marker occupies one sensor, preserving note type, attributes and chart timing.",
    "es": "Cada marca comprimida ocupa un sensor, conservando tipo de nota, atributos y tiempos del chart."
  },
  "Notas e holds com atributo fake são exibidos sem gerar julgamentos, misses ou pontuação, incluindo a flag fake do formato StepF2.": {
    "pt-BR": "Notas e holds com atributo fake são exibidos sem gerar julgamentos, misses ou pontuação, incluindo a flag fake do formato StepF2.",
    "en": "Fake notes and holds display without judgments, misses or score, including the StepF2 fake flag.",
    "es": "Las notas y holds fake se muestran sin juicios, misses ni puntuación, incluida la marca fake de StepF2."
  },
  "Visibilidade dos orbs CO-OP": {
    "pt-BR": "Visibilidade dos orbs CO-OP",
    "en": "CO-OP orb visibility",
    "es": "Visibilidad de orbs CO-OP"
  },
  "Corrigida a camada visual de Double que cobria os novos orbs de CO-OP na seleção de música.": {
    "pt-BR": "Corrigida a camada visual de Double que cobria os novos orbs de CO-OP na seleção de música.",
    "en": "Fixed the Double visual layer covering new CO-OP orbs in song selection.",
    "es": "Se corrigió la capa de Double que cubría los nuevos orbs CO-OP en selección de canciones."
  },
  "CO-OP ×2, ×3 e ×4 usam sua própria arte sem a camada verde dos modos individuais.": {
    "pt-BR": "CO-OP ×2, ×3 e ×4 usam sua própria arte sem a camada verde dos modos individuais.",
    "en": "CO-OP ×2, ×3 and ×4 use their own artwork without the individual modes' green layer.",
    "es": "CO-OP ×2, ×3 y ×4 usan arte propio sin la capa verde de los modos individuales."
  },
  "Verificadas as imagens correspondentes na seleção de música e na tela de pontuação, em desktop e mobile.": {
    "pt-BR": "Verificadas as imagens correspondentes na seleção de música e na tela de pontuação, em desktop e mobile.",
    "en": "Verified corresponding images in song selection and scores on desktop and mobile.",
    "es": "Se verificaron las imágenes en selección y puntuación, en escritorio y móvil."
  },
  "Ícones e orbs CO-OP": {
    "pt-BR": "Ícones e orbs CO-OP",
    "en": "CO-OP icons and orbs",
    "es": "Iconos y orbs CO-OP"
  },
  "Aplicados os novos orbs de CO-OP ×2, ×3 e ×4 na lista de dificuldades e na seleção de nível.": {
    "pt-BR": "Aplicados os novos orbs de CO-OP ×2, ×3 e ×4 na lista de dificuldades e na seleção de nível.",
    "en": "Applied new CO-OP ×2, ×3 and ×4 orbs in difficulty lists and level selection.",
    "es": "Se aplicaron los nuevos orbs CO-OP ×2, ×3 y ×4 en la lista de dificultades y selección de nivel."
  },
  "Confirmação e resultado usam o ícone CO-OP correspondente à quantidade de jogadores, sem sobreposição de textos sobre a arte.": {
    "pt-BR": "Confirmação e resultado usam o ícone CO-OP correspondente à quantidade de jogadores, sem sobreposição de textos sobre a arte.",
    "en": "Confirmation and results use the CO-OP icon for the number of players, without text over the artwork.",
    "es": "Confirmación y resultado usan el icono CO-OP correspondiente al número de jugadores, sin texto sobre el arte."
  },
  "Mantidos os rótulos de acessibilidade e a indicação de 2P, 3P ou 4P no orb selecionado, em desktop e mobile.": {
    "pt-BR": "Mantidos os rótulos de acessibilidade e a indicação de 2P, 3P ou 4P no orb selecionado, em desktop e mobile.",
    "en": "Accessibility labels and 2P, 3P or 4P indicators are preserved on selected orbs, on desktop and mobile.",
    "es": "Se conservan rótulos accesibles e indicación 2P, 3P o 4P en el orb seleccionado, en escritorio y móvil."
  },
  "Noteskin CO-OP": {
    "pt-BR": "Noteskin CO-OP",
    "en": "CO-OP noteskin",
    "es": "Noteskin CO-OP"
  },
  "CO-OP usa setas clássicas com centro de pés, receptores cinza e bordas brancas, seguindo a referência visual.": {
    "pt-BR": "CO-OP usa setas clássicas com centro de pés, receptores cinza e bordas brancas, seguindo a referência visual.",
    "en": "CO-OP uses classic arrows with a foot center, gray receptors and white borders, following the visual reference.",
    "es": "CO-OP usa flechas clásicas con centro de pies, receptores grises y bordes blancos, siguiendo la referencia."
  },
  "Notas e holds identificam P1 em vermelho, P2 em azul, P3 em amarelo e P4 em verde, preservando o contorno branco e as animações.": {
    "pt-BR": "Notas e holds identificam P1 em vermelho, P2 em azul, P3 em amarelo e P4 em verde, preservando o contorno branco e as animações.",
    "en": "Notes and holds identify P1 in red, P2 in blue, P3 in yellow and P4 in green, retaining white outlines and animations.",
    "es": "Notas y holds identifican P1 en rojo, P2 en azul, P3 en amarillo y P4 en verde, conservando contorno blanco y animaciones."
  },
  "A base FIESTA é aplicada automaticamente no CO-OP e indicada na confirmação e na gameplay. A coloração permanece correta com Vanish.": {
    "pt-BR": "A base FIESTA é aplicada automaticamente no CO-OP e indicada na confirmação e na gameplay. A coloração permanece correta com Vanish.",
    "en": "The FIESTA base applies automatically in CO-OP and is indicated in confirmation and gameplay. Coloring stays correct with Vanish.",
    "es": "La base FIESTA se aplica automáticamente en CO-OP y se indica en confirmación y partida. El color sigue correcto con Vanish."
  },
  "Catálogo completo de CO-OP / Routine": {
    "pt-BR": "Catálogo completo de CO-OP / Routine",
    "en": "Complete CO-OP / Routine catalog",
    "es": "Catálogo completo de CO-OP / Routine"
  },
  "Canal CO-OP preenchido a partir das marcações dos charts de toda a biblioteca, incluindo músicas ausentes da lista original do canal, como Super Fantasy.": {
    "pt-BR": "Canal CO-OP preenchido a partir das marcações dos charts de toda a biblioteca, incluindo músicas ausentes da lista original do canal, como Super Fantasy.",
    "en": "CO-OP channel populated from chart markers throughout the library, including songs absent from the original channel list, such as Super Fantasy.",
    "es": "Canal CO-OP poblado desde las marcas de charts de toda la biblioteca, incluidas canciones ausentes de la lista original como Super Fantasy."
  },
  "Incluído índice verificado de 229 músicas cooperativas, com Passacaglia para três jogadores e Super Fantasy para quatro jogadores, sem depender de visitas prévias a outros canais.": {
    "pt-BR": "Incluído índice verificado de 229 músicas cooperativas, com Passacaglia para três jogadores e Super Fantasy para quatro jogadores, sem depender de visitas prévias a outros canais.",
    "en": "Included a verified index of 229 cooperative songs, with three-player Passacaglia and four-player Super Fantasy, without prior visits to other channels.",
    "es": "Se incluyó un índice verificado de 229 canciones cooperativas, con Passacaglia para tres y Super Fantasy para cuatro jugadores, sin visitar otros canales."
  },
  "Bibliotecas locais e arquivos novos são verificados ao abrir os canais; arquivos indisponíveis continuam sem bloquear os charts válidos.": {
    "pt-BR": "Bibliotecas locais e arquivos novos são verificados ao abrir os canais; arquivos indisponíveis continuam sem bloquear os charts válidos.",
    "en": "Local libraries and new files are checked when opening channels; unavailable files do not block valid charts.",
    "es": "Las bibliotecas locales y archivos nuevos se comprueban al abrir canales; los no disponibles no bloquean charts válidos."
  },
  "Scripts da seleção versionados para carregar esta correção sem reutilizar suas cópias antigas em cache.": {
    "pt-BR": "Scripts da seleção versionados para carregar esta correção sem reutilizar suas cópias antigas em cache.",
    "en": "Selection scripts versioned to load this fix without reusing old cached copies.",
    "es": "Scripts de selección versionados para cargar la corrección sin reutilizar copias antiguas en caché."
  },
  "Carregamento do canal CO-OP": {
    "pt-BR": "Carregamento do canal CO-OP",
    "en": "CO-OP channel loading",
    "es": "Carga del canal CO-OP"
  },
  "Arquivos SSC ausentes ou indisponíveis não impedem mais a exibição dos outros charts válidos no canal CO-OP.": {
    "pt-BR": "Arquivos SSC ausentes ou indisponíveis não impedem mais a exibição dos outros charts válidos no canal CO-OP.",
    "en": "Missing or unavailable SSC files no longer prevent other valid CO-OP charts from appearing.",
    "es": "Los archivos SSC ausentes o no disponibles ya no impiden mostrar otros charts CO-OP válidos."
  },
  "Falhas de download podem ser consultadas novamente ao reabrir o canal, sem tratá-lo como vazio nem bloquear a entrada indevidamente.": {
    "pt-BR": "Falhas de download podem ser consultadas novamente ao reabrir o canal, sem tratá-lo como vazio nem bloquear a entrada indevidamente.",
    "en": "Download failures can be retried when reopening the channel without treating it as empty or incorrectly blocking entry.",
    "es": "Los fallos de descarga se reintentan al reabrir el canal sin considerarlo vacío ni bloquear la entrada indebidamente."
  },
  "CO-OP / Routine": {
    "pt-BR": "CO-OP / Routine",
    "en": "CO-OP / Routine",
    "es": "CO-OP / Routine"
  },
  "Charts CO-OP identificados pelas notas de participantes do StepF2 ou pelo tipo Routine; nível 99 sozinho permanece Double.": {
    "pt-BR": "Charts CO-OP identificados pelas notas de participantes do StepF2 ou pelo tipo Routine; nível 99 sozinho permanece Double.",
    "en": "CO-OP charts identified by StepF2 participant notes or Routine type; level 99 alone remains Double.",
    "es": "Charts CO-OP identificados por notas de participantes StepF2 o tipo Routine; el nivel 99 por sí solo sigue siendo Double."
  },
  "Canal CO-OP filtra os charts cooperativos, recebe os identificados na navegação e preserva a seleção após o resultado. Difficulty Zone Double exclui os charts CO-OP.": {
    "pt-BR": "Canal CO-OP filtra os charts cooperativos, recebe os identificados na navegação e preserva a seleção após o resultado. Difficulty Zone Double exclui os charts CO-OP.",
    "en": "CO-OP channel filters cooperative charts, gains those found during navigation and preserves selection after results. Difficulty Zone Double excludes CO-OP.",
    "es": "El canal CO-OP filtra charts cooperativos, incorpora los identificados al navegar y conserva la selección tras el resultado. Difficulty Zone Double excluye CO-OP."
  },
  "Quantidade de jogadores exibida na seleção e no resultado, com legenda e cores próprias nas notas e nos holds de cada participante.": {
    "pt-BR": "Quantidade de jogadores exibida na seleção e no resultado, com legenda e cores próprias nas notas e nos holds de cada participante.",
    "en": "Player count shown in selection and results, with dedicated labels and colors in each participant's notes and holds.",
    "es": "Cantidad de jugadores mostrada en selección y resultado, con leyendas y colores propios en notas y holds de cada participante."
  },
  "Controles de teclado próprios e configuráveis para até quatro participantes, com sensores, vida e pontuação compartilhados. No touch, os participantes compartilham os sensores do modo.": {
    "pt-BR": "Controles de teclado próprios e configuráveis para até quatro participantes, com sensores, vida e pontuação compartilhados. No touch, os participantes compartilham os sensores do modo.",
    "en": "Dedicated configurable keyboard controls for up to four participants, with shared sensors, life and score. Touch participants share the mode's sensors.",
    "es": "Controles de teclado propios configurables para hasta cuatro participantes, con sensores, vida y puntuación compartidos. En táctil se comparten los sensores del modo."
  },
  "Charts Double nível 99": {
    "pt-BR": "Charts Double nível 99",
    "en": "Level 99 Double charts",
    "es": "Charts Double de nivel 99"
  },
  "Corrigido o erro constructHoldExtensible ao iniciar charts com notas CO-OP do StepF2, comuns em Double nível 99.": {
    "pt-BR": "Corrigido o erro constructHoldExtensible ao iniciar charts com notas CO-OP do StepF2, comuns em Double nível 99.",
    "en": "Fixed constructHoldExtensible errors when starting charts with StepF2 CO-OP notes, common in level 99 Double.",
    "es": "Se corrigió constructHoldExtensible al iniciar charts con notas CO-OP StepF2, habituales en Double nivel 99."
  },
  "Símbolos X/Y/Z e x/y/z são lidos como notas e inícios de hold na partida local, preservando as colunas e os tempos do chart.": {
    "pt-BR": "Símbolos X/Y/Z e x/y/z são lidos como notas e inícios de hold na partida local, preservando as colunas e os tempos do chart.",
    "en": "X/Y/Z and x/y/z symbols are parsed as notes and hold starts locally, preserving chart columns and timing.",
    "es": "Los símbolos X/Y/Z y x/y/z se leen como notas e inicios de hold en local, conservando columnas y tiempos."
  },
  "Finais de hold sem início são ignorados com diagnóstico no console; finais duplicados não reconstroem um hold já encerrado.": {
    "pt-BR": "Finais de hold sem início são ignorados com diagnóstico no console; finais duplicados não reconstroem um hold já encerrado.",
    "en": "Hold ends without starts are ignored with console diagnostics; duplicate ends do not rebuild an already finished hold.",
    "es": "Los finales sin inicio se ignoran con diagnóstico en consola; finales duplicados no reconstruyen un hold terminado."
  },
  "Ícones da gameplay": {
    "pt-BR": "Ícones da gameplay",
    "en": "Gameplay icons",
    "es": "Iconos de la partida"
  },
  "Noteskin, velocidade, BGA e demais modificadores ficam em coluna abaixo do STAGE, à esquerda, no desktop e no mobile.": {
    "pt-BR": "Noteskin, velocidade, BGA e demais modificadores ficam em coluna abaixo do STAGE, à esquerda, no desktop e no mobile.",
    "en": "Noteskin, speed, BGA and other modifiers form a column below STAGE on the left, on desktop and mobile.",
    "es": "Noteskin, velocidad, BGA y otros modificadores forman una columna bajo STAGE a la izquierda, en escritorio y móvil."
  },
  "Ícone de teclado ou touchpad posicionado ao lado do botão de pausa, no canto superior direito.": {
    "pt-BR": "Ícone de teclado ou touchpad posicionado ao lado do botão de pausa, no canto superior direito.",
    "en": "Keyboard or touchpad icon placed beside pause in the top-right corner.",
    "es": "Icono de teclado o touchpad junto a pausa en la esquina superior derecha."
  },
  "Distribuição adaptada a telas pequenas e a vários modificadores, com espaço reservado para os sensores, a barra de vida e os controles de toque.": {
    "pt-BR": "Distribuição adaptada a telas pequenas e a vários modificadores, com espaço reservado para os sensores, a barra de vida e os controles de toque.",
    "en": "Layout adapts to small screens and multiple modifiers, reserving space for sensors, life bar and touch controls.",
    "es": "La distribución se adapta a pantallas pequeñas y varios modificadores, reservando espacio para sensores, vida y controles táctiles."
  },
  "Áudio da pontuação": {
    "pt-BR": "Áudio da pontuação",
    "en": "Score audio",
    "es": "Audio de puntuación"
  },
  "_RESULT_GRADE.mp3 toca uma única vez por resultado, sem loop nem reinício ao voltar à aba.": {
    "pt-BR": "_RESULT_GRADE.mp3 toca uma única vez por resultado, sem loop nem reinício ao voltar à aba.",
    "en": "_RESULT_GRADE.mp3 plays once per result, without looping or restarting when returning to the tab.",
    "es": "_RESULT_GRADE.mp3 suena una vez por resultado, sin repetirse ni reiniciar al volver a la pestaña."
  },
  "Perfis do touchpad": {
    "pt-BR": "Perfis do touchpad",
    "en": "Touchpad profiles",
    "es": "Perfiles de touchpad"
  },
  "Perfis independentes para SINGLE, DOUBLE e HALFDOUBLE, selecionados automaticamente pelo modo da música.": {
    "pt-BR": "Perfis independentes para SINGLE, DOUBLE e HALFDOUBLE, selecionados automaticamente pelo modo da música.",
    "en": "Independent SINGLE, DOUBLE and HALFDOUBLE profiles selected automatically by the song mode.",
    "es": "Perfiles independientes SINGLE, DOUBLE y HALFDOUBLE, seleccionados automáticamente por el modo de canción."
  },
  "Cada perfil guarda seus ajustes em retrato e paisagem; salvar ou restaurar um perfil não altera os outros.": {
    "pt-BR": "Cada perfil guarda seus ajustes em retrato e paisagem; salvar ou restaurar um perfil não altera os outros.",
    "en": "Each profile stores portrait and landscape settings; saving or resetting one does not change others.",
    "es": "Cada perfil guarda ajustes verticales y horizontales; guardar o restaurar uno no cambia los demás."
  },
  "Configurações antigas compartilhadas são preservadas e usadas como ponto inicial de Single e Double. O perfil Half Double existente é mantido.": {
    "pt-BR": "Configurações antigas compartilhadas são preservadas e usadas como ponto inicial de Single e Double. O perfil Half Double existente é mantido.",
    "en": "Old shared settings are preserved as a starting point for Single and Double. Existing Half Double profiles are retained.",
    "es": "Los ajustes compartidos antiguos se conservan como punto inicial de Single y Double. Se mantiene el perfil Half Double existente."
  },
  "Configuração Half Double": {
    "pt-BR": "Configuração Half Double",
    "en": "Half Double configuration",
    "es": "Configuración de Half Double"
  },
  "Half Double usa somente os seis sensores centrais: centro e setas internas de cada lado, com leitura das seis colunas do chart.": {
    "pt-BR": "Half Double usa somente os seis sensores centrais: centro e setas internas de cada lado, com leitura das seis colunas do chart.",
    "en": "Half Double uses only the six central sensors: center and inner arrows on each side, reading all six chart columns.",
    "es": "Half Double usa solo seis sensores centrales: centro y flechas interiores de cada lado, leyendo las seis columnas del chart."
  },
  "Teclado ignora os quatro sensores externos; touchpad mostra três botões por lado, com enquadramento e barra de vida ajustados ao modo.": {
    "pt-BR": "Teclado ignora os quatro sensores externos; touchpad mostra três botões por lado, com enquadramento e barra de vida ajustados ao modo.",
    "en": "Keyboard ignores four outer sensors; touchpad shows three buttons per side, with framing and life bar adjusted to the mode.",
    "es": "El teclado ignora los cuatro sensores externos; touchpad muestra tres botones por lado, con encuadre y barra de vida adaptados."
  },
  "Posição, tamanho, transparência e ajustes do campo de Half Double são salvos separadamente dos outros modos, em retrato e paisagem.": {
    "pt-BR": "Posição, tamanho, transparência e ajustes do campo de Half Double são salvos separadamente dos outros modos, em retrato e paisagem.",
    "en": "Half Double position, size, opacity and field settings are saved separately from other modes, in portrait and landscape.",
    "es": "Posición, tamaño, opacidad y campo de Half Double se guardan separados de los demás modos, en vertical y horizontal."
  },
  "Efeito _RESULT_GRADE.mp3 acompanha a contagem dos números no resultado e para ao concluir, compartilhar ou sair da tela.": {
    "pt-BR": "Efeito _RESULT_GRADE.mp3 acompanha a contagem dos números no resultado e para ao concluir, compartilhar ou sair da tela.",
    "en": "_RESULT_GRADE.mp3 accompanies result counting and stops when counting finishes, sharing or leaving the screen.",
    "es": "_RESULT_GRADE.mp3 acompaña la cuenta y se detiene al terminar, compartir o salir de la pantalla."
  },
  "Bloqueio dos níveis vazios": {
    "pt-BR": "Bloqueio dos níveis vazios",
    "en": "Empty level locking",
    "es": "Bloqueo de niveles vacíos"
  },
  "Níveis sem músicas no Difficulty Zone exibem cadeado vermelho e não permitem entrada por clique, toque ou teclado.": {
    "pt-BR": "Níveis sem músicas no Difficulty Zone exibem cadeado vermelho e não permitem entrada por clique, toque ou teclado.",
    "en": "Difficulty Zone levels without songs show a red padlock and block mouse, touch and keyboard entry.",
    "es": "Los niveles sin canciones de Difficulty Zone muestran candado rojo y bloquean entrada con ratón, toque o teclado."
  },
  "Disponibilidade verificada para Single, Double, Half Double e 27+, com consultas compartilhadas para evitar downloads repetidos.": {
    "pt-BR": "Disponibilidade verificada para Single, Double, Half Double e 27+, com consultas compartilhadas para evitar downloads repetidos.",
    "en": "Availability checked for Single, Double, Half Double and 27+, with shared requests to avoid repeated downloads.",
    "es": "Disponibilidad comprobada para Single, Double, Half Double y 27+, con consultas compartidas para evitar descargas repetidas."
  },
  "Falhas na consulta mantêm o nível bloqueado e permitem tentar novamente sem abrir uma lista vazia.": {
    "pt-BR": "Falhas na consulta mantêm o nível bloqueado e permitem tentar novamente sem abrir uma lista vazia.",
    "en": "Failed checks keep the level locked and allow retrying without opening an empty list.",
    "es": "Los fallos mantienen el nivel bloqueado y permiten reintentar sin abrir una lista vacía."
  },
  "Retorno do Difficulty Zone": {
    "pt-BR": "Retorno do Difficulty Zone",
    "en": "Return from Difficulty Zone",
    "es": "Retorno de Difficulty Zone"
  },
  "Após o resultado, Difficulty Zone volta à lista de músicas no mesmo modo, nível e música da partida, preservando o chart escolhido.": {
    "pt-BR": "Após o resultado, Difficulty Zone volta à lista de músicas no mesmo modo, nível e música da partida, preservando o chart escolhido.",
    "en": "After results, Difficulty Zone returns to songs in the same mode, level and song, preserving the chosen chart.",
    "es": "Tras el resultado, Difficulty Zone vuelve a las canciones en el mismo modo, nivel y canción, conservando el chart elegido."
  },
  "Restauração aguarda o carregamento da seleção antes de sair do resultado, incluindo Single, Double, Half Double e níveis 27+.": {
    "pt-BR": "Restauração aguarda o carregamento da seleção antes de sair do resultado, incluindo Single, Double, Half Double e níveis 27+.",
    "en": "Restoration waits for selection loading before leaving results, including Single, Double, Half Double and 27+.",
    "es": "La restauración espera la carga de selección antes de salir del resultado, incluidos Single, Double, Half Double y 27+."
  },
  "Half Double": {
    "pt-BR": "Half Double",
    "en": "Half Double",
    "es": "Half Double"
  },
  "Tela de resultado Half Double usa bg_hdouble.png em desktop e mobile, com identificação independente de Double.": {
    "pt-BR": "Tela de resultado Half Double usa bg_hdouble.png em desktop e mobile, com identificação independente de Double.",
    "en": "Half Double results use bg_hdouble.png on desktop and mobile, with identification independent of Double.",
    "es": "El resultado Half Double usa bg_hdouble.png en escritorio y móvil, con identificación independiente de Double."
  },
  "Canal H. Double usa bg_hdouble.png nos níveis, incluindo a confirmação da partida.": {
    "pt-BR": "Canal H. Double usa bg_hdouble.png nos níveis, incluindo a confirmação da partida.",
    "en": "H. Double channel uses bg_hdouble.png in levels, including game confirmation.",
    "es": "El canal H. Double usa bg_hdouble.png en niveles, incluida la confirmación de partida."
  },
  "Dificuldades Half Double usam Circle_H_Double_Diff_Eval.png na seleção de músicas e na seleção de nível.": {
    "pt-BR": "Dificuldades Half Double usam Circle_H_Double_Diff_Eval.png na seleção de músicas e na seleção de nível.",
    "en": "Half Double difficulties use Circle_H_Double_Diff_Eval.png in song and level selection.",
    "es": "Las dificultades Half Double usan Circle_H_Double_Diff_Eval.png en selección de canciones y niveles."
  },
  "Carrossel e canais": {
    "pt-BR": "Carrossel e canais",
    "en": "Carousel and channels",
    "es": "Carrusel y canales"
  },
  "Troca rápida de músicas mantém o carrossel centralizado, com uma única animação por seleção e sem ativar cópias das capas nas extremidades.": {
    "pt-BR": "Troca rápida de músicas mantém o carrossel centralizado, com uma única animação por seleção e sem ativar cópias das capas nas extremidades.",
    "en": "Fast song changes keep the carousel centered with one animation per selection, without activating duplicate edge covers.",
    "es": "Cambios rápidos mantienen el carrusel centrado con una animación por selección, sin activar copias de portadas en extremos."
  },
  "Carregamentos anteriores são cancelados ao mudar de música, evitando downloads e prévias de áudio fora da seleção atual.": {
    "pt-BR": "Carregamentos anteriores são cancelados ao mudar de música, evitando downloads e prévias de áudio fora da seleção atual.",
    "en": "Previous loads are canceled on song changes, avoiding downloads and previews outside the current selection.",
    "es": "Las cargas anteriores se cancelan al cambiar canción, evitando descargas y vistas previas fuera de la selección actual."
  },
  "Swipe aguarda o fim do gesto; o carregamento do chart não reposiciona o carrossel durante o toque.": {
    "pt-BR": "Swipe aguarda o fim do gesto; o carregamento do chart não reposiciona o carrossel durante o toque.",
    "en": "Swipe waits for the gesture to finish; chart loading does not reposition the carousel during touch.",
    "es": "Swipe espera a terminar el gesto; cargar el chart no recoloca el carrusel durante el toque."
  },
  "Canais sem músicas exibem cadeado vermelho e ficam bloqueados para clique, toque e teclado, incluindo favoritos vazios.": {
    "pt-BR": "Canais sem músicas exibem cadeado vermelho e ficam bloqueados para clique, toque e teclado, incluindo favoritos vazios.",
    "en": "Empty channels show a red padlock and block mouse, touch and keyboard, including empty favorites.",
    "es": "Los canales vacíos muestran candado rojo y bloquean ratón, toque y teclado, incluidos favoritos vacíos."
  },
  "Ao remover o último favorito, o jogo volta aos canais e bloqueia os favoritos até receberem outra música.": {
    "pt-BR": "Ao remover o último favorito, o jogo volta aos canais e bloqueia os favoritos até receberem outra música.",
    "en": "Removing the last favorite returns to channels and locks favorites until another song is added.",
    "es": "Quitar el último favorito vuelve a canales y bloquea favoritos hasta añadir otra canción."
  },
  "Atualizações do webapp": {
    "pt-BR": "Atualizações do webapp",
    "en": "Webapp updates",
    "es": "Actualizaciones de la aplicación web"
  },
  "Toast Phoenix avisa sobre novas versões nos menus de canais, músicas e níveis, com verificação a cada minuto e ao voltar ao aplicativo.": {
    "pt-BR": "Toast Phoenix avisa sobre novas versões nos menus de canais, músicas e níveis, com verificação a cada minuto e ao voltar ao aplicativo.",
    "en": "A Phoenix toast announces new versions in channel, song and level menus, checking every minute and on returning to the app.",
    "es": "Un aviso Phoenix anuncia versiones nuevas en menús de canales, canciones y niveles, comprobando cada minuto y al volver a la aplicación."
  },
  "Atualizar agora baixa os arquivos e reinicia o jogo, preservando recordes, histórico e preferências. Agora não recolhe o aviso para um botão discreto.": {
    "pt-BR": "Atualizar agora baixa os arquivos e reinicia o jogo, preservando recordes, histórico e preferências. Agora não recolhe o aviso para um botão discreto.",
    "en": "Update Now downloads files and restarts the game, keeping records, history and preferences. Not Now collapses the notice to a small button.",
    "es": "Actualizar ahora descarga archivos y reinicia, conservando récords, historial y preferencias. Ahora no recoge el aviso en un botón discreto."
  },
  "Versão da tela inicial identifica a versão em uso, sem confundir com a atualização disponível.": {
    "pt-BR": "Versão da tela inicial identifica a versão em uso, sem confundir com a atualização disponível.",
    "en": "Opening screen version identifies the running build, avoiding confusion with available updates.",
    "es": "La versión inicial identifica la versión en uso, sin confundirla con la actualización disponible."
  },
  "Avisos ocultos na abertura, resultados e gameplay; falhas de atualização permitem tentar novamente.": {
    "pt-BR": "Avisos ocultos na abertura, resultados e gameplay; falhas de atualização permitem tentar novamente.",
    "en": "Notices hidden in opening, results and gameplay; update failures allow retrying.",
    "es": "Avisos ocultos en apertura, resultados y partida; los fallos permiten reintentar."
  },
  "Carregamento de áudio": {
    "pt-BR": "Carregamento de áudio",
    "en": "Audio loading",
    "es": "Carga de audio"
  },
  "Gameplay usa o mesmo contexto para decodificar e reproduzir a música, com tratamento de falhas de formato.": {
    "pt-BR": "Gameplay usa o mesmo contexto para decodificar e reproduzir a música, com tratamento de falhas de formato.",
    "en": "Gameplay uses the same context to decode and play songs, handling format failures.",
    "es": "La partida usa el mismo contexto para decodificar y reproducir canciones, gestionando fallos de formato."
  },
  "Download de áudio com nova tentativa automática para falhas temporárias de conexão ou do servidor.": {
    "pt-BR": "Download de áudio com nova tentativa automática para falhas temporárias de conexão ou do servidor.",
    "en": "Audio downloads automatically retry temporary connection or server failures.",
    "es": "La descarga de audio reintenta automáticamente fallos temporales de conexión o servidor."
  },
  "Mensagens específicas para arquivo ausente, resposta inválida e problemas de conexão, com botões para tentar novamente ou escolher outra música.": {
    "pt-BR": "Mensagens específicas para arquivo ausente, resposta inválida e problemas de conexão, com botões para tentar novamente ou escolher outra música.",
    "en": "Specific messages for missing files, invalid responses and connection problems, with retry and choose-another-song buttons.",
    "es": "Mensajes específicos para archivos ausentes, respuestas no válidas y problemas de conexión, con botones de reintentar o elegir otra canción."
  },
  "Command Window": {
    "pt-BR": "Command Window",
    "en": "Command Window",
    "es": "Command Window"
  },
  "DISPLAY · VANISH: as notas desaparecem ao cruzar o meio da tela em direção aos sensores.": {
    "pt-BR": "DISPLAY · VANISH: as notas desaparecem ao cruzar o meio da tela em direção aos sensores.",
    "en": "DISPLAY → VANISH: notes disappear when crossing the middle of the screen toward the sensors.",
    "es": "DISPLAY → VANISH: las notas desaparecen al cruzar el centro de la pantalla hacia los sensores."
  },
  "DISPLAY · FD: torna a zona de sensores invisível.": {
    "pt-BR": "DISPLAY · FD: torna a zona de sensores invisível.",
    "en": "DISPLAY → FD: makes the sensor area invisible.",
    "es": "DISPLAY → FD: hace invisible la zona de sensores."
  },
  "DISPLAY · RANDOM NOTE: sorteia uma noteskin a cada partida, preservando o tema escolhido manualmente.": {
    "pt-BR": "DISPLAY · RANDOM NOTE: sorteia uma noteskin a cada partida, preservando o tema escolhido manualmente.",
    "en": "DISPLAY → RANDOM NOTE: draws a noteskin each game while preserving the manually selected theme.",
    "es": "DISPLAY → RANDOM NOTE: sortea una noteskin por partida, conservando el tema elegido manualmente."
  },
  "JUDGE · HJ: ativa o julgamento difícil, com margem de acerto 25% menor.": {
    "pt-BR": "JUDGE · HJ: ativa o julgamento difícil, com margem de acerto 25% menor.",
    "en": "JUDGE → HJ: enables hard judgment, with a 25% smaller hit window.",
    "es": "JUDGE → HJ: activa el juicio difícil, con margen de acierto un 25 % menor."
  },
  "Opções ON/OFF salvas no dispositivo e disponíveis no desktop e mobile. RESET restaura os padrões.": {
    "pt-BR": "Opções ON/OFF salvas no dispositivo e disponíveis no desktop e mobile. RESET restaura os padrões.",
    "en": "ON/OFF options saved on device and available on desktop and mobile. RESET restores defaults.",
    "es": "Opciones ON/OFF guardadas en el dispositivo y disponibles en escritorio y móvil. RESET restaura valores predeterminados."
  },
  "Tela e orientação": {
    "pt-BR": "Tela e orientação",
    "en": "Screen and orientation",
    "es": "Pantalla y orientación"
  },
  "Zoom por pinça, duplo toque e atalhos bloqueado nos menus e na gameplay, preservando os toques simultâneos do touchpad.": {
    "pt-BR": "Zoom por pinça, duplo toque e atalhos bloqueado nos menus e na gameplay, preservando os toques simultâneos do touchpad.",
    "en": "Pinch, double-tap and shortcut zoom blocked in menus and gameplay, preserving simultaneous touchpad input.",
    "es": "Zoom por pellizco, doble toque y atajos bloqueado en menús y partida, conservando toques simultáneos del touchpad."
  },
  "Configurações com Sensor, Vertical e Horizontal; a preferência também se aplica à gameplay.": {
    "pt-BR": "Configurações com Sensor, Vertical e Horizontal; a preferência também se aplica à gameplay.",
    "en": "Settings offer Sensor, Portrait and Landscape; the preference also applies during gameplay.",
    "es": "Configuración ofrece Sensor, Vertical y Horizontal; la preferencia se aplica también a la partida."
  },
  "Removida a trava em retrato do webapp para permitir rotação automática.": {
    "pt-BR": "Removida a trava em retrato do webapp para permitir rotação automática.",
    "en": "Removed the webapp's portrait lock to allow automatic rotation.",
    "es": "Se eliminó el bloqueo vertical de la aplicación para permitir la rotación automática."
  },
  "Blocos de Vanish, FD, HJ e Random Note visíveis na seleção de música, seleção de nível e gameplay quando ativados.": {
    "pt-BR": "Blocos de Vanish, FD, HJ e Random Note visíveis na seleção de música, seleção de nível e gameplay quando ativados.",
    "en": "Vanish, FD, HJ and Random Note blocks appear in song selection, level selection and gameplay when enabled.",
    "es": "Los bloques Vanish, FD, HJ y Random Note aparecen en selección de canciones, niveles y partida al activarse."
  },
  "Textos do Command Window com quebra de linha e blocos ajustados para várias opções ativas.": {
    "pt-BR": "Textos do Command Window com quebra de linha e blocos ajustados para várias opções ativas.",
    "en": "Command Window text wraps and blocks accommodate multiple active options.",
    "es": "El texto de Command Window se ajusta en líneas y los bloques admiten varias opciones activas."
  },
  "Gameplay": {
    "pt-BR": "Gameplay",
    "en": "Gameplay",
    "es": "Partida"
  },
  "Opção de FPS nas configurações: contador discreto com duas casas decimais no canto inferior esquerdo durante a gameplay.": {
    "pt-BR": "Opção de FPS nas configurações: contador discreto com duas casas decimais no canto inferior esquerdo durante a gameplay.",
    "en": "FPS setting: a small counter with two decimal places in the bottom-left corner during gameplay.",
    "es": "Opción FPS: contador discreto con dos decimales en la esquina inferior izquierda durante la partida."
  },
  "Ajuste de altura da barra de vida e dos sensores por toda a tela, sem a trava abaixo dos indicadores.": {
    "pt-BR": "Ajuste de altura da barra de vida e dos sensores por toda a tela, sem a trava abaixo dos indicadores.",
    "en": "Life bar and sensor height can be adjusted across the full screen, without being locked below indicators.",
    "es": "La altura de vida y sensores se ajusta por toda la pantalla, sin bloqueo bajo los indicadores."
  },
  "BGA DARK exibe o banner da música com uma camada preta de 75%, mantendo o brilho das setas.": {
    "pt-BR": "BGA DARK exibe o banner da música com uma camada preta de 75%, mantendo o brilho das setas.",
    "en": "BGA DARK shows the song banner under a 75% black layer, retaining arrow brightness.",
    "es": "BGA DARK muestra el banner bajo una capa negra del 75 %, manteniendo el brillo de las flechas."
  },
  "Restaurados os shaders dos sensores e do fundo, corrigindo erros de carregamento e renderização.": {
    "pt-BR": "Restaurados os shaders dos sensores e do fundo, corrigindo erros de carregamento e renderização.",
    "en": "Restored sensor and background shaders, fixing loading and rendering errors.",
    "es": "Se restauraron los shaders de sensores y fondo, corrigiendo errores de carga y renderizado."
  },
  "Corrigido o quadrado preto no efeito de acerto.": {
    "pt-BR": "Corrigido o quadrado preto no efeito de acerto.",
    "en": "Fixed the black square in the hit effect.",
    "es": "Se corrigió el cuadrado negro del efecto de acierto."
  },
  "Atalhos de atualização bloqueados durante a partida; tentativas de sair ou recarregar pelo navegador solicitam confirmação.": {
    "pt-BR": "Atalhos de atualização bloqueados durante a partida; tentativas de sair ou recarregar pelo navegador solicitam confirmação.",
    "en": "Update shortcuts blocked during gameplay; browser attempts to leave or reload require confirmation.",
    "es": "Atajos de actualización bloqueados en partida; salir o recargar desde el navegador pide confirmación."
  },
  "Pontuação e interface": {
    "pt-BR": "Pontuação e interface",
    "en": "Scores and interface",
    "es": "Puntuación e interfaz"
  },
  "Favoritar ou desfavoritar não reinicia o carrossel nem troca a música selecionada; removendo a faixa atual dos favoritos, a seleção segue para a vizinha.": {
    "pt-BR": "Favoritar ou desfavoritar não reinicia o carrossel nem troca a música selecionada; removendo a faixa atual dos favoritos, a seleção segue para a vizinha.",
    "en": "Adding or removing favorites does not restart the carousel or change selection; removing the current favorite selects its neighbor.",
    "es": "Añadir o quitar favoritos no reinicia el carrusel ni cambia la selección; quitar el favorito actual selecciona el vecino."
  },
  "Crédito Developed by Daniel Neitzel exibido abaixo da versão na tela inicial.": {
    "pt-BR": "Crédito Developed by Daniel Neitzel exibido abaixo da versão na tela inicial.",
    "en": "Developed by Daniel Neitzel credit displayed below the opening screen version.",
    "es": "Crédito Desarrollado por Daniel Neitzel mostrado bajo la versión inicial."
  },
  "Tela inicial identificada como PIUWEB PHOENIX 2, com a versão atual no lugar de SINGLE PLAYER.": {
    "pt-BR": "Tela inicial identificada como PIUWEB PHOENIX 2, com a versão atual no lugar de SINGLE PLAYER.",
    "en": "Opening screen identified as PIUWEB PHOENIX 2, with current version replacing SINGLE PLAYER.",
    "es": "Pantalla inicial identificada como PIUWEB PHOENIX 2, con versión actual en lugar de SINGLE PLAYER."
  },
  "Grade e plate entram da esquerda para a direita na horizontal e da direita para a esquerda na vertical, em qualquer aparelho.": {
    "pt-BR": "Grade e plate entram da esquerda para a direita na horizontal e da direita para a esquerda na vertical, em qualquer aparelho.",
    "en": "Grade and plate enter left-to-right in landscape and right-to-left in portrait on any device.",
    "es": "Calificación y plate entran de izquierda a derecha en horizontal y de derecha a izquierda en vertical en cualquier dispositivo."
  },
  "Banners dos canais carregados dos arquivos locais do projeto.": {
    "pt-BR": "Banners dos canais carregados dos arquivos locais do projeto.",
    "en": "Channel banners loaded from local project files.",
    "es": "Banners de canales cargados desde archivos locales del proyecto."
  },
  "Ícones mobile derivados do favicon, incluindo o ícone para iPhone e iPad.": {
    "pt-BR": "Ícones mobile derivados do favicon, incluindo o ícone para iPhone e iPad.",
    "en": "Mobile icons derived from the favicon, including iPhone and iPad icons.",
    "es": "Iconos móviles derivados del favicon, incluido el icono para iPhone e iPad."
  },
  "Changelog em português com visual alinhado às configurações, categorias e leitura adaptada a telas menores.": {
    "pt-BR": "Changelog em português com visual alinhado às configurações, categorias e leitura adaptada a telas menores.",
    "en": "Portuguese changelog styled to match Settings, with categories and small-screen reading support.",
    "es": "Registro de cambios en portugués con estilo acorde a Configuración, categorías y lectura adaptada a pantallas pequeñas."
  },
  "Projeto e execução local": {
    "pt-BR": "Projeto e execução local",
    "en": "Project and local execution",
    "es": "Proyecto y ejecución local"
  },
  "Botão Reiniciar jogo nas configurações busca os arquivos atualizados e volta à tela inicial, preservando recordes e preferências.": {
    "pt-BR": "Botão Reiniciar jogo nas configurações busca os arquivos atualizados e volta à tela inicial, preservando recordes e preferências.",
    "en": "Restart Game in Settings fetches updated files and returns to the opening screen, preserving records and preferences.",
    "es": "Reiniciar juego en Configuración busca archivos actualizados y vuelve al inicio, conservando récords y preferencias."
  },
  "README com capturas de abertura, seleção de música, seleção de nível, gameplay e pontuação.": {
    "pt-BR": "README com capturas de abertura, seleção de música, seleção de nível, gameplay e pontuação.",
    "en": "README with opening, song selection, level selection, gameplay and score screenshots.",
    "es": "README con capturas de apertura, selección de canciones, niveles, partida y puntuación."
  },
  "Documentadas a engine PIURED, a biblioteca de músicas e as instruções de execução.": {
    "pt-BR": "Documentadas a engine PIURED, a biblioteca de músicas e as instruções de execução.",
    "en": "Documented the PIURED engine, song library and execution instructions.",
    "es": "Se documentaron la engine PIURED, la biblioteca de canciones y las instrucciones de ejecución."
  },
  "Adicionado iniciar-local.cmd para executar o projeto com um servidor HTTP local.": {
    "pt-BR": "Adicionado iniciar-local.cmd para executar o projeto com um servidor HTTP local.",
    "en": "Added iniciar-local.cmd to run the project with a local HTTP server.",
    "es": "Se añadió iniciar-local.cmd para ejecutar el proyecto con un servidor HTTP local."
  }
});
  // Legacy English strings are aliases of the same entries, including the default language.
  const aliases=`
SETTINGS|Configurações
SETTINGS|CONFIGURAÇÕES
HISTORY|HISTÓRICO
PLAYER HISTORY|HISTÓRICO
PLAYER PROFILE|Perfil do jogador
CHANNELS|CANAIS
TOUCH TO PLAY|TOQUE PARA ATIVAR
Press Center Step|toque no centro ou pressione ENTER
LEVEL UP!|SUBIU DE NÍVEL!
DETAILS|ESTATÍSTICAS
PERSONAL BEST|RECORDE PESSOAL
BACKGROUND|Fundo da interface
FULLSCREEN|Tela cheia
STATIC|Estático
VIDEO|Vídeo
Commands reset|Comandos restaurados
`;
  for(const line of aliases.trim().split('\n')){const [source,target]=line.split('|');dictionary[source]=dictionary[target];}
  // Both legacy source languages resolve to the same canonical row.
  for(const [pt,en,es] of [
    ['Teste de desempenho','Performance test','Prueba de rendimiento'],
    ['Testar desempenho','Test performance','Probar rendimiento'],
    ['Mede a fluidez com notas e efeitos PHOENIX 2 em Double. São 2 segundos de aquecimento e 10 de medição.','Measures smoothness with PHOENIX 2 notes and effects in Double. Includes 2 seconds of warmup and 10 seconds of measurement.','Mide la fluidez con notas y efectos PHOENIX 2 en Double. Incluye 2 segundos de preparación y 10 de medición.'],
    ['O resultado estima a fluidez desta cena. Música, BGA, bateria e outros aplicativos podem alterar o desempenho.','The result estimates smoothness in this scene. Music, BGA, battery and other apps may affect performance.','El resultado estima la fluidez de esta escena. Música, BGA, batería y otras aplicaciones pueden afectar el rendimiento.'],
    ['Cena de teste de desempenho','Performance test scene','Escena de prueba de rendimiento'],
    ['Carregando cena…','Loading scene…','Cargando escena…'],
    ['Cancelar teste','Cancel test','Cancelar prueba'],
    ['Aquecendo…','Warming up…','Preparando…'],
    ['FPS atual: {0} · {1} s restantes','Current FPS: {0} · {1} s remaining','FPS actual: {0} · {1} s restantes'],
    ['Teste cancelado.','Test cancelled.','Prueba cancelada.'],
    ['O módulo de medição não foi carregado. Atualize a interface e tente novamente.','The measurement module did not load. Update the interface and try again.','El módulo de medición no se cargó. Actualiza la interfaz e inténtalo de nuevo.'],
    ['Não foi possível concluir o teste. Tente novamente.','The test could not finish. Try again.','No se pudo completar la prueba. Inténtalo de nuevo.'],
    ['Não foi possível concluir o teste: {0}','The test could not finish: {0}','No se pudo completar la prueba: {0}'],
    ['Teste interrompido. Mantenha a tela visível e na mesma orientação para medir novamente.','Test interrupted. Keep the screen visible and in the same orientation to measure again.','Prueba interrumpida. Mantén la pantalla visible y en la misma orientación para medir de nuevo.'],
    ['Teste interrompido. Mantenha a tela visível para medir novamente.','Test interrupted. Keep the screen visible to measure again.','Prueba interrumpida. Mantén la pantalla visible para medir de nuevo.'],
    ['Boa fluidez para esta cena.','Good smoothness for this scene.','Buena fluidez para esta escena.'],
    ['Fluidez moderada. Pode apresentar quedas durante a partida.','Moderate smoothness. Frame drops may occur during play.','Fluidez moderada. Puede haber caídas durante la partida.'],
    ['Desempenho limitado nesta cena. Feche outros aplicativos e tente novamente.','Limited performance in this scene. Close other apps and try again.','Rendimiento limitado en esta escena. Cierra otras aplicaciones e inténtalo de nuevo.'],
    ['FPS médio: {0} · FPS nas quedas (1%): {1}','Average FPS: {0} · 1% low FPS: {1}','FPS medio: {0} · FPS en caídas (1%): {1}'],
    ['Frames acima de 34 ms: {0}% · Resolução: {1} × {2}','Frames above 34 ms: {0}% · Resolution: {1} × {2}','Frames por encima de 34 ms: {0}% · Resolución: {1} × {2}'],
    ['PHOENIX 2 · Double · efeitos ativos. Estimativa gráfica; músicas e BGAs podem ter desempenho diferente.','PHOENIX 2 · Double · effects enabled. Graphics estimate; songs and BGAs may perform differently.','PHOENIX 2 · Double · efectos activos. Estimación gráfica; las canciones y los BGA pueden rendir de forma diferente.']
  ])dictionary[pt]={'pt-BR':pt,en,es};
  for(const entry of Object.values(dictionary))for(const locale of ['en','es'])if(!dictionary[entry[locale]])dictionary[entry[locale]]=entry;
  root.PiuDictionaries=dictionary;
})(globalThis);
