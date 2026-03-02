"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  History,
  LayoutGrid,
  Settings,
  Users,
  UtensilsCrossed,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar as BaseSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar";
import { usePerformance } from "@/app/contexts/PerformanceContext";
import { usePOSStore } from "@/lib/store";
import { usePreferencesStore } from "@/lib/store/preferences-store";
import { cn } from "@/lib/utils";
import { ChickenIcon } from "./ChickenIcon";

type AppRole = "admin" | "waiter" | "cashier" | "kitchen";

type NavigationItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  roles: AppRole[];
};

type NavigationGroup = {
  title: string;
  items: NavigationItem[];
};

const navigationGroups: NavigationGroup[] = [
  {
    title: "Operativo",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: BarChart3, roles: ["admin"] },
      { name: "Mapa de Mesas", href: "/tables", icon: LayoutGrid, roles: ["admin", "waiter"] },
      { name: "Caja", href: "/cashier", icon: CreditCard, roles: ["admin", "cashier", "waiter"] },
      { name: "Historial Cajas", href: "/cashier/history", icon: History, roles: ["admin"] },
    ],
  },
  {
    title: "Gestión",
    items: [
      { name: "Gestión de Platos", href: "/admin/dishes", icon: UtensilsCrossed, roles: ["admin"] },
      { name: "Gestión de Menús", href: "/admin/menus", icon: Calendar, roles: ["admin"] },
    ],
  },
  {
    title: "Análisis",
    items: [{ name: "Ventas Mozos", href: "/admin/waiter-sales", icon: Users, roles: ["admin"] }],
  },
  {
    title: "Sistema",
    items: [{ name: "Administración", href: "/admin", icon: Settings, roles: ["admin"] }],
  },
];

interface SidebarProps {
  className?: string;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

type FilteredGroup = {
  title: string;
  items: NavigationItem[];
};

export function Sidebar({ className, isMobileOpen = false, onMobileClose }: SidebarProps) {
  const role = usePOSStore((state) => state.currentUser?.role ?? null);
  const { desktopSidebarCollapsed, setDesktopSidebarCollapsed } = usePreferencesStore();
  const { isPerformanceMode } = usePerformance();

  const groups = useMemo<FilteredGroup[]>(() => {
    if (!role) return [];

    return navigationGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.roles.includes(role)),
      }))
      .filter((group) => group.items.length > 0);
  }, [role]);

  return (
    <SidebarProvider
      className="w-auto min-h-0 shrink-0"
      open={!desktopSidebarCollapsed}
      onOpenChange={(open) => setDesktopSidebarCollapsed(!open)}
    >
      <SidebarMobileSync isMobileOpen={Boolean(isMobileOpen)} onMobileClose={onMobileClose} />
      <SidebarLayout
        className={className}
        groups={groups}
        onMobileClose={onMobileClose}
        isPerformanceMode={isPerformanceMode}
      />
    </SidebarProvider>
  );
}

function SidebarMobileSync({
  isMobileOpen,
  onMobileClose,
}: {
  isMobileOpen: boolean;
  onMobileClose?: () => void;
}) {
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const previousOpenRef = useRef(openMobile);

  useEffect(() => {
    if (!isMobile) return;
    if (openMobile === isMobileOpen) return;
    setOpenMobile(isMobileOpen);
  }, [isMobile, isMobileOpen, openMobile, setOpenMobile]);

  useEffect(() => {
    if (!isMobile || !onMobileClose) {
      previousOpenRef.current = openMobile;
      return;
    }

    if (previousOpenRef.current && !openMobile && isMobileOpen) {
      onMobileClose();
    }

    previousOpenRef.current = openMobile;
  }, [isMobile, isMobileOpen, onMobileClose, openMobile]);

  return null;
}

function SidebarLayout({
  className,
  groups,
  onMobileClose,
  isPerformanceMode,
}: {
  className?: string;
  groups: FilteredGroup[];
  onMobileClose?: () => void;
  isPerformanceMode: boolean;
}) {
  const { isMobile, state, toggleSidebar, setOpenMobile } = useSidebar();
  const setDesktopSidebarCollapsed = usePreferencesStore((store) => store.setDesktopSidebarCollapsed);
  const isExpanded = state === "expanded";

  const closeMobileSidebar = () => {
    if (!isMobile) return;
    setOpenMobile(false);
    onMobileClose?.();
  };

  const handleNavSelect = () => {
    closeMobileSidebar();

    if (!isMobile && !isExpanded) {
      setDesktopSidebarCollapsed(true);
      requestAnimationFrame(() => setDesktopSidebarCollapsed(true));
    }
  };

  return (
    <BaseSidebar
      collapsible="icon"
      variant="sidebar"
      className={cn(
        "border-r border-border bg-card",
        isPerformanceMode
          ? "[&_[data-slot=sidebar-gap]]:transition-none [&_[data-slot=sidebar-container]]:transition-none"
          : "[&_[data-slot=sidebar-gap]]:duration-150 [&_[data-slot=sidebar-gap]]:ease-out [&_[data-slot=sidebar-container]]:duration-150 [&_[data-slot=sidebar-container]]:ease-out",
        className
      )}
    >
      <SidebarHeader className={cn("px-3 pb-2.5", isMobile ? "pt-3" : "pt-4")}>
        <div
          className={cn(
            "flex items-center rounded-xl border border-border/70 bg-sidebar-accent",
            isMobile ? "h-12" : "h-14",
            isExpanded ? "justify-start gap-3 px-2.5" : "justify-center"
          )}
        >
          <div className={cn(
            "flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm",
            isMobile ? "h-8 w-8" : "h-9 w-9"
          )}>
            <ChickenIcon className={cn(isMobile ? "h-4 w-4" : "h-5 w-5")} />
          </div>

          <div className={cn("min-w-0", !isExpanded && "hidden")}>
            <p className={cn("truncate font-semibold leading-tight text-foreground", isMobile ? "text-sm" : "text-sm")}>La Posada</p>
            <p className="truncate text-[10px] text-muted-foreground">Pollería y Restaurante</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className={cn("px-2 pb-2", isMobile ? "gap-2" : "gap-4")}>
        {groups.map((group) => (
          <SidebarGroup key={group.title} className="p-0">
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
              {group.title}
            </SidebarGroupLabel>

            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => (
                  <SidebarNavItem
                    key={item.name}
                    item={item}
                    isMobile={isMobile}
                    onNavigate={handleNavSelect}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-border px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2">
        <SidebarMenu className="gap-0.5">
          {isMobile ? (
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={closeMobileSidebar}
                size="default"
                className="h-10 rounded-xl text-muted-foreground"
              >
                <X className="h-4 w-4" />
                <span>Cerrar</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ) : (
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={toggleSidebar}
                tooltip={isExpanded ? "Colapsar menú" : "Expandir menú"}
                size="lg"
                className="h-11 rounded-xl text-muted-foreground"
              >
                {isExpanded ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                <span>{isExpanded ? "Colapsar menú" : "Expandir menú"}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarFooter>

    </BaseSidebar>
  );
}

const SidebarNavItem = memo(function SidebarNavItem({
  item,
  isMobile,
  onNavigate,
}: {
  item: NavigationItem;
  isMobile: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive =
    pathname === item.href ||
    (item.href !== "/" && pathname.startsWith(`${item.href}/`));

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate();
    router.push(item.href);
  };

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        tooltip={item.name}
        size={isMobile ? "default" : "lg"}
        className={cn(
          "rounded-xl text-sm font-medium",
          isMobile ? "h-10" : "h-11",
          "group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:justify-center"
        )}
      >
        <Link href={item.href} onClick={handleClick}>
          <item.icon className={cn(
            "shrink-0 group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-6",
            isMobile ? "h-4 w-4" : "h-5 w-5"
          )} />
          <span>{item.name}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
});
