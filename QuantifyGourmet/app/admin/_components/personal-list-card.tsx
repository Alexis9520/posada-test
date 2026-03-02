import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PauseCircle, Pencil, Power, RotateCcw, Search, Trash2 } from "lucide-react";
import type { UserAccountStatus, UserStatusFilter, Usuario } from "./admin-types";
import { getRolConfig } from "./admin-helpers";

interface PersonalListCardProps {
  usuarios: Usuario[];
  filteredUsuarios: Usuario[];
  loading: boolean;
  searchQuery: string;
  statusFilter: UserStatusFilter;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: UserStatusFilter) => void;
  onEdit: (usuario: Usuario) => void;
  onSetStatus: (usuario: Usuario, estado: UserAccountStatus) => void;
  canManageStatus: boolean;
}

export default function PersonalListCard({
  usuarios,
  filteredUsuarios,
  loading,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onEdit,
  onSetStatus,
  canManageStatus,
}: PersonalListCardProps) {
  const statusFilters: Array<{ value: UserStatusFilter; label: string }> = [
    { value: "ACTIVO", label: "Activos" },
    { value: "SUSPENDIDO", label: "Suspendidos" },
    { value: "INACTIVO", label: "Inactivos" },
    { value: "TODOS", label: "Todos" },
  ];

  const getStatus = (usuario: Usuario): UserAccountStatus => {
    if (usuario.estadoCuenta) return usuario.estadoCuenta;
    return usuario.activo ? "ACTIVO" : "INACTIVO";
  };

  return (
    <Card className="border border-border shadow-sm bg-card lg:col-span-2">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">Personal Registrado</CardTitle>
          <button className="text-sm text-primary hover:text-primary/80 font-medium">
            Ver Todo
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar personal..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 border-border focus:border-primary"
          />
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => onStatusFilterChange(filter.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                statusFilter === filter.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {loading ? (
            <div className="text-center py-4 text-muted-foreground">Cargando...</div>
          ) : filteredUsuarios.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              No hay usuarios registrados
            </div>
          ) : (
            filteredUsuarios.map((usuario) => {
              const rolConfig = getRolConfig(usuario.rol);
              const Icon = rolConfig.icon;
              const status = getStatus(usuario);
              return (
                <div
                  key={usuario.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-xl border border-border"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage
                        src={`https://api.dicebear.com/7.x/initials/svg?seed=${usuario.nombres} ${usuario.apellidos}`}
                      />
                      <AvatarFallback className={rolConfig.color}>
                        <Icon className={`w-4 h-4 ${rolConfig.foreground}`} />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-medium text-foreground text-sm">
                        {usuario.nombres} {usuario.apellidos}
                      </h4>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Icon className="w-3 h-3" />
                        {rolConfig.label} • {usuario.sedeNombre || "Sin sede"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {status === "ACTIVO" ? (
                      <span className="text-xs font-medium text-success bg-success/10 px-2 py-1 rounded-full">
                        ACTIVO
                      </span>
                    ) : status === "SUSPENDIDO" ? (
                      <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded-full">
                        SUSPENDIDO
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-full">
                        INACTIVO
                      </span>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-primary"
                      disabled={status !== "ACTIVO"}
                      onClick={() => onEdit(usuario)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>

                    {canManageStatus && status === "ACTIVO" && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-amber-600"
                          onClick={() => onSetStatus(usuario, "SUSPENDIDO")}
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => onSetStatus(usuario, "INACTIVO")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    )}

                    {canManageStatus && status === "SUSPENDIDO" && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-success"
                          onClick={() => onSetStatus(usuario, "ACTIVO")}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => onSetStatus(usuario, "INACTIVO")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    )}

                    {canManageStatus && status === "INACTIVO" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-success"
                        onClick={() => onSetStatus(usuario, "ACTIVO")}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="text-xs text-muted-foreground text-center mt-4">
          Mostrando {filteredUsuarios.length} de {usuarios.length} usuarios
        </p>
      </CardContent>
    </Card>
  );
}
