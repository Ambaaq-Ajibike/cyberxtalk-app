
import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function ServerPagination({ basePath, page, pageSize, total, totalPages }: { basePath: string; page: number; pageSize: number; total: number; totalPages: number }) {
  const t = await getTranslations();
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return <nav className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between" aria-label={t("Table pagination")}><div><p className="text-sm text-muted-foreground">{t("Showing")}{" "}<span className="font-medium text-foreground">{start}–{end}</span> {" "}{t("of")}{" "}<span className="font-medium text-foreground">{total}</span></p><div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><span className="mr-1">{t("Rows:")}</span>{[10,20,50].map((size) => <Link key={size} href={pageHref(basePath,1,size)} className={cn("rounded px-2 py-1", size === pageSize ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{size}</Link>)}</div></div><div className="flex items-center gap-2"><Link aria-disabled={page <= 1} tabIndex={page <= 1 ? -1 : undefined} href={pageHref(basePath, Math.max(1,page-1),pageSize)} className={cn(buttonVariants({variant:"outline",size:"sm"}), page <= 1 && "pointer-events-none opacity-50")}><ChevronLeft className="size-4" />{t("Previous")}</Link><span className="px-2 text-sm text-muted-foreground">{t("Page")}{" "}{page} {" "}{t("of")}{" "}{totalPages}</span><Link aria-disabled={page >= totalPages} tabIndex={page >= totalPages ? -1 : undefined} href={pageHref(basePath,Math.min(totalPages,page+1),pageSize)} className={cn(buttonVariants({variant:"outline",size:"sm"}), page >= totalPages && "pointer-events-none opacity-50")}>{t("Next")}<ChevronRight className="size-4" /></Link></div></nav>;
}

function pageHref(basePath: string, page: number, pageSize: number) { return `${basePath}?page=${page}&pageSize=${pageSize}`; }
