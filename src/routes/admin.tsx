import { createFileRoute } from "@tanstack/react-router";
import { StoreAdmin } from "@/components/store-admin";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Store Admin | Tuli Nature" },
      { name: "description", content: "Manage Tuli Nature products, store profile and UPI payment details." },
      { property: "og:title", content: "Store Admin | Tuli Nature" },
      { property: "og:description", content: "Manage Tuli Nature products, store profile and UPI payment details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StoreAdmin,
});