<?php
// ============================================================
//  BOOTSTRAP — config, session, database, chhote helpers
// ============================================================
declare(strict_types=1);

define('ROOT', dirname(__DIR__));

if (!is_file(ROOT . '/config.php')) {
    http_response_code(500);
    exit('<h2 style="font-family:sans-serif">Setup baaki hai: config.sample.php ko copy karke config.php banao, phir /install.php kholo.</h2>');
}
$CFG = require ROOT . '/config.php';
date_default_timezone_set($CFG['timezone'] ?? 'Asia/Kolkata');

function cfg(string $key, $default = null) {
    global $CFG;
    $v = $CFG;
    foreach (explode('.', $key) as $k) {
        if (!is_array($v) || !array_key_exists($k, $v)) return $default;
        $v = $v[$k];
    }
    return $v;
}

// ---------- session (secure cookie) ----------
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('lms_sid');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
ini_set('session.gc_maxlifetime', (string) (60 * 60 * 24 * 30));
session_start();

// ---------- database ----------
function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $d = cfg('db');
    if (($d['driver'] ?? 'mysql') === 'sqlite') {
        $pdo = new PDO('sqlite:' . $d['sqlite_path']);
        $pdo->exec('PRAGMA foreign_keys = ON');
    } else {
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $d['host'], $d['port'] ?? 3306, $d['name']);
        $pdo = new PDO($dsn, $d['user'], $d['pass'], [PDO::MYSQL_ATTR_INIT_COMMAND => "SET time_zone = '+00:00'"]);
    }
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    return $pdo;
}
function q(string $sql, array $args = []): PDOStatement { $s = db()->prepare($sql); $s->execute($args); return $s; }
function one(string $sql, array $args = []): ?array { $r = q($sql, $args)->fetch(); return $r ?: null; }
function now(): string { return gmdate('Y-m-d H:i:s'); }
function is_sqlite(): bool { return (cfg('db.driver') ?? 'mysql') === 'sqlite'; }

// ---------- helpers ----------
function e($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function redirect(string $to): void { header('Location: ' . $to, true, 303); exit; }
function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function json_in(): array {
    $raw = file_get_contents('php://input') ?: '';
    if (strlen($raw) > 200000) json_out(['ok' => false, 'error' => 'Too large'], 413);
    $d = json_decode($raw, true);
    return is_array($d) ? $d : [];
}
function client_ip(): string { return substr((string) ($_SERVER['REMOTE_ADDR'] ?? ''), 0, 45); }
function local_time(?string $utc): string {
    if (!$utc) return '—';
    $d = new DateTime($utc, new DateTimeZone('UTC'));
    $d->setTimezone(new DateTimeZone(cfg('timezone', 'Asia/Kolkata')));
    return $d->format('d M Y, h:i A');
}
function flash(?string $msg = null, string $type = 'ok') {
    if ($msg !== null) { $_SESSION['flash'] = [$type, $msg]; return null; }
    $f = $_SESSION['flash'] ?? null; unset($_SESSION['flash']); return $f;
}
function safe_next(?string $n): string {
    $n = (string) $n;
    return ($n !== '' && $n[0] === '/' && substr($n, 0, 2) !== '//' && strpos($n, '\\') === false) ? $n : '/account';
}

// ---------- CSRF ----------
function csrf_token(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}
function csrf_field(): string { return '<input type="hidden" name="_csrf" value="' . e(csrf_token()) . '">'; }
function csrf_check(): void {
    $t = $_POST['_csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if (!is_string($t) || !hash_equals(csrf_token(), $t)) { http_response_code(419); exit('Session expire ho gaya — page refresh karke dobara try karo.'); }
}

// ---------- outgoing notifications (optional) ----------
function notify_webhook(string $event, array $data): void {
    $url = cfg('n8n_webhook_url');
    if (!$url || !function_exists('curl_init')) return;
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode(['event' => $event, 'data' => $data, 'at' => gmdate('c')]),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4]);
    @curl_exec($ch);
    curl_close($ch);
}
function send_mail(string $to, string $subject, string $body): void {
    if (!$to || !filter_var($to, FILTER_VALIDATE_EMAIL)) return;
    $from = cfg('support_email', 'no-reply@' . ($_SERVER['HTTP_HOST'] ?? 'localhost'));
    $headers = 'From: ' . cfg('site_name') . ' <' . $from . ">\r\nContent-Type: text/plain; charset=UTF-8";
    @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
}
