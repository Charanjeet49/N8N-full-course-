<?php
// ============================================================
//  INSTALL — ek baar chalao: tables banata hai + pehla admin account
//  Kaam hone ke baad yeh apne aap lock ho jaata hai (install.lock).
// ============================================================
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/schema.php';
require __DIR__ . '/app/auth.php';

$lock = ROOT . '/install.lock';
$msg = ''; $ok = false;
if (is_file($lock)) {
    $msg = '✅ Install pehle hi ho chuka hai. Security ke liye install.php delete kar sakte ho. <a href="/login">Login →</a>';
    $ok = true;
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    try {
        foreach (schema_sql(is_sqlite()) as $sql) db()->exec($sql);
        foreach (array_keys((array) cfg('courses')) as $slug) course_id((string) $slug);
        $email = strtolower(trim((string) ($_POST['email'] ?? '')));
        $pass = (string) ($_POST['password'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 8) throw new RuntimeException('Sahi email aur 8+ character password do.');
        $ex = one('SELECT id FROM users WHERE email = ?', [$email]);
        if ($ex) q("UPDATE users SET role = 'admin', status = 'approved', password_hash = ? WHERE id = ?", [password_hash($pass, PASSWORD_DEFAULT), $ex['id']]);
        else q("INSERT INTO users (name, email, phone, password_hash, role, status, created_at, approved_at) VALUES (?, ?, ?, ?, 'admin', 'approved', ?, ?)", [mb_substr(trim((string) ($_POST['name'] ?? 'Admin')), 0, 80) ?: 'Admin', $email, '', password_hash($pass, PASSWORD_DEFAULT), now(), now()]);
        file_put_contents($lock, 'installed ' . gmdate('c'));
        $msg = '🎉 Install ho gaya! Ab <a href="/login">login karo</a> aur <a href="/admin">/admin</a> kholo.';
        $ok = true;
    } catch (Throwable $t) {
        $msg = '❌ ' . e($t->getMessage());
    }
}
$dbok = true;
try { db(); } catch (Throwable $t) { $dbok = false; }
?><!doctype html><html lang="hi-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LMS Install</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/brand.css"><link rel="stylesheet" href="/css/lms.css"></head>
<body class="lms-body"><main class="wrap lms-main narrow"><div class="auth-card">
<h1>⚙️ LMS setup</h1>
<p class="mut">Database: <?= $dbok ? '✅ connected (' . e(cfg('db.driver')) . ')' : '❌ connect nahi hua — config.php mein DB name / user / password check karo' ?></p>
<?php if ($msg): ?><div class="lms-flash <?= $ok ? 'ok' : 'err' ?>"><?= $msg ?></div><?php endif; ?>
<?php if (!$ok && $dbok): ?>
<form method="post" class="lms-form"><?= csrf_field() ?>
<label class="lms-field"><span>Aapka naam</span><input name="name" required></label>
<label class="lms-field"><span>Admin email (login ID)</span><input type="email" name="email" required></label>
<label class="lms-field"><span>Admin password (8+)</span><input type="password" name="password" minlength="8" required></label>
<button class="btn btn-primary full">Install + admin banao</button></form>
<?php endif; ?>
</div></main></body></html>
