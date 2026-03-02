const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
const developmentFallbackApiUrl = "http://localhost:8080/api/v1";

function normalizeApiUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function resolveApiUrl(): string {
  if (rawApiUrl.length > 0) {
    return normalizeApiUrl(rawApiUrl);
  }

  if (process.env.NODE_ENV === "development") {
    return developmentFallbackApiUrl;
  }

  // En build/prerender server-side puede no existir aún — usar fallback
  // En runtime client-side ya estará quemada en el bundle por el ARG de Docker
  if (typeof window === "undefined") {
    console.warn(
      "[config] NEXT_PUBLIC_API_URL no definida durante prerender, usando fallback."
    );
    return developmentFallbackApiUrl;
  }

  throw new Error(
    "NEXT_PUBLIC_API_URL no esta configurada. Define una URL de API valida para produccion."
  );
}

export const API_URL = resolveApiUrl();
