"use client";
// ====== واجهة المنيو التفاعلية (بحث + أقسام + سلة + طلب واتساب) ======
import { useMemo, useState } from "react";

type Item = {
  id: number;
  cat: string;
  name: string;
  description: string | null;
  price: number;
  img: string | null;
  emoji: string | null;
  badge: string | null;
};

type Restaurant = {
  name: string;
  tagline: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  mapsUrl: string | null;
  cover: string | null;
  currency: string | null;
  openHour: number | null;
  closeHour: number | null;
  hoursText: string | null;
  deliveryText: string | null;
};

const BRAND = { name: "منيوجي", whatsapp: "201091072229" }; // ✏️ براندك: اسمك ورقمك

export default function MenuClient({
  slug,
  restaurant: r,
  items,
}: {
  slug: string;
  restaurant: Restaurant;
  items: Item[];
}) {
  const cur = r.currency || "ج.م";
  const fmt = (n: number) => `${n.toLocaleString("en-EG")} ${cur}`;

  const [activeCat, setActiveCat] = useState("الكل");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [custName, setCustName] = useState("");
  const [custAddr, setCustAddr] = useState("");
  const [notes, setNotes] = useState("");
  const [toast, setToast] = useState("");

  const cats = useMemo(
    () => ["الكل", ...Array.from(new Set(items.map((i) => i.cat)))],
    [items]
  );

  const filtered = items.filter(
    (i) =>
      (activeCat === "الكل" || i.cat === activeCat) &&
      (!q || i.name.includes(q) || (i.description || "").includes(q))
  );

  const grouped = useMemo(() => {
    const g: Record<string, Item[]> = {};
    filtered.forEach((i) => (g[i.cat] = [...(g[i.cat] || []), i]));
    return g;
  }, [filtered]);

  const isOpen = () => {
    const h = new Date().getHours();
    const o = r.openHour ?? 0;
    const c = r.closeHour ?? 24;
    return o <= c ? h >= o && h < c : h >= o || h < c;
  };

  const byId = (id: number) => items.find((i) => i.id === id)!;
  const cartEntries = Object.entries(cart).map(([id, qty]) => [Number(id), qty] as const);
  const totalQty = cartEntries.reduce((a, [, q]) => a + q, 0);
  const totalPrice = cartEntries.reduce((s, [id, q]) => s + byId(id).price * q, 0);

  const add = (id: number) => {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
    setToast("اتضافت للسلة ✓");
    setTimeout(() => setToast(""), 1300);
  };

  const checkout = () => {
    if (!cartEntries.length) return;
    const lines = cartEntries.map(
      ([id, q]) => `• ${q} × ${byId(id).name} — ${byId(id).price * q} ${cur}`
    );
    let msg = `🍽 *طلب جديد — ${r.name}*\n${lines.join("\n")}\n\n💰 *الإجمالي: ${totalPrice} ${cur}*`;
    if (custName) msg += `\n👤 الاسم: ${custName}`;
    if (custAddr) msg += `\n📍 العنوان: ${custAddr}`;
    if (notes) msg += `\n📝 ملاحظات: ${notes}`;
    window.open(
      `https://wa.me/${r.whatsapp}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
    // سجّل الطلب في الداتا بيز (من غير ما يعطّل الزبون)
    fetch("/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        items: cartEntries.map(([id, q]) => ({
          name: byId(id).name,
          qty: q,
          price: byId(id).price,
        })),
        total: totalPrice,
        customerName: custName,
        customerAddr: custAddr,
        notes,
      }),
    }).catch(() => {});
  };

  return (
    <div className="page-pad">
      <header className="cover">
        {r.cover && <img src={r.cover} alt={r.name} />}
      </header>

      <div className="rest-info">
        <h1 className="rest-name">{r.name}</h1>
        {r.tagline && <div className="tagline">{r.tagline}</div>}
        <div className="meta-row">
          <span className={`pill ${isOpen() ? "open" : "closed"}`}>
            {isOpen() ? "🟢 مفتوح الآن" : "🔴 مغلق حاليًا"}
          </span>
          {r.address && <span className="pill addr">📍 {r.address}</span>}
        </div>
        <div className="actions">
          {r.whatsapp && (
            <a className="act-btn wa" href={`https://wa.me/${r.whatsapp}`} target="_blank">
              💬 واتساب
            </a>
          )}
          {r.phone && (
            <a className="act-btn" href={`tel:${r.phone}`}>
              📞 اتصل
            </a>
          )}
          {r.mapsUrl && (
            <a className="act-btn" href={r.mapsUrl} target="_blank">
              🧭 الطريق
            </a>
          )}
          <button
            className="act-btn"
            onClick={async () => {
              const data = {
                title: `منيو ${r.name}`,
                text: `اتفرج على منيو ${r.name} واطلب أونلاين 👇`,
                url: location.href,
              };
              try {
                await navigator.share(data);
              } catch {
                try {
                  await navigator.clipboard.writeText(location.href);
                  setToast("اللينك اتنسخ ✓");
                  setTimeout(() => setToast(""), 1300);
                } catch {}
              }
            }}
          >
            📤 شارك
          </button>
        </div>
      </div>

      <div className="tools">
        <input
          className="search"
          placeholder="🔍 دور على الأكلة اللي نفسك فيها..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <nav className="cats">
        {cats.map((c) => (
          <button
            key={c}
            className={`cat-tab ${c === activeCat ? "active" : ""}`}
            onClick={() => setActiveCat(c)}
          >
            {c}
          </button>
        ))}
      </nav>

      <main className="menu">
        {filtered.length === 0 && (
          <div className="empty">😕 مفيش نتايج — جرّب كلمة تانية</div>
        )}
        {Object.entries(grouped).map(([cat, list]) => (
          <div key={cat}>
            <h2 className="sec-title">{cat}</h2>
            <div className="grid">
              {list.map((it) => (
                <div className="item" key={it.id}>
                  <div className="item-img">
                    {it.img ? (
                      <img
                        src={it.img}
                        alt={it.name}
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="emoji-tile">{it.emoji || "🍽"}</div>
                    )}
                    {it.badge && <span className="badge">{it.badge}</span>}
                  </div>
                  <div className="item-body">
                    <div className="item-name">{it.name}</div>
                    {it.description && <div className="item-desc">{it.description}</div>}
                    <div className="item-foot">
                      <span className="price">{fmt(it.price)}</span>
                      <button className="add-btn" onClick={() => add(it.id)}>
                        ＋ أضف
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </main>

      <footer className="menu-footer">
        {r.hoursText && <div>{r.hoursText}</div>}
        {r.deliveryText && <div style={{ marginTop: 6 }}>{r.deliveryText}</div>}
        <div className="brand-credit">
          المنيو ده شغال بنظام{" "}
          <a
            href={`https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(
              "عايز أعمل منيو إلكتروني للمطعم بتاعي"
            )}`}
            target="_blank"
          >
            {BRAND.name}
          </a>{" "}
          — اطلب منيو لمطعمك
        </div>
      </footer>

      {totalQty > 0 && (
        <div className="cart-bar" onClick={() => setDrawerOpen(true)}>
          <span>
            🛒 السلة ({totalQty}) • {fmt(totalPrice)}
          </span>
          <span>عرض السلة ←</span>
        </div>
      )}

      {drawerOpen && (
        <>
          <div className="backdrop" onClick={() => setDrawerOpen(false)} />
          <div className="drawer">
            <div className="drawer-handle" />
            <h3>🛒 طلبك</h3>
            {cartEntries.length === 0 && (
              <div className="empty" style={{ padding: 20 }}>
                السلة فاضية — ضيف أكلاتك المفضلة 🍽
              </div>
            )}
            {cartEntries.map(([id, qty]) => {
              const it = byId(id);
              return (
                <div className="cart-item" key={id}>
                  <div className="ci-name">
                    {it.name}
                    <div className="ci-price">
                      {fmt(it.price)} × {qty} = {fmt(it.price * qty)}
                    </div>
                  </div>
                  <div className="qty-ctrl">
                    <button
                      onClick={() => {
                        const n = { ...cart };
                        n[id]--;
                        if (n[id] <= 0) delete n[id];
                        setCart(n);
                      }}
                    >
                      −
                    </button>
                    <span>{qty}</span>
                    <button onClick={() => add(id)}>＋</button>
                  </div>
                  <button
                    className="ci-del"
                    onClick={() => {
                      const n = { ...cart };
                      delete n[id];
                      setCart(n);
                    }}
                  >
                    🗑
                  </button>
                </div>
              );
            })}
            <div className="total-row">
              <span>الإجمالي</span>
              <span>{fmt(totalPrice)}</span>
            </div>
            <div className="order-inputs">
              <input
                placeholder="اسمك (اختياري)"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
              />
              <input
                placeholder="العنوان للتوصيل (اختياري)"
                value={custAddr}
                onChange={(e) => setCustAddr(e.target.value)}
              />
              <input
                placeholder="ملاحظات على الطلب (اختياري)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <button className="checkout-btn" onClick={checkout}>
              اطلب على واتساب — {fmt(totalPrice)}
            </button>
          </div>
        </>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
