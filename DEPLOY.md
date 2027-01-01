# Hostinger par LMS live karna (Next.js + MySQL)

Yeh guide non-technical teacher ke liye hai. Saara kaam hPanel (Hostinger dashboard) se hota hai. Koi coding nahi, koi VPS nahi.

**Aapko chahiye:** Hostinger Business web hosting (Node.js support wala), GitHub account jisme yeh repository hai, aur 20 minute.

---

## Step 1: MySQL database banao (2 minute)

1. hPanel → **Websites → Manage → Databases → MySQL Databases**
2. Database name, username, password bharo → **Create**
3. Teeno cheezein note kar lo (poora naam, jaise `u123456789_lms`).

Ab apna **DATABASE_URL** aise banao:

```
mysql://USERNAME:PASSWORD@127.0.0.1:3306/DATABASE_NAME
```

Example: `mysql://u123456789_admin:MyPass2027@127.0.0.1:3306/u123456789_lms`

> Password mein `@ : / # ?` jaise symbols hain to password badal lo (sirf letters + numbers), warna URL toot jaata hai.

## Step 2: Node.js Web App banao (GitHub se)

1. hPanel → **Websites → Add website → Node.js Web App** (ya Node.js Apps section)
2. **Import Git repository** → GitHub connect karo → yeh repository chuno (branch: `main`)
3. Framework: **Next.js** (Hostinger khud pehchaan leta hai). Node version: **22.x**
4. Build command: `npm run build` (default rehne do). Start: Hostinger khud chalata hai.

## Step 3: Environment variables daalo

Setup ke "Environment variables" step mein (ya baad mein Node.js dashboard → Environment variables) yeh daalo:

| Key | Value |
|---|---|
| `DATABASE_URL` | Step 1 wala URL |
| `SESSION_SECRET` | Koi bhi 64 random characters (jaise password generator se) |
| `INSTALL_KEY` | Ek aur lamba secret (sirf pehli baar admin banane ke liye) |
| `SITE_URL` | `https://aapka-domain.com` |
| `N8N_WEBHOOK_URL` | *(optional)* naye registration / lead par apna n8n webhook |

Save karte hi Hostinger build chalayega. Build ke andar hi database ki saari tables apne aap ban jaati hain (`prisma migrate deploy`).

## Step 4: Pehla admin banao

1. Build complete hone ke baad kholo: `https://aapka-domain.com/install`
2. `INSTALL_KEY` wala secret, apna naam, email aur password (min 10) daalo → **Install karo**
3. Aap seedha **Admin panel** mein pahunch jaoge. n8n course bhi apne aap ban jaata hai.

Yeh page admin banne ke baad apne aap band ho jaata hai.

## Step 5: Domain

Node.js dashboard → **Domains** se apna domain (jaise `adifyskills.com`) connect karo. `www` ko main domain par redirect rakho (ek hi process chalega, hosting ki limit bachegi).

---

## Roz ka kaam (Admin panel: `/admin`)

- **Overview**: naye pending students, aaj kitne active, is hafte kitni padhai hui.
- **Approvals**: student register karta hai → "Pending" → ek click **Approve** (course access bhi mil jaata hai).
- **Students**: search, course access do/hatao, expiry date, block, password reset (WhatsApp par bhejne ka button), private note, poori activity.
- **Add student**: cash/UPI fees mili? Seedha active student banao.
- **Analytics**: funnel (register → approve → padhna shuru → complete), roz active students, din-wise completion, kis din students atak rahe hain, kis waqt padhte hain.
- **Leads**: home page enroll form wale log + CSV download.
- **Courses**: price, free preview pages, publish/hide, naya course.

**Student flow:** `/register` → Pending → aap approve karo → student ko dashboard, 25 din, Class Mode, PDFs, projects, templates sab khul jaata hai. Bina approval ke sirf Home, Day 1–2, projects list, nodes, templates dikhte hain (Admin → Courses → "Free pages" se badal sakte ho).

## Update kaise karein

Code GitHub ki `main` branch par push hote hi Hostinger (auto-deploy on) naya build chala deta hai. Content (lessons, projects, price) `engine/` folder mein hai.

## Naya course jodna (2nd, 3rd course)

1. Naye course ka content generator `engine/` jaisa banao jo `.content/<slug>/` likhe, aur files `storage/<slug>/pdf`, `storage/<slug>/workflows` mein.
2. Admin → Courses → **Naya course** (same slug).
3. Course `https://domain.com/c/<slug>` par khulega. Har student ko alag-alag course access do.

## Problem aaye to

| Problem | Kya karein |
|---|---|
| Build fail: "Database migration fail hua" | `DATABASE_URL` mein username / password / database naam check karo. Host `127.0.0.1` hi rakho. |
| `/install` par "Database connect nahi hua" | Same. Env variable save karke **Restart** karo. |
| `/install` par "INSTALL_KEY set nahi hai" | Env variable add karo, restart karo. |
| 503 error | Hosting ki process limit. Doosri Node.js apps band karo, www redirect check karo, restart karo. |
| Login ke baad turant logout | Site `https://` par khulni chahiye (secure cookie). SSL on karo. |
| Admin password bhool gaye | Doosre admin se reset karao. Koi admin nahi bacha to developer se database mein naya admin banwao. |
