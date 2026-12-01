import { useSuspenseQuery } from "@tanstack/react-query";
import { hrOverviewOptions } from "./api";

/** Suspense read of the HR overview bundle (replaces the Supabase `hrOptions` query). */
export function useHrOverview() {
  return useSuspenseQuery(hrOverviewOptions);
}
