import { cookies } from "next/headers";
import { desc, eq, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { restaurants, items, orders } from "@/db/schema";
import { login, logout, addItem, deleteItem, toggleItem } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const { err } = await searchParams;
  const authed =
    (await cookies()).get("admin")?.value === process.env.ADMIN_KEY;

  // --- شاشة الدخول ---
  if (!authed) {
    return (
      <div className="landing" style={{ maxWidth: 420 }}>
        <h1 style={{ fontSize: 26 }}>🔐 لوحة التحكم</h1>
        <p>ادخل مفتاح الإدارة (ADMIN_KEY)</p>
        <form action={login} style={{ display: "grid", gap: 12 }}>
          <input
            className="admin-input"
            name="key"
            type="password"
            placeholder="مفتاح الإدارة"
            autoFocus
          />
          <button className="admin-btn" type="submit">
            دخول
          </button>
        </form>
        {err === "1" && (
          <p style={{ color: "var(--fire)" }}>المفتاح غلط — حاول تاني</p>
        )}
      </div>
    );
  }

  // --- لوحة التحكم ---
  const db = getDb();
  const allRestaurants = await db.select().from(restaurants);
  const allItems = await db
    .select()
    .from(items)
    .orderBy(asc(items.restaurantId), asc(items.sort), asc(items.id));
  const lastOrders = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.id))
    .limit(30);

  return (
    <div className="admin-wrap">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 18,
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 900 }}>⚙️ لوحة التحكم</h1>
        <form action={logout}>
          <button className="admin-btn danger" type="submit">
            خروج
          </button>
        </form>
      </div>

      {/* آخر الطلبات */}
      <div className="admin-card">
        <h2 style={{ fontWeight: 900, marginBottom: 12 }}>
          📦 آخر الطلبات ({lastOrders.length})
        </h2>
        {lastOrders.length === 0 && (
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            لسه مفيش طلبات متسجلة
          </p>
        )}
        {lastOrders.length > 0 && (
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>الطلب</th>
                <th>الإجمالي</th>
                <th>العميل</th>
                <th>الوقت</th>
              </tr>
            </thead>
            <tbody>
              {lastOrders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>
                    {Array.isArray(o.payload)
                      ? (o.payload as { name: string; qty: number }[])
                          .map((p) => `${p.qty}× ${p.name}`)
                          .join("، ")
                      : "-"}
                  </td>
                  <td style={{ color: "var(--amber)", fontWeight: 800 }}>
                    {o.total} ج.م
                  </td>
                  <td>{o.customerName || "-"}</td>
                  <td style={{ color: "var(--muted)", fontSize: 12 }}>
                    {new Date(o.createdAt).toLocaleString("ar-EG")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* إضافة صنف */}
      <div className="admin-card">
        <h2 style={{ fontWeight: 900, marginBottom: 12 }}>➕ إضافة صنف جديد</h2>
        <form
          action={addItem}
          style={{ display: "grid", gap: 10, gridTemplateColumns: "1fr 1fr" }}
        >
          <select className="admin-input" name="restaurantId" required>
            {allRestaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <input className="admin-input" name="cat" placeholder="القسم (مثال: طواجن)" required />
          <input className="admin-input" name="name" placeholder="اسم الصنف" required />
          <input className="admin-input" name="price" type="number" placeholder="السعر بالجنيه" required />
          <input className="admin-input" name="description" placeholder="وصف قصير (اختياري)" />
          <input className="admin-input" name="badge" placeholder="شارة (اختياري): الأكثر طلبًا 🔥" />
          <input className="admin-input" name="img" placeholder="مسار صورة: /images/xx.jpg (اختياري)" />
          <input className="admin-input" name="emoji" placeholder="إيموجي بدل الصورة (اختياري)" />
          <button className="admin-btn" type="submit" style={{ gridColumn: "1 / -1" }}>
            إضافة
          </button>
        </form>
      </div>

      {/* الأصناف الحالية */}
      <div className="admin-card">
        <h2 style={{ fontWeight: 900, marginBottom: 12 }}>
          🍽 الأصناف الحالية ({allItems.length})
        </h2>
        <table className="admin-table">
          <thead>
            <tr>
              <th>الصنف</th>
              <th>القسم</th>
              <th>السعر</th>
              <th>الحالة</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {allItems.map((it) => (
              <tr key={it.id}>
                <td>{it.name}</td>
                <td style={{ color: "var(--muted)" }}>{it.cat}</td>
                <td>{it.price} ج.م</td>
                <td>
                  <form action={toggleItem} style={{ display: "inline" }}>
                    <input type="hidden" name="id" value={it.id} />
                    <input type="hidden" name="available" value={it.available ?? 1} />
                    <button
                      type="submit"
                      className="admin-btn"
                      style={{
                        padding: "4px 12px",
                        fontSize: 12,
                        background: it.available === 1 ? "rgba(46,160,90,.2)" : "rgba(228,87,46,.2)",
                        color: it.available === 1 ? "#7ee2a0" : "#ff8f7d",
                      }}
                    >
                      {it.available === 1 ? "متاح ✓" : "خلص ✗"}
                    </button>
                  </form>
                </td>
                <td>
                  <form action={deleteItem} style={{ display: "inline" }}>
                    <input type="hidden" name="id" value={it.id} />
                    <button
                      type="submit"
                      className="admin-btn danger"
                      style={{ padding: "4px 10px", fontSize: 12 }}
                    >
                      حذف
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ color: "var(--muted)", fontSize: 12, textAlign: "center" }}>
        روابط المنيوهات:{" "}
        {allRestaurants.map((r) => (
          <a
            key={r.id}
            href={`/${r.slug}`}
            style={{ color: "var(--amber)", marginInline: 6 }}
          >
            /{r.slug}
          </a>
        ))}
      </p>
    </div>
  );
}
