<?php
// ============================================================
//  FRONT CONTROLLER — har request yahan aati hai (.htaccess)
//  Course pages: content/<course>/<path>/index.html (Node generator ne banaye)
//  Files (PDF, workflow JSON): storage/<course>/... — access check ke baad
// ============================================================
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/auth.php';
require __DIR__ . '/app/views.php';
require __DIR__ . '/app/pages.php';
require __DIR__ . '/app/admin.php';
require __DIR__ . '/app/api.php';

$path = '/' . trim(rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'), '/');
if ($path !== '/' && preg_match('#(^|/)\.\.?(/|$)#', $path)) { http_response_code(400); exit; }
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $routes = [
        '/login' => 'route_login', '/register' => 'route_register', '/logout' => 'route_logout', '/account' => 'route_account',
        '/admin' => 'route_admin_home', '/admin/users' => 'route_admin_users', '/admin/user' => 'route_admin_user', '/admin/users/new' => 'route_admin_new',
        '/admin/leads' => 'route_admin_leads', '/admin/payments' => 'route_admin_payments', '/admin/leaderboard' => 'route_admin_leaderboard',
        '/api/enroll' => 'api_enroll', '/api/leaderboard' => 'api_leaderboard', '/api/progress' => 'api_progress', '/api/razorpay-webhook' => 'api_razorpay',
    ];
    if (isset($routes[$path])) { $routes[$path](); exit; }
    if ($path === '/mentor') redirect('/day/1/class');
    if ($path === '/health') json_out(['ok' => true, 'time' => gmdate('c')]);

    // ---- kaunsa course? default root par, baaki /<slug>/... ----
    $course = (string) cfg('default_course');
    $sub = $path;
    foreach (array_keys((array) cfg('courses')) as $slug) {
        if ($slug !== $course && ($path === "/$slug" || strpos($path, "/$slug/") === 0)) { $course = $slug; $sub = '/' . trim(substr($path, strlen($slug) + 1), '/'); break; }
    }

    // ---- protected files: /pdf/*, /workflows/* ----
    if (preg_match('#^/(pdf|workflows)/([A-Za-z0-9._-]+)$#', $sub, $m)) {
        $rel = $m[1] . '/' . $m[2];
        $file = ROOT . "/storage/$course/$rel";
        if (!is_file($file)) { http_response_code(404); exit('Not found'); }
        if (!is_free_file($course, $rel) && !has_course($course)) {
            if ($m[1] === 'workflows' && strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'text/html') === false) json_out(['ok' => false, 'error' => 'Login + enroll karke download karo'], 403);
            locked_page($course, $path);
        }
        $types = ['pdf' => 'application/pdf', 'json' => 'application/json', 'zip' => 'application/zip', 'csv' => 'text/csv', 'txt' => 'text/plain', 'yml' => 'text/plain', 'sh' => 'text/plain', 'example' => 'text/plain'];
        $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
        header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
        header('Content-Length: ' . filesize($file));
        header('Cache-Control: private, max-age=3600');
        if (isset($_GET['dl']) || in_array($ext, ['zip', 'sh'], true)) header('Content-Disposition: attachment; filename="' . basename($file) . '"');
        readfile($file);
        exit;
    }

    // ---- course page ----
    $file = ROOT . "/content/$course" . ($sub === '/' ? '' : $sub) . ($sub === '/search.json' ? '' : '/index.html');
    if (!is_file($file)) {
        http_response_code(404);
        page('Page nahi mila', '<div class="lock-card"><div class="lock-ic">🧭</div><h1>404 — yeh page nahi mila</h1><p><a class="btn btn-primary" href="/">Home par jao</a></p></div>', ['narrow' => true]);
    }
    $free = is_free_page($course, $sub);
    $access = has_course($course);
    if (!$free && !$access) locked_page($course, $path);

    if ($sub === '/search.json') { header('Content-Type: application/json'); readfile($file); exit; }
    $html = file_get_contents($file);
    $u = current_user();
    $auth = $u
        ? (is_admin() ? '<a href="/admin" class="btn btn-ghost sm hide-sm">⚙️ Admin</a>' : '') . '<a href="/account" class="btn btn-primary sm">👤 ' . e(explode(' ', $u['name'])[0]) . '</a>'
        : '<a href="/login" class="btn btn-ghost sm hide-sm">Login</a><a href="/register" class="btn btn-primary sm">Join</a>';
    $html = preg_replace('#<!--AUTH-->.*?<!--/AUTH-->#s', $auth, $html, 1);
    $lms = ['course' => $course, 'access' => $access, 'user' => $u ? ['name' => $u['name'], 'status' => $u['status']] : null, 'free' => cfg("courses.$course.free", []), 'csrf' => $u ? csrf_token() : null, 'base' => $course === cfg('default_course') ? '' : "/$course"];
    $html = str_replace('</body>', '<script>window.__LMS__=' . json_encode($lms, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) . ';</script></body>', $html);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: private, no-cache');
    echo $html;
} catch (PDOException $ex) {
    http_response_code(500);
    error_log('LMS DB error: ' . $ex->getMessage());
    echo '<h2 style="font-family:sans-serif;text-align:center;margin-top:20vh">Database se connect nahi ho paaya. config.php check karo ya /install.php chalao.</h2>';
}
