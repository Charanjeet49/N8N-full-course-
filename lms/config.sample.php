<?php
// ============================================================
//  LMS CONFIG — is file ko copy karke "config.php" naam do aur apni details bharo.
//  config.php kabhi GitHub par mat daalna (usme database password hai).
// ============================================================
return [
    // ---- Site ----
    'site_name'  => 'AdifySkills',
    'site_url'   => 'https://adifyskills.com',      // bina last slash
    'timezone'   => 'Asia/Kolkata',
    'whatsapp'   => '918383891716',                  // country code ke saath, bina +
    'support_email' => 'info@adifyskills.com',

    // ---- Database (Hostinger → Databases → MySQL Databases) ----
    // Hostinger PHP par host "localhost" hi rakho.
    'db' => [
        'driver' => 'mysql',            // 'mysql' (Hostinger) ya 'sqlite' (local testing)
        'host'   => 'localhost',
        'port'   => 3306,
        'name'   => 'u123456789_lms',   // Database name
        'user'   => 'u123456789_admin', // Database user
        'pass'   => 'CHANGE_ME',        // Database password
        'sqlite_path' => __DIR__ . '/storage/lms.sqlite',
    ],

    // ---- Emails (optional) ----
    // Naya student register kare to is email par khabar aayegi (PHP mail()).
    'admin_notify_email' => '',
    // Apna n8n webhook URL — har naya registration / lead / payment yahan POST hoga (optional).
    'n8n_webhook_url' => '',

    // ---- Razorpay (optional) ----
    // Razorpay Dashboard → Payment Pages se link banao. Locked pages par "Pay now" button yahi kholega.
    // Webhook: Razorpay → Settings → Webhooks → URL = https://YOUR-DOMAIN/api/razorpay-webhook , event: payment.captured
    'razorpay_webhook_secret' => '',   // khaali = auto-approve band (sirf manual approval)

    // ---- Courses ----
    // Naya course jodna ho to yahan ek entry + content/<slug>/ folder. Default course root (/) par khulta hai,
    // baaki courses /<slug>/... par.
    'default_course' => 'n8n',
    'courses' => [
        'n8n' => [
            'title' => 'n8n AI Automation Mastery (25 Days)',
            'price' => '₹14,999',
            'payment_link' => '',   // Razorpay payment page link (optional)
            // Bina login ke kya khula rahe (wildcard * chalta hai)
            'free' => ['/', '/setup', '/nodes', '/docs', '/projects', '/day/1', '/day/2', '/day/1/class', '/day/2/class', '/leaderboard', '/search.json'],
            // Bina login ke kaunsi files download ho sakein
            'free_files' => ['pdf/day-01-*', 'pdf/day-02-*', 'workflows/day-01-*', 'workflows/day-02-*', 'workflows/sample-*'],
        ],
    ],
];
