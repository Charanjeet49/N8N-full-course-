# Hostinger par course website live karna (PHP + MySQL)

Yeh guide non-technical teacher ke liye hai. Poora kaam hPanel (Hostinger dashboard) se ho jaata hai, koi coding nahi.

## 0. Ek baar ka build (sirf developer / Claude)

```bash
npm install
npm run lms        # dist-lms/ folder + dist-lms.zip banata hai
```

`dist-lms.zip` hi upload karna hai. Isme website, PHP login system, PDFs aur workflows sab hai.

## 1. Database banao (2 minute)

1. hPanel → **Websites → Manage → Databases → MySQL Databases**
2. Database name, username, password bharo → **Create**
3. Teeno cheezein (poora naam `u123456789_...` ke saath) kahin note kar lo.

## 2. Website PHP par karo

Abhi site Node.js web app hai. Naya system PHP par chalta hai:

- Agar Node.js app wali website hai, to hPanel mein us Node.js app ko **stop/delete** karo (ya naya domain/subdomain lo), taaki `public_html` normal PHP site ki tarah chale.
- PHP version: hPanel → **Advanced → PHP Configuration** → **PHP 8.1 ya upar** chuno.

## 3. Files upload karo

1. hPanel → **Files → File Manager → public_html**
2. Purani files hata do (backup chahiye to pehle download kar lo).
3. `dist-lms.zip` upload karo → right click → **Extract** → files seedhe `public_html` mein honi chahiye (`index.php`, `.htaccess`, `app/`, `content/`, `storage/`...).

## 4. config.php banao

1. `public_html` mein `config.sample.php` ko **copy** karo, naam `config.php` rakho.
2. Edit karke yeh bharo:
   - `site_url` → aapka domain, jaise `https://adifyskills.com`
   - `db` → name, user, pass (Step 1 wale). `host` = `localhost` hi rehne do.
   - `admin_notify_email` → naya student aaye to email yahan (optional)
   - `price`, `payment_link` → course price aur Razorpay payment page link (optional)
3. Save.

## 5. Install (admin account)

1. Browser mein kholo: `https://AAPKA-DOMAIN/install.php`
2. Apna naam, email, password daalo → **Install**
3. Ho gaya! Ab File Manager se **`install.php` delete kar do** (safety).

## 6. Roz ka kaam (Admin panel)

Login: `https://AAPKA-DOMAIN/login` → upar **Admin** menu.

- **Dashboard** → naye "Pending" students, ek click mein **Approve**.
- **Students** → search, **Give access / Remove access / Block**, expiry date, password reset, note.
- **+ Add student** → payment cash/UPI mein mila? Khud student bana do, password bata do.
- **Leads** → enroll form wale log (CSV download).
- **Payments** → Razorpay se aaye payments.

Student flow: student `/register` par account banata hai → "Pending" → aap approve karte ho → wo login karke saare 25 din, Class Mode, PDFs, workflows dekh sakta hai. Bina login ke sirf Home, Day 1–2, Projects list, Nodes khule hain (config mein `free` se badal sakte ho).

## 7. Razorpay auto-access (optional, baad mein)

1. Razorpay → **Payment Pages** → page banao (email field zaroori) → link `payment_link` mein daalo.
2. Razorpay → **Settings → Webhooks → Add**: URL `https://AAPKA-DOMAIN/api/razorpay-webhook`, event **payment.captured**, ek secret likho.
3. Wahi secret `config.php` ke `razorpay_webhook_secret` mein daalo.

Ab jo student pay karega, same email se register karte hi access automatic mil jaayega.

## 8. Naya course jodna (2nd, 3rd course)

1. Naye course ka content generator se export karo → `content/<slug>/` aur `storage/<slug>/` folders.
2. `config.php` → `courses` mein nayi entry (`title`, `price`, `free`, `free_files`).
3. Course `https://AAPKA-DOMAIN/<slug>/...` par khulega; admin panel se har student ko alag-alag course access do.

## Problem aaye to

- **"Database connect nahi hua"** → config.php mein name/user/pass dobara check karo (poora `u123..._` prefix).
- **Har page 404** → `.htaccess` file upload hui ya nahi (File Manager → Settings → "Show hidden files").
- **Password bhool gaye (admin)** → phpMyAdmin se kisi doosre admin se reset, ya developer se bolo.
