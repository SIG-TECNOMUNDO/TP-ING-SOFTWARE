import type { Role } from "../types"

export type ModuleRoute =
  | "/"
  | "/dashboard"
  | "/inventario"
  | "/ventas"
  | "/servicio-tecnico"
  | "/clientes"
  | "/caja"
  | "/administracion"

export type ActionPermission =
  | "dashboard:analytics"
  | "sales:view"
  | "sales:create"
  | "orders:create"
  | "reports:download"
  | "products:write"
  | "clients:write"
  | "cash:access"
  | "admin:access"

export interface RolePermissionEntry {
  routes: readonly ModuleRoute[]
  actions: readonly ActionPermission[]
}

/**
 * Matriz única de permisos por rol (fuente de verdad para sidebar, rutas y acciones en UI).
 * Coincide con server/auth/permissions.ts y docs/permissions.md.
 */
export const ROLE_PERMISSIONS: Record<Role, RolePermissionEntry> = {
  ADMIN: {
    routes: [
      "/",
      "/dashboard",
      "/inventario",
      "/ventas",
      "/servicio-tecnico",
      "/clientes",
      "/caja",
      "/administracion",
    ],
    actions: [
      "dashboard:analytics",
      "sales:view",
      "sales:create",
      "orders:create",
      "reports:download",
      "products:write",
      "clients:write",
      "cash:access",
      "admin:access",
    ],
  },
  SALES: {
    routes: [
      "/",
      "/inventario",
      "/ventas",
      "/servicio-tecnico",
      "/clientes",
      "/caja",
    ],
    actions: ["sales:view", "sales:create", "orders:create", "clients:write", "cash:access"],
  },
  TECH: {
    routes: ["/", "/inventario", "/servicio-tecnico", "/clientes"],
    actions: [],
  },
}

const ALL_ROLES: Role[] = ["ADMIN", "SALES", "TECH"]

export function canAccessRoute(
  role: Role | undefined,
  route: ModuleRoute,
): boolean {
  if (!role) return false
  return ROLE_PERMISSIONS[role].routes.includes(route)
}

export function hasActionPermission(
  role: Role | undefined,
  action: ActionPermission,
): boolean {
  if (!role) return false
  return ROLE_PERMISSIONS[role].actions.includes(action)
}

export function allowedRolesForRoute(route: ModuleRoute): Role[] {
  return ALL_ROLES.filter((role) => ROLE_PERMISSIONS[role].routes.includes(route))
}

export function allowedRolesForAction(action: ActionPermission): Role[] {
  return ALL_ROLES.filter((role) =>
    ROLE_PERMISSIONS[role].actions.includes(action),
  )
}
