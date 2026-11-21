import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/integrations/supabase/types";

export type PublicStoreProduct = Pick<
  Tables<"products">,
  "id" | "name" | "description" | "category" | "price_paise" | "image_url"
>;

export type PublicStoreSettings = {
  store_name: string;
  upi_id: string | null;
};

export const getPublicStore = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];

  if (!url || !key) {
    throw new Error("The store is temporarily unavailable. Please try again shortly.");
  }

  const publicClient = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const [productsResult, settingsResult] = await Promise.all([
    publicClient
      .from("products")
      .select("id, name, description, category, price_paise, image_url")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    publicClient.from("store_settings").select("store_name, upi_id").eq("id", "main").maybeSingle(),
  ]);

  if (productsResult.error || settingsResult.error) {
    throw new Error("The store could not be loaded. Please try again shortly.");
  }

  return {
    products: productsResult.data ?? [],
    settings: settingsResult.data ?? { store_name: "Tuli Nature", upi_id: null },
  };
});