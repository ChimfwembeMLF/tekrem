import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

/** Tenant-wide company settings (GET /organization). `vatRate` is a numeric string from the API. */
export interface Organization {
  id: string;
  name: string;
  tradingName: string | null;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  addressLine: string | null;
  city: string | null;
  country: string | null;
  tpin: string | null;
  vatNumber: string | null;
  currency: string;
  vatRate: string;
  pricesIncludeVat: boolean;
  paymentTermsDays: number;
  quoteValidityDays: number;
  invoiceFooter: string | null;
  fiscalYearStartMonth: number;
}

export type OrganizationUpdate = Partial<
  Omit<Organization, "id" | "vatRate"> & { vatRate: number }
>;

export const organizationOptions = queryOptions({
  queryKey: ["organization"],
  queryFn: () => apiClient.get<Organization>("/organization"),
  staleTime: 5 * 60 * 1000,
});

export function useOrganization() {
  return useQuery(organizationOptions);
}

export function useUpdateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: OrganizationUpdate) =>
      apiClient.patch<Organization>("/organization", body),
    onSuccess: (org) => qc.setQueryData(organizationOptions.queryKey, org),
  });
}
