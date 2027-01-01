<?php
// ============================================================
//  AUTH + ACCESS — login, register, kaun kya dekh sakta hai
// ============================================================

function current_user(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    $id = $_SESSION['uid'] ?? null;
    $u = $id ? one('SELECT * FROM users WHERE id = ?', [$id]) : null;
    if ($u && $u['status'] === 'blocked') { unset($_SESSION['uid']); $u = null; }
    return $u;
}
function is_admin(): bool { $u = current_user(); return $u && $u['role'] === 'admin'; }
function require_login(): array {
    $u = current_user();
    if (!$u) redirect('/login?next=' . rawurlencode($_SERVER['REQUEST_URI'] ?? '/'));
    return $u;
}
function require_admin(): array {
    $u = require_login();
    if ($u['role'] !== 'admin') { http_response_code(403); exit('Sirf admin ke liye.'); }
    return $u;
}

function too_many_attempts(): bool {
    $since = gmdate('Y-m-d H:i:s', time() - 15 * 60);
    q('DELETE FROM login_attempts WHERE created_at < ?', [gmdate('Y-m-d H:i:s', time() - 86400)]);
    $n = one('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND created_at >= ?', [client_ip(), $since]);
    return ($n['n'] ?? 0) >= 8;
}

function attempt_login(string $email, string $pass): array {
    if (too_many_attempts()) return [false, 'Bahut baar galat password — 15 minute baad try karo.'];
    $u = one('SELECT * FROM users WHERE email = ?', [strtolower(trim($email))]);
    if (!$u || !password_verify($pass, $u['password_hash'])) {
        q('INSERT INTO login_attempts (ip, email, created_at) VALUES (?, ?, ?)', [client_ip(), substr($email, 0, 160), now()]);
        return [false, 'Email ya password galat hai.'];
    }
    if ($u['status'] === 'blocked') return [false, 'Aapka account band hai. Support se baat karo.'];
    if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $u['id']]);
    session_regenerate_id(true);
    $_SESSION['uid'] = (int) $u['id'];
    q('UPDATE users SET last_login_at = ? WHERE id = ?', [now(), $u['id']]);
    return [true, ''];
}

function register_user(array $in): array {
    $name = trim(mb_substr((string) ($in['name'] ?? ''), 0, 80));
    $email = strtolower(trim((string) ($in['email'] ?? '')));
    $phone = preg_replace('/[^\d+ ]/', '', (string) ($in['phone'] ?? ''));
    $pass = (string) ($in['password'] ?? '');
    if (mb_strlen($name) < 2) return [false, 'Apna poora naam likho.'];
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return [false, 'Sahi email likho.'];
    if (strlen(preg_replace('/\D/', '', $phone)) < 10) return [false, 'Sahi phone number likho (10 digit).'];
    if (strlen($pass) < 8) return [false, 'Password kam se kam 8 characters ka rakho.'];
    if (one('SELECT id FROM users WHERE email = ?', [$email])) return [false, 'Is email se account pehle se hai — login karo.'];
    q('INSERT INTO users (name, email, phone, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$name, $email, substr($phone, 0, 20), password_hash($pass, PASSWORD_DEFAULT), 'student', 'pending', now()]);
    $id = (int) db()->lastInsertId();
    // Pehle se Razorpay payment aayi ho (same email) to turant approve
    $pay = one("SELECT * FROM payments WHERE email = ? AND status = 'captured' AND user_id IS NULL ORDER BY id DESC", [$email]);
    if ($pay) { approve_user($id, $pay['course_slug'] ?: cfg('default_course'), 'razorpay'); q('UPDATE payments SET user_id = ? WHERE id = ?', [$id, $pay['id']]); }
    session_regenerate_id(true);
    $_SESSION['uid'] = $id;
    notify_webhook('student.registered', ['name' => $name, 'email' => $email, 'phone' => $phone]);
    send_mail((string) cfg('admin_notify_email'), 'Naya student: ' . $name, "$name ($email, $phone) ne register kiya hai.\nApprove karne ke liye: " . cfg('site_url') . '/admin');
    return [true, ''];
}

function course_id(string $slug): int {
    $c = one('SELECT id FROM courses WHERE slug = ?', [$slug]);
    if ($c) return (int) $c['id'];
    $title = cfg("courses.$slug.title", $slug);
    q('INSERT INTO courses (slug, title, created_at) VALUES (?, ?, ?)', [$slug, $title, now()]);
    return (int) db()->lastInsertId();
}

function approve_user(int $uid, ?string $course, string $source = 'manual', ?string $expires = null): void {
    q("UPDATE users SET status = 'approved', approved_at = COALESCE(approved_at, ?) WHERE id = ?", [now(), $uid]);
    if ($course) grant_course($uid, $course, $source, $expires);
}
function grant_course(int $uid, string $course, string $source = 'manual', ?string $expires = null): void {
    $cid = course_id($course);
    q('DELETE FROM enrollments WHERE user_id = ? AND course_id = ?', [$uid, $cid]);
    q('INSERT INTO enrollments (user_id, course_id, source, granted_at, expires_at) VALUES (?, ?, ?, ?, ?)', [$uid, $cid, $source, now(), $expires]);
}
function revoke_course(int $uid, string $course): void { q('DELETE FROM enrollments WHERE user_id = ? AND course_id = ?', [$uid, course_id($course)]); }

function user_courses(int $uid): array {
    return q('SELECT c.slug, c.title, e.source, e.granted_at, e.expires_at FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? ORDER BY c.title', [$uid])->fetchAll();
}

// Kya current user is course ka content dekh sakta hai?
function has_course(string $course): bool {
    $u = current_user();
    if (!$u) return false;
    if ($u['role'] === 'admin') return true;
    if ($u['status'] !== 'approved') return false;
    $e = one('SELECT e.expires_at FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? AND c.slug = ?', [$u['id'], $course]);
    if (!$e) return false;
    return !$e['expires_at'] || strtotime($e['expires_at'] . ' UTC') > time();
}

function matches_any(string $path, array $patterns): bool {
    foreach ($patterns as $p) if ($p === $path || fnmatch($p, $path)) return true;
    return false;
}
function is_free_page(string $course, string $path): bool { return matches_any($path, (array) cfg("courses.$course.free", [])); }
function is_free_file(string $course, string $rel): bool { return matches_any($rel, (array) cfg("courses.$course.free_files", [])); }
