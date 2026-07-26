"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { items } from "@/db/schema";

export async function login(formData: FormData) {
  const key = String(formData.get("key") || "");
  if (key === process.env.ADMIN_KEY) {
    (await cookies()).set("admin", key, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // شهر
    });
    redirect("/admin");
  }
  redirect("/admin?err=1");
}

export async function logout() {
  (await cookies()).delete("admin");
  redirect("/admin");
}

export async function addItem(formData: FormData) {
  const restaurantId = Number(formData.get("restaurantId"));
  const name = String(formData.get("name") || "").trim();
  const cat = String(formData.get("cat") || "").trim();
  const price = Number(formData.get("price") || 0);
  if (!restaurantId || !name || !cat || !price) return;

  const db = getDb();
  await db.insert(items).values({
    restaurantId,
    cat,
    name,
    price,
    description: String(formData.get("description") || "") || null,
    img: String(formData.get("img") || "") || null,
    emoji: String(formData.get("emoji") || "") || null,
    badge: String(formData.get("badge") || "") || null,
    available: 1,
  });
  revalidatePath("/admin");
}

export async function deleteItem(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  const db = getDb();
  await db.delete(items).where(eq(items.id, id));
  revalidatePath("/admin");
}

export async function toggleItem(formData: FormData) {
  const id = Number(formData.get("id"));
  const available = Number(formData.get("available"));
  if (!id) return;
  const db = getDb();
  await db
    .update(items)
    .set({ available: available === 1 ? 0 : 1 })
    .where(eq(items.id, id));
  revalidatePath("/admin");
}
