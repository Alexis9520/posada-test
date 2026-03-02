import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Rutas públicas que no requieren autenticación
const PUBLIC_ROUTES = ["/", "/login", "/register", "/forgot-password"];
const PUBLIC_ROUTE_PREFIXES = ["/menu"];

// Rutas de archivos estáticos que deben ser ignoradas
const IGNORED_PATHS = [
  "/_next",
  "/favicon.ico",
  "/api",
  "/static",
  "/images",
  "/fonts",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Ignorar archivos estáticos y rutas de API
  if (
    IGNORED_PATHS.some((path) => pathname.startsWith(path)) ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Permitir rutas públicas
  if (
    PUBLIC_ROUTES.includes(pathname) ||
    PUBLIC_ROUTE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) {
    return NextResponse.next();
  }

  // Verificar si existe el token de autenticación
  const token = request.cookies.get("auth_token")?.value;

  // Si no hay token, redirigir al login
  if (!token) {
    const loginUrl = new URL("/", request.url);
    // Guardar la URL original para redirigir después del login
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Usuario autenticado, permitir acceso
  return NextResponse.next();
}

// Configuración del matcher para aplicar el middleware a todas las rutas
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
