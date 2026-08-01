"use client";

import useSWR, { SWRConfiguration } from "swr";
import { getToken } from "./device";

/**
 * Authenticated fetcher for SWR.
 * Adds Bearer token from localStorage.
 */
async function authFetcher(url: string) {
  const token = getToken();
  const headers: HeadersInit = {};

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, { headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Erro na requisição");
  }

  return data;
}

/**
 * SWR hook with authentication and stale-while-revalidate strategy.
 *
 * - Shows cached data immediately (no loading spinner on revisit)
 * - Revalidates in background on every mount
 * - Deduplicates requests within 5s window
 *
 * @param url - API endpoint (null to skip fetching)
 * @param options - SWR overrides
 */
export function useApi<T = unknown>(
  url: string | null,
  options?: SWRConfiguration
) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<{
    success: boolean;
    data: T;
    error?: string;
  }>(url, authFetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    revalidateOnMount: true,
    revalidateIfStale: true,
    dedupingInterval: 3600000, // 1 hour — won't refetch same key within this window
    keepPreviousData: true,
    ...options,
  });

  return {
    data: data?.data ?? null,
    error: error?.message || data?.error || null,
    isLoading, // true only on first load (no cache)
    isValidating, // true when revalidating in background
    mutate,
  };
}
