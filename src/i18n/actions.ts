'use server';
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, localeCookie } from "./config";
export async function changeLocale(value: string): Promise<void> {
  if (!isLocale(value)) throw new Error("Unsupported locale.");
  (await cookies()).set(localeCookie, value, { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 31536000 });
  revalidatePath("/", "layout");
}
