"use client";

import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: "left" | "right";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
}

export function DataTable<T>({ columns, data, keyExtractor, emptyMessage = "No data" }: DataTableProps<T>) {
  return (
    <div className="bg-white rounded-lg border border-line overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-line">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={`px-4 py-2 font-medium ${col.align === "right" ? "text-right" : "text-left"}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={keyExtractor(row)} className="border-b border-line last:border-0 hover:bg-gray-50">
              {columns.map((col) => (
                <td key={col.key} className={`px-4 py-2 ${col.align === "right" ? "text-right" : ""}`}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && <p className="text-center py-8 text-ink/40">{emptyMessage}</p>}
    </div>
  );
}
