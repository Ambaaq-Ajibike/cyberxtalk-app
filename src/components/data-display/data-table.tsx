import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export type DataTableColumn<T> = {
  readonly key: string;
  readonly header: ReactNode;
  readonly cell: (row: T) => ReactNode;
  readonly className?: string;
};

export function DataTable<T extends { readonly id: string }>({ columns, rows, emptyMessage }: { columns: ReadonlyArray<DataTableColumn<T>>; rows: ReadonlyArray<T>; emptyMessage: string }) {
  return <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-border bg-muted/45 text-xs uppercase tracking-wide text-muted-foreground"><tr>{columns.map((column) => <th key={column.key} scope="col" className={`whitespace-nowrap px-5 py-3 ${column.className ?? ""}`}>{column.header}</th>)}</tr></thead><tbody className="divide-y divide-border">{rows.map((row) => <tr key={row.id} className="transition hover:bg-muted/20">{columns.map((column) => <td key={column.key} className={`px-5 py-4 align-top ${column.className ?? ""}`}>{column.cell(row)}</td>)}</tr>)}</tbody></table></div>{rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{emptyMessage}</p> : null}</Card>;
}
