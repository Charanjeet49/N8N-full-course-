<?php
// ============================================================
//  API — enquiry form, leaderboard, progress sync, Razorpay webhook
// ============================================================

function rate_limited(string $bucket, int $max, int $windowSec): bool {
    $k = 'rl_' . $bucket;
    $now = time();
    $arr = array_values(array_filter($_SESSION[$k] ?? [], fn($t) => $now - $t < $windowSec));
    $arr[] = $now;
    $_SESSION[$k] = $arr;
    return count($arr) > $max;
}

function api_enroll(): void {
    $b = json_in();
    if (!empty($b['company'])) json_out(['ok' => true]); // honeypot
    if (rate_limited('enroll', 5, 600)) json_out(['ok' => false, 'error' => 'Too many requests, thodi der baad try karein.'], 429);
    $clean = fn($v, $n = 200) => mb_substr(trim((string) ($v ?? '')), 0, $n);
    $name = $clean($b['name'] ?? '', 80);
    $phone = preg_replace('/[^\d+ ]/', '', $clean($b['phone'] ?? '', 20));
    $email = strtolower($clean($b['email'] ?? '', 120));
    if (mb_strlen($name) < 2) json_out(['ok' => false, 'error' => 'Name required'], 400);
    if (strlen(preg_replace('/\D/', '', $phone)) < 10) json_out(['ok' => false, 'error' => 'Valid phone required'], 400);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(['ok' => false, 'error' => 'Valid email required'], 400);
    $info = ['profile' => $clean($b['profile'] ?? '', 60), 'batch' => $clean($b['batch'] ?? '', 80), 'goal' => $clean($b['goal'] ?? '', 1000)];
    q('INSERT INTO leads (name, email, phone, plan, info, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [$name, $email, $phone, $clean($b['plan'] ?? '', 40), json_encode($info, JSON_UNESCAPED_UNICODE), client_ip(), now()]);
    notify_webhook('lead.created', ['name' => $name, 'email' => $email, 'phone' => $phone, 'plan' => $b['plan'] ?? ''] + $info);
    json_out(['ok' => true]);
}

function lb_clean($v, int $n): string { return mb_substr(trim(preg_replace('/\s+/', ' ', preg_replace('/[<>"\'`\\\\]/', '', (string) $v))), 0, $n); }
function lb_int($v, int $max): int { return max(0, min($max, (int) floor((float) $v))); }

function api_leaderboard(): void {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $batch = lb_clean($_GET['batch'] ?? '', 30);
        $id = (string) ($_GET['id'] ?? '');
        $rows = $batch !== ''
            ? q('SELECT * FROM leaderboard WHERE LOWER(batch) = LOWER(?) ORDER BY xp DESC, days DESC, created_at ASC', [$batch])->fetchAll()
            : q('SELECT * FROM leaderboard ORDER BY xp DESC, days DESC, created_at ASC')->fetchAll();
        $pub = fn($e) => ['name' => $e['name'], 'batch' => $e['batch'], 'xp' => (int) $e['xp'], 'days' => (int) $e['days'], 'badges' => (int) $e['badges'], 'level' => $e['level']];
        $me = null;
        foreach ($rows as $i => $r) if ($r['id'] === $id) { $me = ['rank' => $i + 1] + $pub($r); break; }
        $batches = array_column(q("SELECT DISTINCT batch FROM leaderboard WHERE batch <> '' ORDER BY batch LIMIT 50")->fetchAll(), 'batch');
        json_out(['ok' => true, 'total' => count($rows), 'top' => array_map($pub, array_slice($rows, 0, 50)), 'me' => $me, 'batches' => $batches]);
    }
    $b = json_in();
    if (rate_limited('lb', 30, 600)) json_out(['ok' => false, 'error' => 'Bahut zyada requests, thodi der baad try karo.'], 429);
    $id = (string) ($b['id'] ?? '');
    if (!preg_match('/^[a-f0-9]{16,32}$/', $id)) json_out(['ok' => false, 'error' => 'Invalid id'], 400);
    if (!empty($b['leave'])) { q('DELETE FROM leaderboard WHERE id = ?', [$id]); json_out(['ok' => true]); }
    $name = lb_clean($b['name'] ?? '', 30);
    if (mb_strlen($name) < 2) json_out(['ok' => false, 'error' => 'Naam kam se kam 2 letter ka ho'], 400);
    $days = lb_int($b['days'] ?? 0, 25);
    $vals = [$name, lb_clean($b['batch'] ?? '', 30), lb_int($b['xp'] ?? 0, min(15000, 2500 + $days * 400)), $days, lb_int($b['badges'] ?? 0, 60), lb_clean($b['level'] ?? '', 4), now()];
    if (one('SELECT id FROM leaderboard WHERE id = ?', [$id])) q('UPDATE leaderboard SET name = ?, batch = ?, xp = ?, days = ?, badges = ?, level = ?, updated_at = ? WHERE id = ?', [...$vals, $id]);
    else {
        if ((int) one('SELECT COUNT(*) n FROM leaderboard')['n'] >= 5000) json_out(['ok' => false, 'error' => 'Leaderboard full hai'], 503);
        q('INSERT INTO leaderboard (name, batch, xp, days, badges, level, updated_at, id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [...$vals, $id, now()]);
    }
    json_out(['ok' => true]);
}

// Logged-in student ka XP / quiz / steps progress (localStorage ke n8n_* keys) server par
function api_progress(): void {
    $u = current_user();
    if (!$u) json_out(['ok' => false, 'error' => 'login'], 401);
    $course = (string) ($_GET['course'] ?? cfg('default_course'));
    if (!array_key_exists($course, (array) cfg('courses'))) $course = (string) cfg('default_course');
    $cid = course_id($course);
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $r = one('SELECT data, updated_at FROM progress WHERE user_id = ? AND course_id = ?', [$u['id'], $cid]);
        json_out(['ok' => true, 'data' => $r ? json_decode((string) $r['data'], true) : null, 'updated_at' => $r['updated_at'] ?? null]);
    }
    csrf_check();
    $b = json_in();
    $data = [];
    foreach ((array) ($b['data'] ?? []) as $k => $v) if (is_string($k) && preg_match('/^n8n_[a-z0-9_]{1,40}$/i', $k) && is_string($v) && strlen($v) < 20000) $data[$k] = $v;
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    q('DELETE FROM progress WHERE user_id = ? AND course_id = ?', [$u['id'], $cid]);
    q('INSERT INTO progress (user_id, course_id, data, updated_at) VALUES (?, ?, ?, ?)', [$u['id'], $cid, $json, now()]);
    json_out(['ok' => true]);
}

// Razorpay: payment.captured → email se student dhoondo → approve + course
function api_razorpay(): void {
    $secret = (string) cfg('razorpay_webhook_secret');
    $raw = file_get_contents('php://input') ?: '';
    $sig = (string) ($_SERVER['HTTP_X_RAZORPAY_SIGNATURE'] ?? '');
    if ($secret === '' || !hash_equals(hash_hmac('sha256', $raw, $secret), $sig)) json_out(['ok' => false], 401);
    $ev = json_decode($raw, true) ?: [];
    if (($ev['event'] ?? '') !== 'payment.captured') json_out(['ok' => true, 'ignored' => true]);
    $p = $ev['payload']['payment']['entity'] ?? [];
    $email = strtolower(trim((string) ($p['email'] ?? ($p['notes']['email'] ?? ''))));
    $course = (string) ($p['notes']['course'] ?? cfg('default_course'));
    if (!array_key_exists($course, (array) cfg('courses'))) $course = (string) cfg('default_course');
    if (one('SELECT id FROM payments WHERE provider_id = ?', [(string) ($p['id'] ?? '')])) json_out(['ok' => true, 'duplicate' => true]);
    $u = $email ? one('SELECT * FROM users WHERE email = ?', [$email]) : null;
    q('INSERT INTO payments (provider_id, email, phone, amount, status, course_slug, user_id, raw, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [substr((string) ($p['id'] ?? 'unknown-' . time()), 0, 60), $email, substr((string) ($p['contact'] ?? ''), 0, 20), ((int) ($p['amount'] ?? 0)) / 100, 'captured', $course, $u['id'] ?? null, substr($raw, 0, 60000), now()]);
    if ($u && $u['status'] !== 'blocked') approve_user((int) $u['id'], $course, 'razorpay');
    notify_webhook('payment.captured', ['email' => $email, 'amount' => ((int) ($p['amount'] ?? 0)) / 100, 'matched_user' => (bool) $u]);
    json_out(['ok' => true]);
}
