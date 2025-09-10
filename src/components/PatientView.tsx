"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import type { Item } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Meta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

function useDebouncedValue<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}

export default function PatientView() {
  const [items, setItems] = useState<Item[]>([]);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);
  const [query, setQuery] = useState<string>("");
  const debouncedQuery = useDebouncedValue(query, 350);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [view, setView] = useState<"rows" | "cards">("rows");
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const abortRef = useRef<AbortController | null>(null);

  const fetchPage = useCallback(
    async (p: number) => {
      setIsLoading(true);
      setError(null);
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      const params: Record<string, string> = {
        page: String(p),
        limit: String(limit),
      };
      if (debouncedQuery) params.search = debouncedQuery;
      if (sortBy) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }
      if (Object.keys(filters).length > 0) {
        params.filters = JSON.stringify(filters);
      }
      const qs = new URLSearchParams(params).toString();

      try {
        const res = await fetch(`/api/patients?${qs}`, { signal: ac.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();
        setItems(body.data);
        setMeta(body.meta);
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setError(err.message ?? String(err));
        }
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedQuery, limit, sortBy, sortDir, filters]
  );

  useEffect(() => {
    fetchPage(page);
  }, [debouncedQuery, sortBy, sortDir, filters, page, fetchPage]);

  const handleFilterChange = (field: string, value: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (!value) delete next[field];
      else next[field] = value;
      return next;
    });
    setPage(1);
  };

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 shadow-lg">
      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="🔍 Search patients..."
          className="w-64 border-teal-500 focus:ring-2 focus:ring-teal-400"
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="bg-teal-500 hover:bg-teal-600 text-white transition"
            onClick={() => setView(view === "rows" ? "cards" : "rows")}
          >
            {view === "rows" ? "📇 Card view" : "📋 Row view"}
          </Button>
          <Button
            variant="outline"
            className="bg-teal-500 hover:bg-teal-600 text-white transition"
            onClick={() => {
              setSortBy("patient_name");
              setSortDir("asc");
            }}
          >
            🔤 Sort by Name
          </Button>
          <Button
            variant="outline"
            className="bg-teal-500 hover:bg-teal-600 text-white transition"
            onClick={() => {
              setSortBy("age");
              setSortDir("asc");
            }}
          >
            🎂 Sort by Age
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Input
          placeholder="🩺 Filter by medical issue"
          onChange={(e) => handleFilterChange("medical_issue", e.target.value)}
          className="border-teal-400 focus:ring-2 focus:ring-teal-300"
        />
        <Input
          placeholder="📍 Filter by address"
          onChange={(e) => handleFilterChange("address", e.target.value)}
          className="border-teal-400 focus:ring-2 focus:ring-teal-300"
        />
        <Button
          variant="outline"
          className="ml-auto text-white bg-rose-500 hover:bg-rose-600 transition"
          onClick={() => {
            setFilters({});
            setQuery("");
          }}
        >
          ❌ Clear
        </Button>
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </div>
      )}

      {error && <div className="p-4 text-red-600 font-medium">⚠️ Error: {error}</div>}
      {!isLoading && !error && items.length === 0 && (
        <div className="p-4 text-slate-500 text-center">🙁 No results found</div>
      )}

      {/* Table view */}
      {!isLoading && !error && items.length > 0 && view === "rows" && (
        <Table className="rounded-lg overflow-hidden border shadow-sm">
          <TableHeader className="bg-teal-600">
            <TableRow>
              <TableHead className="text-white">Photo</TableHead>
              <TableHead className="text-white">Name</TableHead>
              <TableHead className="text-white">Age</TableHead>
              <TableHead className="text-white">Medical Issue</TableHead>
              <TableHead className="text-white">Contact</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((it, idx) => (
              <TableRow
                key={it.patient_id}
                className={cn("hover:bg-teal-50 transition", idx % 2 === 0 ? "bg-white" : "bg-slate-50")}
              >
                <TableCell>
                  <Avatar className="rounded-full border shadow-sm">
                    <AvatarImage src={it.photo_url || "/default-avatar.png"} alt={it.patient_name} />
                    <AvatarFallback>
                      {it.patient_name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </TableCell>
                <TableCell className="font-medium">{it.patient_name}</TableCell>
                <TableCell>{it.age}</TableCell>
                <TableCell className="italic text-slate-600">{it.medical_issue}</TableCell>
                <TableCell className="text-sm text-slate-700">
                  {it.contact.map((c, idx) => (
                 <div key={idx}>
                 <div>{c.number}</div>
                  <div>{c.email}</div>
                  <div>{c.address}</div>
                </div>
               ))} 
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Card view */}
      {!isLoading && !error && items.length > 0 && view === "cards" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((it) => (
            <div
              key={it.patient_id}
              className="border rounded-lg p-4 shadow-sm bg-white hover:shadow-lg hover:-translate-y-1 transition"
            >
              <Avatar className="w-16 h-16 mb-3 rounded-full border bg-zinc-200 text-xl">
                <AvatarImage src={it.photo_url || "/default-avatar.png"} />
                <AvatarFallback>
                  {it.patient_name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <h3 className="font-semibold text-lg">{it.patient_name}</h3>
              <p className="text-sm text-slate-600">🎂 Age: {it.age}</p>
              <p className="text-sm">🩺 Issue: {it.medical_issue}</p>
              <div className="mt-3 text-xs text-slate-500 space-y-1">
                {it.contact.map((c, idx) => (
                 <div key={idx}>
                 <div>{c.number}</div>
                  <div>{c.email}</div>
                  <div>{c.address}</div>
                </div>
               ))} 
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta && (
        <div className="flex items-center justify-between mt-6">
          <span className="text-sm text-slate-600">
            Page {meta.page} of {meta.totalPages} — <b>{meta.total}</b> patients
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="hover:bg-slate-100"
            >
              ⬅ Prev
            </Button>
            <Button
              variant="outline"
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={page === meta.totalPages}
              className="hover:bg-slate-100"
            >
              Next ➡
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}



