<?php
// ============================================================
//  DATABASE SCHEMA — install.php isse tables banata hai (MySQL + SQLite dono)
// ============================================================
function schema_sql(bool $sqlite): array {
    $id = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY';
    $uid = $sqlite ? 'INTEGER' : 'INT UNSIGNED';
    $txt = $sqlite ? 'TEXT' : 'MEDIUMTEXT';
    $tail = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    return [
        "CREATE TABLE IF NOT EXISTS users (
            id $id,
            name VARCHAR(80) NOT NULL,
            email VARCHAR(160) NOT NULL UNIQUE,
            phone VARCHAR(20) NOT NULL DEFAULT '',
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(10) NOT NULL DEFAULT 'student',
            status VARCHAR(10) NOT NULL DEFAULT 'pending',
            note VARCHAR(255) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL,
            approved_at DATETIME NULL,
            last_login_at DATETIME NULL
        )$tail",
        "CREATE TABLE IF NOT EXISTS courses (
            id $id,
            slug VARCHAR(40) NOT NULL UNIQUE,
            title VARCHAR(160) NOT NULL,
            created_at DATETIME NOT NULL
        )$tail",
        "CREATE TABLE IF NOT EXISTS enrollments (
            user_id $uid NOT NULL,
            course_id $uid NOT NULL,
            source VARCHAR(20) NOT NULL DEFAULT 'manual',
            granted_at DATETIME NOT NULL,
            expires_at DATETIME NULL,
            PRIMARY KEY (user_id, course_id)
        )$tail",
        "CREATE TABLE IF NOT EXISTS leads (
            id $id,
            name VARCHAR(80) NOT NULL,
            email VARCHAR(160) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            plan VARCHAR(40) NOT NULL DEFAULT '',
            info $txt,
            ip VARCHAR(45) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL
        )$tail",
        "CREATE TABLE IF NOT EXISTS progress (
            user_id $uid NOT NULL,
            course_id $uid NOT NULL,
            data $txt,
            updated_at DATETIME NOT NULL,
            PRIMARY KEY (user_id, course_id)
        )$tail",
        "CREATE TABLE IF NOT EXISTS leaderboard (
            id VARCHAR(32) NOT NULL PRIMARY KEY,
            name VARCHAR(30) NOT NULL,
            batch VARCHAR(30) NOT NULL DEFAULT '',
            xp INT NOT NULL DEFAULT 0,
            days INT NOT NULL DEFAULT 0,
            badges INT NOT NULL DEFAULT 0,
            level VARCHAR(4) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL
        )$tail",
        "CREATE TABLE IF NOT EXISTS payments (
            id $id,
            provider_id VARCHAR(60) NOT NULL UNIQUE,
            email VARCHAR(160) NOT NULL DEFAULT '',
            phone VARCHAR(20) NOT NULL DEFAULT '',
            amount DECIMAL(10,2) NOT NULL DEFAULT 0,
            status VARCHAR(20) NOT NULL DEFAULT '',
            course_slug VARCHAR(40) NOT NULL DEFAULT '',
            user_id $uid NULL,
            raw $txt,
            created_at DATETIME NOT NULL
        )$tail",
        "CREATE TABLE IF NOT EXISTS login_attempts (
            id $id,
            ip VARCHAR(45) NOT NULL,
            email VARCHAR(160) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL
        )$tail",
    ];
}
