type UserLike = {
  role?: string | null
  backendRole?: string | null
}

export function normalizeBackendRole(role?: string | null): string | undefined {
  if (!role) return undefined

  const normalized = role.trim().toUpperCase()
  if (!normalized) return undefined

  return normalized.startsWith("ROLE_") ? normalized.slice(5) : normalized
}

export function mapBackendRoleToAppRole(rawRole?: string | null): "admin" | "waiter" | "cashier" | "kitchen" {
  const role = normalizeBackendRole(rawRole)

  if (role === "ADMIN_SISTEMA" || role === "ADMIN_SEDE" || role === "ADMINISTRADOR") return "admin"
  if (role === "MOZO") return "waiter"
  if (role === "CAJA" || role === "CAJERO") return "cashier"
  if (role === "COCINERO" || role === "COCINA") return "kitchen"

  return "waiter"
}

export function isAdminSedeUser(user?: UserLike | null): boolean {
  const role = normalizeBackendRole(user?.backendRole)
  return role === "ADMIN_SEDE"
}

export function isAdminSistemaUser(user?: UserLike | null): boolean {
  const role = normalizeBackendRole(user?.backendRole)

  if (!role) return user?.role === "admin"

  return role === "ADMIN_SISTEMA" || role === "ADMINISTRADOR"
}
