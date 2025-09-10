import type { NextApiRequest, NextApiResponse } from "next";
import fs from "fs/promises";
import path from "path";
import type { Item } from "@/lib/types";

type Query = {
  limit?: string;
  page?: string;
  search?: string;
  sortBy?: keyof Item;
  sortDir?: string;
  filters?: string;
};

const DATA_PATH = path.join(process.cwd(), "data", "data.json");

function applySearch(items: Item[], q?: string) {
  if (!q) return items;
  const term = q.trim().toLowerCase();
  return items.filter(
    (it) =>
      it.patient_name.toLowerCase().includes(term) ||
      it.medical_issue.toLowerCase().includes(term)
  );
}

function applyFilters(items: Item[], rawFilters?: string) {
  if (!rawFilters) return items;
  try {
    const filters = JSON.parse(rawFilters) as Record<string, string>;
    return items.filter((it) =>
      Object.entries(filters).every(([k, v]) => {
        const val = (it as any)[k];
        return String(val ?? "")
          .toLowerCase()
          .includes(String(v).toLowerCase());
      })
    );
  } catch {
    return items;
  }
}

function applySort(items: Item[], sortBy?: keyof Item, sortDir?: string) {
  if (!sortBy) return items;
  const dir = (sortDir ?? "asc").toLowerCase() === "desc" ? -1 : 1;
  return items.slice().sort((a, b) => {
    const A = (a as any)[sortBy];
    const B = (b as any)[sortBy];
    if (A == null && B == null) return 0;
    if (A == null) return -1 * dir;
    if (B == null) return 1 * dir;
    const sa = String(A).toLowerCase();
    const sb = String(B).toLowerCase();
    return sa < sb ? -1 * dir : sa > sb ? 1 * dir : 0;
  });
}


export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { limit, page, search, sortBy, sortDir, filters } = req.query as Query;

    const raw = await fs.readFile(DATA_PATH, "utf-8");
    const data = JSON.parse(raw) as Item[];

    let items = applySearch(data, search);
    items = applyFilters(items, filters);
    items = applySort(items, sortBy, sortDir);

    const perPage = Math.max(1, Math.min(100, parseInt(limit ?? "20", 10)));
    const currentPage = Math.max(1, parseInt(page ?? "1", 10));
    const offset = (currentPage - 1) * perPage;
    const paged = items.slice(offset, offset + perPage);

    res.status(200).json({
      data: paged,
      meta: {
        total: items.length,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(items.length / perPage),
      },
    });
  } catch (err: any) {
    console.error("API error", err);
    res.status(500).json({
      message: "Failed to load data",
      error: String(err),
    });
  }
}
