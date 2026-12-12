<?php
declare(strict_types=1);
ini_set('display_errors', '0');
ini_set('zlib.output_compression', '0');
// Only this entry point and .htaccess belong in public_html.
define('PIU_PUBLIC_ROOT', __DIR__);
$private = getenv('PIU_PRIVATE_DIR') ?: dirname(__DIR__) . '/piu-private';
if (!is_file($private . '/server.php')) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    exit('Instalacao privada indisponivel.');
}
require $private . '/server.php';
