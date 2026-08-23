"use client";
import axios from "axios";

const BASE_URL =
  (typeof window === "undefined"
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.NEXT_PUBLIC_API_URL) || "http://localhost:8000";

export const API_BASE = `${BASE_URL}/api/v1`;

// ---------- Axios ----------
export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// ---------- Helpers ----------
export function apiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data as {
      detail?: string | unknown[];
      message?: string;
    } | undefined;
    if (typeof detail?.message === "string") return detail.message;
    if (typeof detail?.detail === "string") return detail.detail;
    if (Array.isArray(detail?.detail)) {
      const first = detail.detail[0] as { msg?: string };
      return first?.msg || err.message;
    }
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}