import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

export const dynamic = "force-dynamic";

// بيانات مسمط أشرف التجريبية
const ASHRAF = {
  slug: "masmat-ashraf",
  name: "مسمط أشرف",
  tagline: "كبدة جملي • طواجن • لحمة محمرة",
  phone: "01091072229",
  whatsapp: "201091072229",
  address: "البلسم، المطرية البحرية، القاهرة",
  mapsUrl: "https://maps.app.goo.gl/1mSTDFQB1x3nZgAM7",
  cover: "/images/cover.jpg",
  currency: "ج.م",
  openHour: 13,
  closeHour: 2,
  hoursText: "🕐 مفتوحين يوميًا من 1 الضهر حتى 2 صباحًا",
  deliveryText: "🛵 توصيل داخل المطرية — عين شمس — الزيتون",
};

const ITEMS = [
  ["كبدة وسجق", "كبدة إسكندراني", "كبدة جملي طازة بالفلفل والشطة والثوم على الطاسة", 280, "/images/kebda.jpg", null, "الأكثر طلبًا 🔥", 1],
  ["كبدة وسجق", "كبدة بالسجق البلدي", "كبدة جملي مع قطع السجق البلدي المحمر", 300, "/images/kebda.jpg", null, null, 2],
  ["كبدة وسجق", "سجق بلدي محمر", "سجق بلدي على الطاسة بالطماطم والفلفل", 220, "/images/sojok.jpg", null, null, 3],
  ["كبدة وسجق", "ممبار محمر", "ممبار بلدي محمر بالخلطة الخاصة", 180, "/images/sojok.jpg", null, null, 4],
  ["طواجن", "طاجن لحمة محمرة", "لحمة بلدي مستوية على نار هادية بصلصة غنية", 260, "/images/tagen.jpg", null, "طلبه مضمون 👌", 5],
  ["طواجن", "طاجن عكاوي بالبصل", "عكاوي بلدي بالبصل والصلصة على الطريقة البلدي", 300, "/images/tagen.jpg", null, null, 6],
  ["طواجن", "طاجن فريك باللحمة", "فريك أخضر بقطع اللحمة البلدي", 220, "/images/tagen.jpg", null, null, 7],
  ["حواوشي ومشويات", "حواوشي بلدي", "عيش بلدي محشو لحمة مفرومة بالبهارات، محمر على الفحم", 120, "/images/hawawshi.jpg", null, null, 8],
  ["حواوشي ومشويات", "حواوشي سفرة", "حواوشي بالخلطة الخاصة + جبنة (اختياري)", 150, "/images/hawawshi.jpg", null, null, 9],
  ["إضافات", "أرز بالشعرية", null, 40, null, "🍚", null, 10],
  ["إضافات", "سلطة خضراء", null, 20, null, "🥗", null, 11],
  ["إضافات", "طحينة", null, 15, null, "🥣", null, 12],
  ["إضافات", "مشروب غازي", null, 25, null, "🥤", null, 13],
];

const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS restaurants (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT,
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  maps_url TEXT,
  cover TEXT,
  currency TEXT DEFAULT 'ج.م',
  open_hour INTEGER DEFAULT 13,
  close_hour INTEGER DEFAULT 2,
  hours_text TEXT,
  delivery_text TEXT
);
CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  cat TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL,
  img TEXT,
  emoji TEXT,
  badge TEXT,
  available INTEGER DEFAULT 1,
  sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  payload JSONB NOT NULL,
  total INTEGER NOT NULL,
  customer_name TEXT,
  customer_addr TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL
);`;

export async function GET(req: NextRequest) {
  // حماية بمفتاح الإدارة
  if (req.nextUrl.searchParams.get("key") !== process.env.ADMIN_KEY) {
    return new NextResponse("ممنوع — مفتاح الإدارة غلط", { status: 401 });
  }

  const url = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
  if (!url) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL مش موجود في الإعدادات" },
      { status: 500 }
    );
  }

  const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
  const pool = new Pool({
    connectionString: url,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  try {
    // 1) إنشاء الجداول
    await pool.query(CREATE_TABLES);

    // 2) إدخال المطعم (أو تحديث بياناته لو موجود)
    await pool.query(
      `INSERT INTO restaurants (slug,name,tagline,phone,whatsapp,address,maps_url,cover,currency,open_hour,close_hour,hours_text,delivery_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (slug) DO UPDATE SET
         name=$2,tagline=$3,phone=$4,whatsapp=$5,address=$6,maps_url=$7,cover=$8,
         currency=$9,open_hour=$10,close_hour=$11,hours_text=$12,delivery_text=$13`,
      [
        ASHRAF.slug, ASHRAF.name, ASHRAF.tagline, ASHRAF.phone, ASHRAF.whatsapp,
        ASHRAF.address, ASHRAF.mapsUrl, ASHRAF.cover, ASHRAF.currency,
        ASHRAF.openHour, ASHRAF.closeHour, ASHRAF.hoursText, ASHRAF.deliveryText,
      ]
    );
    const { rows } = await pool.query(
      "SELECT id FROM restaurants WHERE slug=$1",
      [ASHRAF.slug]
    );
    const rid = rows[0].id;

    // 3) تعبئة الأصناف (بنعيد بنائها كل مرة)
    await pool.query("DELETE FROM items WHERE restaurant_id=$1", [rid]);
    for (const [cat, name, desc, price, img, emoji, badge, sort] of ITEMS) {
      await pool.query(
        `INSERT INTO items (restaurant_id,cat,name,description,price,img,emoji,badge,available,sort)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,$9)`,
        [rid, cat, name, desc, price, img, emoji, badge, sort]
      );
    }

    await pool.end();
    return NextResponse.json({
      ok: true,
      message: "✅ قاعدة البيانات جاهزة وبيانات مسمط أشرف اتعبّت",
      menuUrl: `/${ASHRAF.slug}`,
      items: ITEMS.length,
    });
  } catch (e) {
    await pool.end();
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
