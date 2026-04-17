import type { PageResponse, SpringPage } from "./types";

function isSpringPage<T>(value: unknown): value is SpringPage<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "content" in value &&
    "number" in value &&
    "size" in value &&
    "totalElements" in value &&
    "totalPages" in value
  );
}

function isNormalizedPage<T>(value: unknown): value is PageResponse<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    "page" in value &&
    "size" in value &&
    "totalElements" in value &&
    "totalPages" in value &&
    "hasNext" in value
  );
}

export function normalizePage<T>(value: unknown): PageResponse<T> {
  if (isNormalizedPage<T>(value)) return value;

  if (isSpringPage<T>(value)) {
    const page = value.number ?? 0;
    const totalPages = value.totalPages ?? 0;
    const last = typeof value.last === "boolean" ? value.last : page >= totalPages - 1;

    return {
      data: value.content ?? [],
      page,
      size: value.size ?? 0,
      totalElements: value.totalElements ?? 0,
      totalPages,
      hasNext: !last,
    };
  }

  // Fail safe: treat as empty page
  return {
    data: [],
    page: 0,
    size: 0,
    totalElements: 0,
    totalPages: 0,
    hasNext: false,
  };
}

