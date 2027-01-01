<?php
// ============================================================
//  STUDENT PAGES — login, register, account, logout
// ============================================================

function route_login(): void {
    if (current_user()) redirect(safe_next($_GET['next'] ?? null));
    $err = '';
    $email = '';
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_check();
        $email = (string) ($_POST['email'] ?? '');
        [$ok, $err] = attempt_login($email, (string) ($_POST['password'] ?? ''));
        if ($ok) redirect(safe_next($_POST['next'] ?? null));
    }
    $next = e($_GET['next'] ?? ($_POST['next'] ?? ''));
    page('Login', '<div class="auth-card"><h1>👋 Welcome back</h1><p class="mut">Apne course mein login karo.</p>'
        . ($err ? '<div class="lms-flash err">' . e($err) . '</div>' : '')
        . '<form method="post" class="lms-form">' . csrf_field() . '<input type="hidden" name="next" value="' . $next . '">'
        . field('email', 'Email', 'email', $email, ['required' => 1, 'autocomplete' => 'email'])
        . field('password', 'Password', 'password', '', ['required' => 1, 'autocomplete' => 'current-password'])
        . '<button class="btn btn-primary full">Login →</button></form>'
        . '<p class="auth-alt">Naya student? <a href="/register' . ($next ? '?next=' . $next : '') . '">Account banao</a></p>'
        . '<p class="auth-alt sm">Password bhool gaye? <a href="https://wa.me/' . e(cfg('whatsapp')) . '?text=' . rawurlencode('Mera password reset karna hai') . '" target="_blank" rel="noopener">WhatsApp karo</a> — hum reset kar denge.</p></div>', ['narrow' => true]);
}

function route_register(): void {
    if (current_user()) redirect('/account');
    $err = '';
    $in = ['name' => '', 'email' => '', 'phone' => ''];
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_check();
        if (!empty($_POST['website'])) redirect('/'); // honeypot
        $in = array_merge($in, array_intersect_key($_POST, $in));
        [$ok, $err] = register_user($_POST);
        if ($ok) { flash('Account ban gaya 🎉'); redirect(safe_next($_POST['next'] ?? '/account')); }
    }
    $next = e($_GET['next'] ?? ($_POST['next'] ?? ''));
    page('Register', '<div class="auth-card"><h1>✨ Account banao</h1><p class="mut">1 minute. Approval ke baad poora course khul jayega.</p>'
        . ($err ? '<div class="lms-flash err">' . e($err) . '</div>' : '')
        . '<form method="post" class="lms-form">' . csrf_field() . '<input type="hidden" name="next" value="' . $next . '"><input type="text" name="website" class="hp" tabindex="-1" autocomplete="off">'
        . field('name', 'Poora naam', 'text', (string) $in['name'], ['required' => 1, 'autocomplete' => 'name'])
        . field('email', 'Email', 'email', (string) $in['email'], ['required' => 1, 'autocomplete' => 'email'])
        . field('phone', 'WhatsApp number', 'tel', (string) $in['phone'], ['required' => 1, 'autocomplete' => 'tel', 'placeholder' => '98XXXXXXXX'])
        . field('password', 'Password (8+ characters)', 'password', '', ['required' => 1, 'minlength' => '8', 'autocomplete' => 'new-password'])
        . '<button class="btn btn-primary full">Account banao →</button></form>'
        . '<p class="auth-alt">Pehle se account hai? <a href="/login">Login</a></p></div>', ['narrow' => true]);
}

function route_logout(): void {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') csrf_check();
    $_SESSION = [];
    session_regenerate_id(true);
    redirect('/');
}

function route_account(): void {
    $u = require_login();
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_check();
        $cur = (string) ($_POST['current'] ?? ''); $new = (string) ($_POST['new'] ?? '');
        if (!password_verify($cur, $u['password_hash'])) flash('Purana password galat hai.', 'err');
        elseif (strlen($new) < 8) flash('Naya password 8+ characters ka rakho.', 'err');
        else { q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $u['id']]); flash('Password badal gaya ✅'); }
        redirect('/account');
    }
    $courses = user_courses((int) $u['id']);
    $def = cfg('default_course');
    $wa = 'https://wa.me/' . cfg('whatsapp') . '?text=' . rawurlencode('Namaste, maine register kiya hai (' . $u['email'] . '). Please access approve kar dijiye.');
    $status = $u['status'] === 'approved'
        ? '<div class="acc-ok">✅ Aapka account approved hai. Neeche apna course kholo.</div>'
        : '<div class="acc-wait"><b>⏳ Approval pending</b><p>Admin aapka account jaldi approve karega. Payment ho gayi ho to WhatsApp par screenshot bhej do.</p>'
            . (cfg("courses.$def.payment_link") ? '<a class="btn btn-primary sm" href="' . e(cfg("courses.$def.payment_link")) . '" target="_blank" rel="noopener">💳 Pay ' . e(cfg("courses.$def.price")) . '</a> ' : '')
            . '<a class="btn btn-ghost sm" href="' . e($wa) . '" target="_blank" rel="noopener">💬 WhatsApp karo</a><p class="mut sm">Tab tak free lessons dekho: <a href="/day/1">Day 1</a>, <a href="/day/2">Day 2</a>.</p></div>';
    $list = $courses ? implode('', array_map(function ($c) use ($def) {
        $href = $c['slug'] === $def ? '/day/1' : '/' . $c['slug'] . '/';
        $exp = $c['expires_at'] ? 'Valid till ' . local_time($c['expires_at']) : 'Lifetime access';
        return '<a class="card acc-course" href="' . e($href) . '"><span>📘</span><div><b>' . e($c['title']) . '</b><small>' . e($exp) . '</small></div><i>Kholo →</i></a>';
    }, $courses)) : '<p class="mut">Abhi koi course access nahi hai.</p>';
    page('Mera account', '<div class="acc-head"><div><span class="eyebrow">Mera account</span><h1>Namaste, ' . e(explode(' ', $u['name'])[0]) . ' 👋</h1><p class="mut">' . e($u['email']) . ' · ' . e($u['phone']) . '</p></div>' . status_pill($u['status']) . '</div>'
        . $status . '<h2 class="acc-h">📚 Mere courses</h2><div class="acc-list">' . $list . '</div>'
        . '<div class="grid g2 acc-more"><a class="card" href="/progress"><b>🎮 Mera progress</b><small>XP, badges, streak — ab aapke account mein save hota hai</small></a><a class="card" href="/projects"><b>🚀 Projects</b><small>15 practical projects</small></a></div>'
        . '<details class="acc-pass"><summary>🔑 Password badlo</summary><form method="post" class="lms-form">' . csrf_field() . field('current', 'Purana password', 'password', '', ['required' => 1, 'autocomplete' => 'current-password']) . field('new', 'Naya password (8+)', 'password', '', ['required' => 1, 'minlength' => '8', 'autocomplete' => 'new-password']) . '<button class="btn btn-primary">Save</button></form></details>');
}
