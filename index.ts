// ====== الاتصال بقاعدة البيانات ======
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

export function getDb() {
  const url = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL مش موجود — ضيف رابط قاعدة البيانات في ملف .env أو في إعدادات Netlify"
    );
  }
  const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
  const pool = new Pool({
    connectionString: url,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });
  return drizzle(pool);
}
