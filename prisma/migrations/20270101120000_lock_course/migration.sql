-- Poora course sirf approved students ke liye: koi free page/file nahi (admin Courses page se baad mein badal sakte hain)
UPDATE `Course` SET `freePaths` = JSON_ARRAY(), `freeFiles` = JSON_ARRAY() WHERE `slug` = 'n8n';
