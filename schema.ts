// ====== جداول قاعدة البيانات ======
import { pgTable, serial, integer, text, jsonb, timestamp } from "drizzle-orm/pg-core";

// المطاعم
export const restaurants = pgTable("restaurants", {
  id: serial("id").primaryKey(),
  slug: text("slug").unique().notNull(),          // الرابط: /masmat-ashraf
  name: text("name").notNull(),
  tagline: text("tagline"),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  address: text("address"),
  mapsUrl: text("maps_url"),
  cover: text("cover"),
  currency: text("currency").default("ج.م"),
  openHour: integer("open_hour").default(13),
  closeHour: integer("close_hour").default(2),
  hoursText: text("hours_text"),
  deliveryText: text("delivery_text"),
});

// أصناف المنيو
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id")
    .references(() => restaurants.id)
    .notNull(),
  cat: text("cat").notNull(),                      // القسم (كبدة وسجق / طواجن ...)
  name: text("name").notNull(),
  description: text("description"),
  price: integer("price").notNull(),               // بالجنيه
  img: text("img"),                                // مسار الصورة /images/xx.jpg
  emoji: text("emoji"),                            // بديل شكلي لو مفيش صورة
  badge: text("badge"),                            // شارة زي "الأكثر طلبًا"
  available: integer("available").default(1),      // 1 متاح — 0 خلص النهارده
  sort: integer("sort").default(0),
});

// الطلبات (بتتسجل لحظة ضغط "اطلب على واتساب")
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  restaurantId: integer("restaurant_id")
    .references(() => restaurants.id)
    .notNull(),
  payload: jsonb("payload").notNull(),             // الأصناف والكميات
  total: integer("total").notNull(),
  customerName: text("customer_name"),
  customerAddr: text("customer_addr"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
