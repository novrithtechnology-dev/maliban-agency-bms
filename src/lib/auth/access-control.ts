
export const ROLE_ACCESS = {
  ADMIN: ["*"],

  MANAGER: [
    "dashboard",
    "products",
    "sales",
    "expenses",
    "customers",
    "suppliers",
    "purchases",
    "inventory",
    "reports",
  ],

  STAFF: [
    "dashboard",
    "sales",
    "expenses",
  ],
} as const;

export function hasAccess(role: string, module: string): boolean {
  const permissions: readonly string[] =
    ROLE_ACCESS[role.toUpperCase() as keyof typeof ROLE_ACCESS] ?? [];

  return permissions.includes("*") || permissions.includes(module);
}
