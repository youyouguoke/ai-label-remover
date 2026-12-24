"use client";

import type { Dataset } from "@/lib/capability-runtime";

/**
 * The metadata report: one row per block the reader found in the file,
 * struck through where the remover cut it out of the byte stream.
 */
export function MetadataReport({ table }: { table: Dataset }) {
  const last = table.columns.length - 1;
  return (
    <div className="ss-scroll report-scroll">
      <table className="ss-table report-table">
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} scope="col">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => {
            const removed = /removed/i.test(String(row.cells[last] ?? ""));
            return (
              <tr key={i} className={removed ? "is-struck" : undefined}>
                {row.cells.map((cell, j) => (
                  <td key={j} data-th={table.columns[j]}>{cell}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
