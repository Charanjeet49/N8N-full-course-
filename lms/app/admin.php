<?php
// ============================================================
//  ADMIN PANEL — students approve / block, course access, enquiries, payments
// ============================================================

function course_options(string $sel = ''): string {
    $o = '';
    foreach ((array) cfg('courses', []) as $slug => $c) $o .= '<option value="' . e($slug) . '"' . ($slug === $sel ? ' selected' : '') . '>' . e($c['title']) . '</option>';
    return $o;
}
function sync_courses(): void { foreach (array_keys((array) cfg('courses', [])) as $slug) course_id((string) $slug); }

function route_admin_home(): void {
    require_admin();
    sync_courses();
    $c = fn($sql, $a = []) => (int) (one($sql, $a)['n'] ?? 0);
    $stats = [
        ['👥', 'Students', $c("SELECT COUNT(*) n FROM users WHERE role = 'student'")],
        ['⏳', 'Pending approval', $c("SELECT COUNT(*) n FROM users WHERE status = 'pending'")],
        ['✅', 'Approved', $c("SELECT COUNT(*) n FROM users WHERE status = 'approved' AND role = 'student'")],
        ['📥', 'Enquiries (7 din)', $c('SELECT COUNT(*) n FROM leads WHERE created_at >= ?', [gmdate('Y-m-d H:i:s', time() - 7 * 86400)])],
    ];
    $pending = q("SELECT * FROM users WHERE status = 'pending' ORDER BY id DESC LIMIT 20")->fetchAll();
    $rows = $pending ? implode('', array_map(fn($u) => '<tr><td><b>' . e($u['name']) . '</b><small>' . e($u['email']) . '</small></td><td><a href="https://wa.me/' . e(preg_replace('/\D/', '', strlen(preg_replace('/\D/', '', $u['phone'])) === 10 ? '91' . $u['phone'] : $u['phone'])) . '" target="_blank" rel="noopener">' . e($u['phone']) . '</a></td><td>' . e(local_time($u['created_at'])) . '</td><td class="act">'
        . '<form method="post" action="/admin/user" class="inline">' . csrf_field() . '<input type="hidden" name="id" value="' . (int) $u['id'] . '"><input type="hidden" name="back" value="/admin"><select name="course">' . course_options((string) cfg('default_course')) . '</select><button name="action" value="approve" class="btn btn-primary sm">✅ Approve</button><button name="action" value="block" class="btn btn-link sm danger">Block</button></form></td></tr>', $pending))
        : '<tr><td colspan="4" class="mut">🎉 Koi pending student nahi.</td></tr>';
    page('Admin', '<div class="adm-head"><h1>📊 Admin dashboard</h1><a class="btn btn-primary sm" href="/admin/users/new">➕ Student add karo</a></div>'
        . '<div class="adm-stats">' . implode('', array_map(fn($s) => '<div class="card"><span>' . $s[0] . '</span><b>' . $s[2] . '</b><small>' . $s[1] . '</small></div>', $stats)) . '</div>'
        . '<h2 class="acc-h">⏳ Approval ke liye wait kar rahe</h2><div class="tbl-wrap"><table class="adm-tbl"><thead><tr><th>Student</th><th>Phone</th><th>Registered</th><th>Action</th></tr></thead><tbody>' . $rows . '</tbody></table></div>'
        . '<p class="mut sm">💡 Tip: Approve karte hi student ko email jaata hai (agar hosting par mail on hai) aur uska course turant khul jaata hai.</p>', ['admin' => true, 'tab' => 'home']);
}

function route_admin_users(): void {
    require_admin();
    $st = in_array($_GET['status'] ?? '', ['pending', 'approved', 'blocked'], true) ? $_GET['status'] : '';
    $qq = trim((string) ($_GET['q'] ?? ''));
    $where = []; $args = [];
    if ($st) { $where[] = 'status = ?'; $args[] = $st; }
    if ($qq !== '') { $where[] = '(name LIKE ? OR email LIKE ? OR phone LIKE ?)'; array_push($args, "%$qq%", "%$qq%", "%$qq%"); }
    $users = q('SELECT * FROM users' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY id DESC LIMIT 500', $args)->fetchAll();
    $tabs = '';
    foreach (['' => 'Sab', 'pending' => '⏳ Pending', 'approved' => '✅ Approved', 'blocked' => '⛔ Blocked'] as $k => $t) $tabs .= '<a href="/admin/users?status=' . $k . '" class="' . ($st === $k ? 'on' : '') . '">' . $t . '</a>';
    $rows = implode('', array_map(function ($u) {
        $courses = user_courses((int) $u['id']);
        $cl = $courses ? implode(' ', array_map(fn($c) => '<span class="pill c">' . e($c['title']) . ($c['expires_at'] ? ' · till ' . e(substr(local_time($c['expires_at']), 0, 11)) : '') . '</span>', $courses)) : '<span class="mut sm">—</span>';
        return '<tr><td><b>' . e($u['name']) . ($u['role'] === 'admin' ? ' <span class="pill c">admin</span>' : '') . '</b><small>' . e($u['email']) . ' · ' . e($u['phone']) . '</small>' . ($u['note'] ? '<small>📝 ' . e($u['note']) . '</small>' : '') . '</td><td>' . status_pill($u['status']) . '</td><td>' . $cl . '</td><td class="sm">' . e(local_time($u['last_login_at'])) . '</td><td><a class="btn btn-ghost sm" href="/admin/user?id=' . (int) $u['id'] . '">Manage →</a></td></tr>';
    }, $users)) ?: '<tr><td colspan="5" class="mut">Koi student nahi mila.</td></tr>';
    page('Students', '<div class="adm-head"><h1>👥 Students</h1><a class="btn btn-primary sm" href="/admin/users/new">➕ Add student</a></div>'
        . '<div class="adm-filter"><div class="adm-tabs">' . $tabs . '</div><form method="get" class="adm-search"><input type="hidden" name="status" value="' . e($st) . '"><input type="search" name="q" value="' . e($qq) . '" placeholder="Naam, email ya phone…"><button class="btn btn-ghost sm">Search</button></form></div>'
        . '<div class="tbl-wrap"><table class="adm-tbl"><thead><tr><th>Student</th><th>Status</th><th>Courses</th><th>Last login</th><th></th></tr></thead><tbody>' . $rows . '</tbody></table></div>', ['admin' => true, 'tab' => 'users']);
}

function route_admin_user(): void {
    $me = require_admin();
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_check();
        $id = (int) ($_POST['id'] ?? 0);
        $u = one('SELECT * FROM users WHERE id = ?', [$id]);
        $back = safe_next($_POST['back'] ?? ('/admin/user?id=' . $id));
        if (!$u) { flash('Student nahi mila.', 'err'); redirect('/admin/users'); }
        $course = array_key_exists($_POST['course'] ?? '', (array) cfg('courses')) ? $_POST['course'] : (string) cfg('default_course');
        $exp = !empty($_POST['expires']) ? gmdate('Y-m-d H:i:s', strtotime($_POST['expires'] . ' 23:59:59 ' . cfg('timezone'))) : null;
        switch ($_POST['action'] ?? '') {
            case 'approve':
                approve_user($id, $course, 'manual', $exp);
                send_mail($u['email'], 'Aapka course access on ho gaya 🎉', "Namaste {$u['name']},\n\nAapka account approve ho gaya hai. Login karke course shuru karo:\n" . cfg('site_url') . "/login\n\n— " . cfg('site_name'));
                notify_webhook('student.approved', ['name' => $u['name'], 'email' => $u['email'], 'phone' => $u['phone'], 'course' => $course]);
                flash("✅ {$u['name']} approve ho gaya."); break;
            case 'grant': grant_course($id, $course, 'manual', $exp); flash('Course access diya ✅'); break;
            case 'revoke': revoke_course($id, $course); flash('Course access hata diya.'); break;
            case 'block': if ($id === (int) $me['id']) { flash('Khud ko block nahi kar sakte 🙂', 'err'); break; } q("UPDATE users SET status = 'blocked' WHERE id = ?", [$id]); flash("⛔ {$u['name']} block ho gaya."); break;
            case 'pending': q("UPDATE users SET status = 'pending' WHERE id = ?", [$id]); flash('Status pending kar diya.'); break;
            case 'unblock': q("UPDATE users SET status = 'approved' WHERE id = ?", [$id]); flash('Unblock ho gaya ✅'); break;
            case 'note': q('UPDATE users SET note = ? WHERE id = ?', [mb_substr(trim((string) ($_POST['note'] ?? '')), 0, 255), $id]); flash('Note save ✅'); break;
            case 'reset':
                $tmp = substr(str_replace(['+', '/', '='], '', base64_encode(random_bytes(9))), 0, 10);
                q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($tmp, PASSWORD_DEFAULT), $id]);
                flash("🔑 Naya password: $tmp — student ko WhatsApp kar do (login ke baad woh badal sakta hai)."); break;
            case 'make_admin': q("UPDATE users SET role = 'admin', status = 'approved' WHERE id = ?", [$id]); flash('Ab yeh bhi admin hai.'); break;
        }
        redirect($back);
    }
    $id = (int) ($_GET['id'] ?? 0);
    $u = one('SELECT * FROM users WHERE id = ?', [$id]);
    if (!$u) { flash('Student nahi mila.', 'err'); redirect('/admin/users'); }
    $courses = user_courses($id);
    $form = fn($action, $label, $cls = 'btn btn-ghost sm', $extra = '') => '<form method="post" class="inline">' . csrf_field() . '<input type="hidden" name="id" value="' . $id . '">' . $extra . '<button name="action" value="' . $action . '" class="' . $cls . '">' . $label . '</button></form>';
    $wa = preg_replace('/\D/', '', $u['phone']); if (strlen($wa) === 10) $wa = '91' . $wa;
    $cl = $courses ? implode('', array_map(fn($c) => '<li><b>' . e($c['title']) . '</b> <small>(' . e($c['source']) . ', ' . e(local_time($c['granted_at'])) . ($c['expires_at'] ? ', till ' . e(local_time($c['expires_at'])) : ', lifetime') . ')</small> ' . $form('revoke', 'Hatao', 'btn btn-link sm danger', '<input type="hidden" name="course" value="' . e($c['slug']) . '">') . '</li>', $courses)) : '<li class="mut">Koi course nahi.</li>';
    page($u['name'], '<p><a href="/admin/users">← Students</a></p><div class="adm-head"><div><h1>' . e($u['name']) . '</h1><p class="mut">' . e($u['email']) . ' · <a href="https://wa.me/' . e($wa) . '" target="_blank" rel="noopener">💬 ' . e($u['phone']) . '</a> · Joined ' . e(local_time($u['created_at'])) . '</p></div>' . status_pill($u['status']) . '</div>'
        . '<div class="grid g2"><div class="card"><h3>🎓 Course access</h3><ul class="adm-courses">' . $cl . '</ul>'
        . '<form method="post" class="lms-form row">' . csrf_field() . '<input type="hidden" name="id" value="' . $id . '"><label class="lms-field"><span>Course</span><select name="course">' . course_options((string) cfg('default_course')) . '</select></label><label class="lms-field"><span>Valid till (optional)</span><input type="date" name="expires"></label>'
        . '<button name="action" value="' . ($u['status'] === 'approved' ? 'grant' : 'approve') . '" class="btn btn-primary sm">' . ($u['status'] === 'approved' ? '➕ Access do' : '✅ Approve + access do') . '</button></form></div>'
        . '<div class="card"><h3>⚙️ Actions</h3><div class="adm-actions">'
        . ($u['status'] === 'blocked' ? $form('unblock', '✅ Unblock') : $form('block', '⛔ Block', 'btn btn-ghost sm danger'))
        . ($u['status'] === 'approved' ? $form('pending', '⏳ Pending karo') : '')
        . $form('reset', '🔑 Password reset') . ($u['role'] !== 'admin' ? $form('make_admin', '👑 Admin banao', 'btn btn-link sm') : '') . '</div>'
        . '<form method="post" class="lms-form">' . csrf_field() . '<input type="hidden" name="id" value="' . $id . '"><label class="lms-field"><span>Note (payment details, batch…)</span><input name="note" value="' . e($u['note']) . '" maxlength="255"></label><button name="action" value="note" class="btn btn-ghost sm">Save note</button></form></div></div>', ['admin' => true, 'tab' => 'users']);
}

function route_admin_new(): void {
    require_admin();
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        csrf_check();
        $email = strtolower(trim((string) ($_POST['email'] ?? '')));
        $pass = (string) ($_POST['password'] ?? '');
        if ($pass === '') $pass = substr(str_replace(['+', '/', '='], '', base64_encode(random_bytes(9))), 0, 10);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen(trim((string) $_POST['name'])) < 2) flash('Naam aur sahi email zaroori hai.', 'err');
        elseif (one('SELECT id FROM users WHERE email = ?', [$email])) flash('Is email ka student pehle se hai.', 'err');
        else {
            q('INSERT INTO users (name, email, phone, password_hash, role, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [mb_substr(trim((string) $_POST['name']), 0, 80), $email, substr(preg_replace('/[^\d+ ]/', '', (string) ($_POST['phone'] ?? '')), 0, 20), password_hash($pass, PASSWORD_DEFAULT), 'student', 'pending', mb_substr(trim((string) ($_POST['note'] ?? '')), 0, 255), now()]);
            $id = (int) db()->lastInsertId();
            $course = array_key_exists($_POST['course'] ?? '', (array) cfg('courses')) ? $_POST['course'] : (string) cfg('default_course');
            $exp = !empty($_POST['expires']) ? gmdate('Y-m-d H:i:s', strtotime($_POST['expires'] . ' 23:59:59 ' . cfg('timezone'))) : null;
            approve_user($id, $course, 'manual', $exp);
            flash("✅ Student add ho gaya. Login: $email · Password: $pass — yeh WhatsApp kar do.");
            redirect('/admin/user?id=' . $id);
        }
        redirect('/admin/users/new');
    }
    page('Add student', '<h1>➕ Student manually add karo</h1><p class="mut">Cash/UPI payment wale students ke liye. Account turant approved banega.</p><div class="card narrow-card"><form method="post" class="lms-form">' . csrf_field()
        . field('name', 'Naam', 'text', '', ['required' => 1]) . field('email', 'Email (login ID)', 'email', '', ['required' => 1]) . field('phone', 'WhatsApp number', 'tel')
        . field('password', 'Password (khaali chhodo = auto generate)', 'text')
        . '<label class="lms-field"><span>Course</span><select name="course">' . course_options((string) cfg('default_course')) . '</select></label>'
        . '<label class="lms-field"><span>Access valid till (optional)</span><input type="date" name="expires"></label>'
        . field('note', 'Note (jaise: UPI ₹14,999 paid, Batch Jan)', 'text')
        . '<button class="btn btn-primary">Add + approve</button></form></div>', ['admin' => true, 'tab' => 'new']);
}

function route_admin_leads(): void {
    require_admin();
    if (($_GET['format'] ?? '') === 'csv') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="enquiries-' . date('Y-m-d') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['date', 'name', 'email', 'phone', 'plan', 'details']);
        foreach (q('SELECT * FROM leads ORDER BY id DESC')->fetchAll() as $l) fputcsv($out, [local_time($l['created_at']), $l['name'], $l['email'], $l['phone'], $l['plan'], $l['info']]);
        exit;
    }
    $leads = q('SELECT * FROM leads ORDER BY id DESC LIMIT 300')->fetchAll();
    $rows = implode('', array_map(function ($l) {
        $info = json_decode((string) $l['info'], true) ?: [];
        $wa = preg_replace('/\D/', '', $l['phone']); if (strlen($wa) === 10) $wa = '91' . $wa;
        return '<tr><td><b>' . e($l['name']) . '</b><small>' . e($l['email']) . '</small></td><td><a href="https://wa.me/' . e($wa) . '" target="_blank" rel="noopener">💬 ' . e($l['phone']) . '</a></td><td>' . e($l['plan']) . '</td><td class="sm">' . e(trim(($info['profile'] ?? '') . ' ' . ($info['goal'] ?? ''))) . '</td><td class="sm">' . e(local_time($l['created_at'])) . '</td></tr>';
    }, $leads)) ?: '<tr><td colspan="5" class="mut">Abhi koi enquiry nahi.</td></tr>';
    page('Enquiries', '<div class="adm-head"><h1>📥 Enquiries (website form)</h1><a class="btn btn-ghost sm" href="/admin/leads?format=csv">⬇ Excel/CSV</a></div><div class="tbl-wrap"><table class="adm-tbl"><thead><tr><th>Naam</th><th>Phone</th><th>Plan</th><th>Details</th><th>Kab</th></tr></thead><tbody>' . $rows . '</tbody></table></div>', ['admin' => true, 'tab' => 'leads']);
}

function route_admin_payments(): void {
    require_admin();
    $p = q('SELECT p.*, u.name AS uname FROM payments p LEFT JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 300')->fetchAll();
    $rows = implode('', array_map(fn($x) => '<tr><td><code>' . e($x['provider_id']) . '</code></td><td>' . e($x['email']) . '<small>' . e($x['phone']) . '</small></td><td>₹' . e(number_format((float) $x['amount'], 0)) . '</td><td>' . e($x['status']) . '</td><td>' . ($x['uname'] ? '✅ ' . e($x['uname']) : '<span class="mut sm">Register ka wait</span>') . '</td><td class="sm">' . e(local_time($x['created_at'])) . '</td></tr>', $p)) ?: '<tr><td colspan="6" class="mut">Koi Razorpay payment nahi aayi. (Webhook secret config.php mein set karo.)</td></tr>';
    page('Payments', '<h1>💳 Razorpay payments</h1><p class="mut">Payment ke email se account mile to student auto-approve hota hai. Na mile to jab woh usi email se register karega, tab approve ho jayega.</p><div class="tbl-wrap"><table class="adm-tbl"><thead><tr><th>Payment ID</th><th>Email</th><th>Amount</th><th>Status</th><th>Student</th><th>Kab</th></tr></thead><tbody>' . $rows . '</tbody></table></div>', ['admin' => true, 'tab' => 'payments']);
}

function route_admin_leaderboard(): void {
    require_admin();
    if ($_SERVER['REQUEST_METHOD'] === 'POST') { csrf_check(); q('DELETE FROM leaderboard WHERE id = ?', [(string) ($_POST['id'] ?? '')]); flash('Entry hata di.'); redirect('/admin/leaderboard'); }
    $rows = implode('', array_map(fn($r) => '<tr><td><b>' . e($r['name']) . '</b></td><td>' . e($r['batch']) . '</td><td>' . (int) $r['xp'] . '</td><td>' . (int) $r['days'] . '</td><td><form method="post" class="inline">' . csrf_field() . '<input type="hidden" name="id" value="' . e($r['id']) . '"><button class="btn btn-link sm danger">Hatao</button></form></td></tr>', q('SELECT * FROM leaderboard ORDER BY xp DESC LIMIT 300')->fetchAll())) ?: '<tr><td colspan="5" class="mut">Leaderboard khaali hai.</td></tr>';
    page('Leaderboard', '<h1>🏆 Leaderboard moderation</h1><div class="tbl-wrap"><table class="adm-tbl"><thead><tr><th>Naam</th><th>Batch</th><th>XP</th><th>Days</th><th></th></tr></thead><tbody>' . $rows . '</tbody></table></div>', ['admin' => true, 'tab' => 'lb']);
}
