import { queryOptions } from "@tanstack/react-query";
import { getPublicStore } from "@/lib/store.functions";

export const publicStoreQueryOptions = queryOptions({
  queryKey: ["store", "public"],
  queryFn: () => getPublicStore(),
  staleTime: 0,
});