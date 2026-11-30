"use client";

import { memo, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "./surface";

export interface Column<T> {
  id: string;
  header: string;
  accessor?: (row: T) => string | number;
  cell?: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  sortable?: boolean;
  width?: string;
  className?: string;
}

const DataTableRow = memo(function DataTableRow<T extends { id: string }>({
  row,
  columns,
  dense,
  onRowClick,
}: {
  row: T;
  columns: Column<T>[];
  dense?: boolean;
  onRowClick?: (row: T) => void;
}) {
  return (
    <tr
      onClick={onRowClick ? () => onRowClick(row) : undefined}
      className={cn(
        "border-b border-border/70 last:border-0 transition-colors",
        onRowClick && "cursor-pointer hover:bg-surface-2/60",
      )}
    >
      {columns.map((column) => (
        <td
          key={column.id}
          className={cn(
            dense ? "px-4 py-2" : "px-4 py-3",
            "text-[12.5px] text-foreground",
            column.align === "right" && "text-right",
            column.align === "center" && "text-center",
            column.className,
          )}
        >
          {column.cell ? column.cell(row) : String(column.accessor?.(row) ?? "")}
        </td>
      ))}
    </tr>
  );
}) as <T extends { id: string }>(props: {
  row: T;
  columns: Column<T>[];
  dense?: boolean;
  onRowClick?: (row: T) => void;
}) => ReactNode;

export function DataTable<T extends { id: string }>({
  data,
  columns,
  pageSize = 10,
  onRowClick,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your filters or search terms.",
  toolbar,
  dense,
  footer,
}: {
  data: T[];
  columns: Column<T>[];
  pageSize?: number;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: ReactNode;
  dense?: boolean;
  footer?: ReactNode;
}) {
  const [sort, setSort] = useState<{ id: string; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sort) return data;
    const column = columns.find((c) => c.id === sort.id);
    if (!column?.accessor) return data;
    const copy = [...data];
    copy.sort((a, b) => {
      const av = column.accessor!(a);
      const bv = column.accessor!(b);
      if (typeof av === "number" && typeof bv === "number") {
        return sort.dir === "asc" ? av - bv : bv - av;
      }
      return sort.dir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [data, sort, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const rows = useMemo(
    () => sorted.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [sorted, safePage, pageSize],
  );

  return (
    <div className="flex flex-col">
      {toolbar && <div className="border-b border-border px-4 py-3">{toolbar}</div>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-2/40">
              {columns.map((column) => {
                const active = sort?.id === column.id;
                return (
                  <th
                    key={column.id}
                    style={{ width: column.width }}
                    className={cn(
                      "px-4 py-2.5 text-[10.5px] font-medium text-muted-2",
                      column.align === "right" && "text-right",
                      column.align === "center" && "text-center",
                    )}
                  >
                    {column.sortable && column.accessor ? (
                      <button
                        onClick={() =>
                          setSort(
                            active
                              ? sort?.dir === "asc"
                                ? { id: column.id, dir: "desc" }
                                : null
                              : { id: column.id, dir: "asc" },
                          )
                        }
                        className={cn(
                          "inline-flex items-center gap-1 transition-colors hover:text-foreground",
                          active && "text-foreground",
                        )}
                      >
                        {column.header}
                        {active ? (
                          sort?.dir === "asc" ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ChevronsUpDown className="size-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <DataTableRow key={row.id} row={row} columns={columns} dense={dense} onRowClick={onRowClick} />
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      )}

      {(pageCount > 1 || footer) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5">
          {footer ?? (
            <p className="text-[11.5px] text-muted-2">
              Showing <span className="text-foreground tabular">{safePage * pageSize + 1}</span>–
              <span className="text-foreground tabular">{Math.min(sorted.length, (safePage + 1) * pageSize)}</span> of{" "}
              <span className="text-foreground tabular">{sorted.length}</span>
            </p>
          )}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="rounded-md border border-border p-1 text-muted transition-colors hover:bg-surface-2 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <span className="px-1 text-[11px] text-muted tabular">
              {safePage + 1} / {pageCount}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={safePage >= pageCount - 1}
              className="rounded-md border border-border p-1 text-muted transition-colors hover:bg-surface-2 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
