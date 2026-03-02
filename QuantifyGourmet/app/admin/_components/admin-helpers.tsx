import { ChefHat, User, UserCog, DollarSign } from "lucide-react";
import type { UserRole } from "./admin-types";
import { ChickenIcon } from "@/components/ChickenIcon";

export const getSedeIcon = (tipo: string, className = "w-5 h-5") => {
  const normalizedTipo = tipo?.toUpperCase();
  switch (normalizedTipo) {
    case "RESTAURANTE":
    case "POLLERIA":
      return <ChickenIcon className={className} />;
    default:
      return <ChickenIcon className={className} />;
  }
};

export const getRolConfig = (rol: UserRole) => {
  switch (rol) {
    case "ADMIN_SISTEMA":
    case "ADMIN_SEDE":
      return {
        icon: UserCog,
        color: "bg-primary",
        foreground: "text-primary-foreground",
        label: "Admin",
      };
    case "COCINERO":
      return {
        icon: ChefHat,
        color: "bg-warning",
        foreground: "text-warning-foreground",
        label: "Cocinero",
      };
    case "MOZO":
      return {
        icon: User,
        color: "bg-secondary",
        foreground: "text-secondary-foreground",
        label: "Mozo",
      };
    case "CAJA":
      return {
        icon: DollarSign,
        color: "bg-success",
        foreground: "text-success-foreground",
        label: "Cajero",
      };
    default:
      return {
        icon: User,
        color: "bg-muted",
        foreground: "text-muted-foreground",
        label: rol,
      };
  }
};

export const ROLES = [
  {
    value: "ADMIN_SISTEMA",
    label: "Admin",
    icon: UserCog,
    color: "bg-primary",
    foreground: "text-primary-foreground",
  },
  {
    value: "COCINERO",
    label: "Cocinero",
    icon: ChefHat,
    color: "bg-warning",
    foreground: "text-warning-foreground",
  },
  {
    value: "MOZO",
    label: "Mozo",
    icon: User,
    color: "bg-secondary",
    foreground: "text-secondary-foreground",
  },
  {
    value: "CAJA",
    label: "Cajero",
    icon: DollarSign,
    color: "bg-success",
    foreground: "text-success-foreground",
  },
];
