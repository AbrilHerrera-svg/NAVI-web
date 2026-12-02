// src/features/auth/permissions.ts
import type { PageId } from "../../components/layout/Sidebar";

// Mapeo de páginas permitidas por rol (insensible a mayúsculas/minúsculas)
const ROLE_PERMISSIONS: Record<string, PageId[]> = {
  admin: [
    "dashboard",
    "sales",
    "new-order",
    "orders",
    "menu",
    "users",
    "cash-register",
    "inventory",
    "tasks",
    "profile",
    "settings",
  ],
  administrador: [
    "dashboard",
    "sales",
    "new-order",
    "orders",
    "menu",
    "users",
    "cash-register",
    "inventory",
    "tasks",
    "profile",
    "settings",
  ],
  dueño: [
    "dashboard",
    "sales",
    "new-order",
    "orders",
    "menu",
    "users",
    "cash-register",
    "inventory",
    "tasks",
    "profile",
    "settings",
  ],
  cajero: [
    "new-order",
    "orders",
    "cash-register",
    "menu",
    "tasks",
    "profile",
  ],
  mesero: [
    "new-order",
    "orders",
    "menu",
    "tasks",
    "profile",
  ],
  barista: [
    "orders",
    "menu",
    "inventory",
    "tasks",
    "profile",
  ],
  cocina: [
    "orders",
    "inventory",
    "tasks",
    "profile",
  ],
};

const normalizeRole = (role?: string): string => (role ?? "").trim().toLowerCase();

export const canAccessPage = (role: string | undefined, page: PageId): boolean => {
  const key = normalizeRole(role);
  const allowedPages = ROLE_PERMISSIONS[key];
  // Si el rol existe en el mapa, valida; si es un rol personalizado nuevo, permite solo lo básico
  return allowedPages ? allowedPages.includes(page) : page === "profile" || page === "tasks";
};

export const getDefaultPage = (role: string | undefined): PageId => {
  const key = normalizeRole(role);
  if (key === "admin" || key === "administrador" || key === "dueño") return "dashboard";
  if (key === "cajero" || key === "mesero") return "new-order";
  return "orders";
};