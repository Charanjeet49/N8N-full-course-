<?php
// ============================================================
//  VIEWS — login / register / account / admin pages ka common shell
//  Site ka hi style.css use hota hai + lms.css (forms, tables, admin)
// ============================================================

function page(string $title, string $body, array $opt = []): void {
    $u = current_user();
    $site = e(cfg('site_name'));
    $admin = !empty($opt['admin']);
    $nav = $admin
        ? '<a href="/admin"' . (($opt['tab'] ?? '') === 'home' ? ' class="on"' : '') . '>📊 Dashboard</a><a href="/admin/users"' . (($opt['tab'] ?? '') === 'users' ? ' class="on"' : '') . '>👥 Students</a><a href="/admin/users/new"' . (($opt['tab'] ?? '') === 'new' ? ' class="on"' : '') . '>➕ Add student</a><a href="/admin/leads"' . (($opt['tab'] ?? '') === 'leads' ? ' class="on"' : '') . '>📥 Enquiries</a><a href="/admin/payments"' . (($opt['tab'] ?? '') === 'payments' ? ' class="on"' : '') . '>💳 Payments</a><a href="/admin/leaderboard"' . (($opt['tab'] ?? '') === 'lb' ? ' class="on"' : '') . '>🏆 Leaderboard</a>'
        : '<a href="/">🏠 Home</a><a href="/day/1">📘 Lessons</a><a href="/projects">🚀 Projects</a>';
    $right = $u
        ? ($u['role'] === 'admin' && !$admin ? '<a class="btn btn-ghost sm" href="/admin">⚙️ Admin</a>' : '') . '<a class="btn btn-ghost sm" href="/account">👤 ' . e(explode(' ', $u['name'])[0]) . '</a><form method="post" action="/logout" class="inline">' . csrf_field() . '<button class="btn btn-link sm">Logout</button></form>'
        : '<a class="btn btn-ghost sm" href="/login">Login</a><a class="btn btn-primary sm" href="/register">Register</a>';
    $f = flash();
    $flash = $f ? '<div class="lms-flash ' . e($f[0]) . '">' . e($f[1]) . '</div>' : '';
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="hi-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>' . e($title) . ' | ' . $site . '</title><meta name="robots" content="noindex"><link rel="icon" href="/img/favicon.png">'
        . '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">'
        . '<link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/brand.css"><link rel="stylesheet" href="/css/lms.css">'
        . '<script>try{if(localStorage.getItem("n8n_theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}</script></head>'
        . '<body class="lms-body' . ($admin ? ' lms-admin' : '') . '"><header class="lms-top"><div class="wrap lms-top-in"><a href="/" class="logo"><img src="/img/logo.png" alt="' . $site . '" class="logo-img"></a>'
        . '<nav class="lms-nav">' . $nav . '</nav><div class="lms-right">' . $right . '</div></div></header>'
        . '<main class="wrap lms-main' . (!empty($opt['narrow']) ? ' narrow' : '') . '">' . $flash . $body . '</main>'
        . '<footer class="lms-foot wrap">© ' . date('Y') . ' ' . $site . ' · <a href="https://wa.me/' . e(cfg('whatsapp')) . '" target="_blank" rel="noopener">💬 WhatsApp support</a></footer></body></html>';
    exit;
}

function field(string $name, string $label, string $type = 'text', string $value = '', array $a = []): string {
    $req = !empty($a['required']) ? ' required' : '';
    $extra = '';
    foreach (['placeholder', 'autocomplete', 'minlength', 'pattern'] as $k) if (isset($a[$k])) $extra .= " $k=\"" . e($a[$k]) . '"';
    return '<label class="lms-field"><span>' . e($label) . '</span><input type="' . e($type) . '" name="' . e($name) . '" value="' . e($value) . '"' . $req . $extra . '></label>';
}

function status_pill(string $s): string {
    $m = ['pending' => ['⏳', 'Pending'], 'approved' => ['✅', 'Approved'], 'blocked' => ['⛔', 'Blocked']];
    [$i, $t] = $m[$s] ?? ['•', $s];
    return '<span class="pill s-' . e($s) . '">' . $i . ' ' . $t . '</span>';
}

// Locked content page (bina access ke)
function locked_page(string $course, string $path): void {
    http_response_code(200);
    $u = current_user();
    $title = cfg("courses.$course.title", 'Course');
    $pay = cfg("courses.$course.payment_link");
    $price = cfg("courses.$course.price");
    $wa = 'https://wa.me/' . cfg('whatsapp') . '?text=' . rawurlencode('Namaste, mujhe "' . $title . '" course ka access chahiye.' . ($u ? ' Mera email: ' . $u['email'] : ''));
    if (!$u) {
        $msg = '<p>Yeh lesson sirf enrolled students ke liye hai. Pehle <b>account banao</b> — phir hum aapka access turant on kar denge.</p>'
            . '<div class="lock-btns"><a class="btn btn-primary" href="/register?next=' . e(rawurlencode($path)) . '">✨ Free account banao</a><a class="btn btn-ghost" href="/login?next=' . e(rawurlencode($path)) . '">Pehle se account hai? Login</a></div>';
    } elseif ($u['status'] === 'pending') {
        $msg = '<p>Aapka account ban gaya hai 🎉 Abhi <b>approval pending</b> hai. Payment ho gayi ho to WhatsApp par screenshot bhejo — hum jaldi access on kar denge.</p>'
            . '<div class="lock-btns">' . ($pay ? '<a class="btn btn-primary" href="' . e($pay) . '" target="_blank" rel="noopener">💳 Pay ' . e($price) . '</a>' : '') . '<a class="btn btn-ghost" href="' . e($wa) . '" target="_blank" rel="noopener">💬 WhatsApp par batao</a></div>';
    } else {
        $msg = '<p>Aapke account mein is course ka access nahi hai (ya expire ho gaya). Enroll karne ke liye:</p>'
            . '<div class="lock-btns">' . ($pay ? '<a class="btn btn-primary" href="' . e($pay) . '" target="_blank" rel="noopener">💳 Pay ' . e($price) . '</a>' : '') . '<a class="btn btn-ghost" href="' . e($wa) . '" target="_blank" rel="noopener">💬 WhatsApp karo</a></div>';
    }
    page('Locked', '<div class="lock-card"><div class="lock-ic">🔒</div><span class="eyebrow">' . e($title) . '</span><h1>Yeh page locked hai</h1>' . $msg
        . '<p class="lock-free">Tab tak free mein dekho: <a href="/day/1">Day 1</a> · <a href="/day/2">Day 2</a> · <a href="/projects">Projects</a> · <a href="/nodes">Nodes library</a></p></div>', ['narrow' => true]);
}
