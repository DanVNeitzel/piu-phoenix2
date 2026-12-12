<?php
declare(strict_types=1);

// AES-GCM payloads stay outside the web root. Never send keys to clients.
function piu_fail(int $status): never {
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: text/plain; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
    }
    exit($status === 404 ? 'Nao encontrado.' : 'Recurso indisponivel.');
}

function piu_decrypt(string $packet, string $key, string $aad): string {
    if (strlen($key) !== 32 || strlen($packet) < 28) throw new RuntimeException('Invalid packet');
    $plain = openssl_decrypt(substr($packet, 28), 'aes-256-gcm', $key, OPENSSL_RAW_DATA,
        substr($packet, 0, 12), substr($packet, 12, 16), $aad);
    if ($plain === false) throw new RuntimeException('Authentication failed');
    return $plain;
}

function piu_integer(string $value): int {
    $value = ltrim($value, '0');if ($value === '') return 0;
    $integer = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
    if ($integer === false) throw new InvalidArgumentException('Invalid range');
    return $integer;
}

function piu_range(string $value, int $size): array {
    if ($size === 0 || !preg_match('/^bytes=(\d*)-(\d*)$/D', $value, $parts) || ($parts[1] === '' && $parts[2] === '')) {
        throw new InvalidArgumentException('Invalid range');
    }
    if ($parts[1] === '') {
        $suffix = piu_integer($parts[2]);
        if ($suffix === 0) throw new InvalidArgumentException('Empty range');
        return [max(0, $size - $suffix), $size - 1];
    }
    $start = piu_integer($parts[1]);
    $end = $parts[2] === '' ? $size - 1 : min($size - 1, piu_integer($parts[2]));
    if ($start >= $size || $end < $start) throw new InvalidArgumentException('Unsatisfied range');
    return [$start, $end];
}

try {
    $web = realpath((string)($_SERVER['DOCUMENT_ROOT'] ?? ''));
    $public = realpath(PIU_PUBLIC_ROOT);
    $private = realpath(__DIR__);
    if (!$web || !$public || !$private) throw new RuntimeException('Invalid installation');
    // A misplaced private folder must fail closed even if .htaccess is ignored.
    $inside = static fn(string $path, string $root): bool =>
        strcasecmp($path, $root) === 0 || strncasecmp($path, $root . DIRECTORY_SEPARATOR, strlen($root) + 1) === 0;
    if ($inside($private, $web) || !$inside($public, $web)) throw new RuntimeException('Private directory is public');
    if (!extension_loaded('openssl')) throw new RuntimeException('OpenSSL unavailable');

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method !== 'GET' && $method !== 'HEAD') {header('Allow: GET, HEAD');piu_fail(405);}
    $mount = str_replace(DIRECTORY_SEPARATOR, '/', substr($public, strlen($web)));
    $base = '/' . ($mount === '' ? '' : trim($mount, '/') . '/');
    $request = parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    if (!is_string($request)) piu_fail(400);
    $request = rawurldecode($request);
    if (!str_starts_with($request, $base)) piu_fail(404);
    $path = substr($request, strlen($base));
    if ($path === '' || $path === 'index.php') $path = 'index.html';
    if (str_contains($path, "\0") || str_contains($path, '\\') || str_contains($path, '//')) piu_fail(400);
    foreach (explode('/', $path) as $part) if ($part === '' || $part === '.' || str_starts_with($part, '.')) piu_fail(404);

    $key = file_get_contents($private . '/key.bin');
    if ($key === false || strlen($key) !== 32) throw new RuntimeException('Invalid key');
    // APCu, when available, retains only the index (not plaintext assets).
    $stamp = hash('sha256', $key . (string)hash_file('sha256', $private . '/index.piu'));
    $cacheKey = 'piu-hostinger-index:' . hash('sha256', $private) . ':' . $stamp;
    $index = function_exists('apcu_fetch') ? apcu_fetch($cacheKey) : false;
    if (!is_array($index)) {
        $packet = file_get_contents($private . '/index.piu');
        if ($packet === false) throw new RuntimeException('Index unavailable');
        $index = json_decode(piu_decrypt($packet, $key, 'PIU1:index'), true, 512, JSON_THROW_ON_ERROR);
        if (($index['schema'] ?? null) !== 1 || !is_array($index['files'] ?? null)) throw new RuntimeException('Invalid index');
        if (function_exists('apcu_store')) apcu_store($cacheKey, $index, 300);
    }
    $file = $index['files'][$path] ?? null;
    if (!is_array($file)) piu_fail(404);
    $size = $file['bytes'];$chunkSize = $index['chunkSize'];
    if (!is_int($size) || $size < 0 || $chunkSize !== 262144 || !preg_match('/^[a-f0-9]{64}$/D', $file['id'])) throw new RuntimeException('Invalid entry');
    $etag = '"' . $file['hash'] . '"';
    $fresh = isset($_GET['network-check']) || isset($_GET['version-check']) ||
        in_array($path, ['index.html','localStage.html','performance-test.html','sw.js','changelog.json','offline-manifest.json','manifest.json'], true);
    header('Content-Type: ' . $file['mime']);
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Accept-Ranges: bytes');header('ETag: ' . $etag);
    $versioned = ($_GET['v'] ?? null) === $index['version'] && preg_match('/\.(js|css)$/D', $path);
    header('Cache-Control: ' . ($fresh ? 'no-cache, must-revalidate' : ($versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=3600, must-revalidate')));
    if ($path === 'sw.js') header('Service-Worker-Allowed: ' . $base);
    if (!$fresh && isset($_SERVER['HTTP_IF_NONE_MATCH']) &&
        in_array($etag, array_map('trim', explode(',', $_SERVER['HTTP_IF_NONE_MATCH'])), true)) {http_response_code(304);exit;}

    $start = 0;$end = $size - 1;
    if (isset($_SERVER['HTTP_RANGE']) && (!isset($_SERVER['HTTP_IF_RANGE']) || $_SERVER['HTTP_IF_RANGE'] === $etag)) {
        try {[$start, $end] = piu_range($_SERVER['HTTP_RANGE'], $size);}
        catch (InvalidArgumentException $error) {header('Content-Range: bytes */' . $size);piu_fail(416);}
        http_response_code(206);header('Content-Range: bytes ' . $start . '-' . $end . '/' . $size);
    }
    // The first requested block is authenticated before any response body.
    $handle = fopen($private . '/objects/' . $file['id'] . '.piu', 'rb');
    if ($handle === false) throw new RuntimeException('Payload unavailable');
    $length = max(0, $end - $start + 1);
    $read = static function(int $block) use ($handle, $chunkSize, $size, $key, $path, $file): string {
        $plainSize = min($chunkSize, $size - $block * $chunkSize);
        if (fseek($handle, $block * ($chunkSize + 28)) !== 0) throw new RuntimeException('Seek failed');
        $packet = fread($handle, $plainSize + 28);
        if ($packet === false || strlen($packet) !== $plainSize + 28) throw new RuntimeException('Truncated payload');
        return piu_decrypt($packet, $key, 'PIU1:' . $path . ':' . $block . ':' . $size . ':' . $file['mime']);
    };
    $first = $length > 0 ? intdiv($start, $chunkSize) : 0;
    $plain = $length > 0 || $size === 0 ? $read($first) : '';
    header('Content-Length: ' . $length);
    if ($method === 'HEAD') {fclose($handle);exit;}
    for ($block = $first; $length > 0; $block++) {
        if ($block !== $first) $plain = $read($block);
        $offset = $block === $first ? $start % $chunkSize : 0;
        $take = min($length, strlen($plain) - $offset);
        echo substr($plain, $offset, $take);$length -= $take;
        if (connection_aborted()) break;
    }
    fclose($handle);
} catch (Throwable $error) {
    // Diagnostics stay in the PHP error log, never in a public response.
    error_log('PIU package: ' . $error->getMessage());
    piu_fail(503);
}
