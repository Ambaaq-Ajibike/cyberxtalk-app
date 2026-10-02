"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reportApi } from "@/services/report-api";
import type { ReportStatus } from "@/domain/reporting/report-types";

export const reportKeys = {
  all: ["reports"] as const,
  overview: () => ["reports", "overview"] as const,
  list: (status?: ReportStatus) => ["reports", "list", status ?? "all"] as const,
  detail: (id: string) => ["reports", "detail", id] as const,
};

export function useReporterOverview() {
  return useQuery({
    queryKey: reportKeys.overview(),
    queryFn: reportApi.overview,
  });
}

export function useReports(status?: ReportStatus, cursor?: string) {
  return useQuery({
    queryKey: [...reportKeys.list(status), cursor ?? "first"],
    queryFn: () => reportApi.list(status, cursor),
  });
}

export function useReport(reportId: string) {
  return useQuery({
    queryKey: reportKeys.detail(reportId),
    queryFn: () => reportApi.get(reportId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "SUBMITTED" || status === "PROCESSING" ? 5_000 : false;
    },
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reportApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reportKeys.all }),
  });
}
