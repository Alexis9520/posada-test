"use client";

import { usePOSStore } from "@/lib/store";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-hot-toast";
import { useState, useEffect, useCallback, useRef } from "react";
import { AlertTriangle, CheckCircle2, PauseCircle } from "lucide-react";
import AdminHeader from "./_components/admin-header";
import AdminTabs from "./_components/admin-tabs";
import BusinessInfoCard from "./_components/business-info-card";
import LocationsCard from "./_components/locations-card";
import GeneralTabContent from "./_components/general-tab-content";
import PersonalFormCard from "./_components/personal-form-card";
import PersonalListCard from "./_components/personal-list-card";
import PersonalTabContent from "./_components/personal-tab-content";
import type {
  Sede,
  SedeFormData,
  UserAccountStatus,
  UserStatusFilter,
  Usuario,
  UsuarioFormData,
  RestaurantInfo,
} from "./_components/admin-types";

import { API_URL } from "@/lib/config";

type UserStatusActionState = {
  usuario: Usuario;
  nextEstado: UserAccountStatus;
} | null;

export default function AdminPage() {
  const { currentUser } = usePOSStore();

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  
  // Estados para sedes
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [loadingSedes, setLoadingSedes] = useState(false);
  const [isSedeModalOpen, setIsSedeModalOpen] = useState(false);
  const [editingSede, setEditingSede] = useState<Sede | null>(null);
  const [sedeForm, setSedeForm] = useState<SedeFormData>({
    nombre: "",
    tipo: "RESTAURANTE",
    direccion: "",
    telefono: "",
  });

  // Estados para usuarios/personal
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loadingUsuarios, setLoadingUsuarios] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [usuarioForm, setUsuarioForm] = useState<UsuarioFormData>({
    dni: "",
    password: "",
    nombres: "",
    apellidos: "",
    rol: "MOZO",
    sedeId: "",
  });
  const [selectedRol, setSelectedRol] = useState<string>("MOZO");
  const [editingUsuario, setEditingUsuario] = useState<Usuario | null>(null);
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>("ACTIVO");
  const [statusDialog, setStatusDialog] = useState<UserStatusActionState>(null);
  const [statusReason, setStatusReason] = useState("");
  const [isSubmittingStatus, setIsSubmittingStatus] = useState(false);
  const personalFormRef = useRef<HTMLDivElement | null>(null);

  // Estados para información del negocio
  const [restaurantInfo, setRestaurantInfo] = useState<RestaurantInfo>({
    nombreComercial: "La Posada",
    ruc: "20123456789",
    telefono: "+51 987 654 321",
    direccionLegal: "Av. Larco 123, Miraflores, Lima",
  });



  // Mobile sidebar handlers
  const handleMobileMenuToggle = () => {
    setIsMobileSidebarOpen(!isMobileSidebarOpen);
  };

  const handleMobileSidebarClose = () => {
    setIsMobileSidebarOpen(false);
  };

  // Funciones para la API de Sedes
  const fetchSedes = useCallback(async () => {
    if (!currentUser?.token) return;
    
    setLoadingSedes(true);
    try {
      const response = await fetch(`${API_URL}/sedes`, {
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Error al cargar sedes");
      }

      const data = await response.json();
      setSedes(data);
    } catch (error) {
      console.error("Error fetching sedes:", error);
      toast.error("Error al cargar las sedes");
    } finally {
      setLoadingSedes(false);
    }
  }, [currentUser?.token]);

  const createSede = async () => {
    if (!currentUser?.token) return;

    try {
      const response = await fetch(`${API_URL}/sedes`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sedeForm),
      });

      if (!response.ok) {
        throw new Error("Error al crear sede");
      }

      await fetchSedes();
      setIsSedeModalOpen(false);
      resetSedeForm();
      toast.success("Sede creada exitosamente");
    } catch (error) {
      console.error("Error creating sede:", error);
      toast.error("Error al crear la sede");
    }
  };

  const updateSede = async () => {
    if (!currentUser?.token || !editingSede) return;

    try {
      const response = await fetch(`${API_URL}/sedes/${editingSede.id}`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sedeForm),
      });

      if (!response.ok) {
        throw new Error("Error al actualizar sede");
      }

      await fetchSedes();
      setIsSedeModalOpen(false);
      setEditingSede(null);
      resetSedeForm();
      toast.success("Sede actualizada exitosamente");
    } catch (error) {
      console.error("Error updating sede:", error);
      toast.error("Error al actualizar la sede");
    }
  };

  const deleteSede = async (id: string) => {
    if (!currentUser?.token) return;

    try {
      const response = await fetch(`${API_URL}/sedes/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Error al eliminar sede");
      }

      await fetchSedes();
      toast.success("Sede eliminada correctamente");
    } catch (error) {
      console.error("Error deleting sede:", error);
      toast.error("Error al eliminar la sede");
    }
  };

  const restoreSede = async (id: string) => {
    if (!currentUser?.token) return;

    try {
      const response = await fetch(`${API_URL}/sedes/${id}/restore`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Error al restaurar sede");
      }

      await fetchSedes();
      toast.success("Sede restaurada correctamente");
    } catch (error) {
      console.error("Error restoring sede:", error);
      toast.error("Error al restaurar la sede");
    }
  };

  const resetSedeForm = () => {
    setSedeForm({
      nombre: "",
      tipo: "RESTAURANTE",
      direccion: "",
      telefono: "",
    });
  };

  const openEditModal = (sede: Sede) => {
    setEditingSede(sede);
    setSedeForm({
      nombre: sede.nombre,
      tipo: sede.tipo,
      direccion: sede.direccion || "",
      telefono: sede.telefono || "",
    });
    setIsSedeModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingSede(null);
    resetSedeForm();
    setIsSedeModalOpen(true);
  };

  const handleSaveSede = () => {
    if (editingSede) {
      updateSede();
    } else {
      createSede();
    }
  };

  // Funciones para la API de Usuarios
  const fetchUsuarios = useCallback(async () => {
    if (!currentUser?.token) return;

    const params = new URLSearchParams();
    params.set("incluirInactivos", "true");
    if (statusFilter !== "TODOS") {
      params.set("estado", statusFilter);
    }

    setLoadingUsuarios(true);
    try {
      const response = await fetch(`${API_URL}/usuarios?${params.toString()}`, {
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Error al cargar usuarios");
      }

      const data = await response.json();
      setUsuarios(
        data.map((user: Usuario) => ({
          ...user,
          estadoCuenta: user.estadoCuenta || (user.activo ? "ACTIVO" : "INACTIVO"),
        }))
      );
    } catch (error) {
      console.error("Error fetching usuarios:", error);
      toast.error("Error al cargar el personal");
    } finally {
      setLoadingUsuarios(false);
    }
  }, [currentUser?.token, statusFilter]);

  const createUsuario = async () => {
    if (!currentUser?.token) return;

    // Validaciones
    if (usuarioForm.dni.length !== 8) {
      toast.error("El DNI debe tener 8 dígitos");
      return;
    }
    if (usuarioForm.password.length < 4) {
      toast.error("La contraseña debe tener al menos 4 caracteres");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/usuarios`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dni: usuarioForm.dni,
          password: usuarioForm.password,
          nombres: usuarioForm.nombres,
          apellidos: usuarioForm.apellidos,
          rol: usuarioForm.rol,
          sedeId: usuarioForm.sedeId || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error("Error creating user:", errorData);
        throw new Error("Error al crear usuario");
      }

      await fetchUsuarios();
      resetUsuarioForm();
      toast.success("Usuario creado exitosamente");
    } catch (error) {
      console.error("Error creating usuario:", error);
      toast.error("Error al crear el usuario");
    }
  };

  const updateUsuario = async () => {
    if (!currentUser?.token || !editingUsuario) return;

    const password = usuarioForm.password.trim();
    if (password && password.length < 4) {
      toast.error("La contraseña debe tener al menos 4 caracteres");
      return;
    }

    const payload: {
      nombres: string;
      apellidos: string;
      password?: string;
      rol: string;
      sedeId?: string;
    } = {
      nombres: usuarioForm.nombres,
      apellidos: usuarioForm.apellidos,
      rol: usuarioForm.rol,
      sedeId: usuarioForm.sedeId || undefined,
    };

    if (password) {
      payload.password = password;
    }

    try {
      const response = await fetch(`${API_URL}/usuarios/${editingUsuario.id}`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Error al actualizar usuario");
      }

      await fetchUsuarios();
      setEditingUsuario(null);
      resetUsuarioForm();
      toast.success("Usuario actualizado exitosamente");
    } catch (error) {
      console.error("Error updating usuario:", error);
      toast.error("Error al actualizar el usuario");
    }
  };

  const getUsuarioEstado = (usuario: Usuario): UserAccountStatus => {
    return usuario.estadoCuenta || (usuario.activo ? "ACTIVO" : "INACTIVO");
  };

  const requiresReason = (estado: UserAccountStatus) => estado !== "ACTIVO";

  const updateEstadoUsuario = async (
    id: string,
    estado: UserAccountStatus,
    motivo?: string
  ): Promise<boolean> => {
    if (!currentUser?.token) return false;

    try {
      const response = await fetch(`${API_URL}/usuarios/${id}/estado`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${currentUser.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ estado, motivo }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const errorMessage = errorData?.message || "Error al actualizar estado del usuario";
        throw new Error(errorMessage);
      }

      await fetchUsuarios();
      if (editingUsuario?.id === id && estado !== "ACTIVO") {
        setEditingUsuario(null);
        resetUsuarioForm();
      }

      if (estado === "ACTIVO") {
        toast.success("Cuenta activada correctamente");
      } else if (estado === "SUSPENDIDO") {
        toast.success("Cuenta suspendida correctamente");
      } else {
        toast.success("Cuenta desactivada correctamente");
      }
      return true;
    } catch (error) {
      console.error("Error updating estado usuario:", error);
      toast.error(error instanceof Error ? error.message : "Error al actualizar estado de cuenta");
      return false;
    }
  };

  const handleSetUsuarioEstado = (usuario: Usuario, estado: UserAccountStatus) => {
    if (currentUser?.backendRole !== "ADMIN_SISTEMA") {
      toast.error("Solo ADMIN_SISTEMA puede cambiar estado de cuenta");
      return;
    }

    const estadoActual = getUsuarioEstado(usuario);
    if (estadoActual === estado) return;

    setStatusDialog({ usuario, nextEstado: estado });
    setStatusReason("");
  };

  const closeStatusDialog = () => {
    if (isSubmittingStatus) return;
    setStatusDialog(null);
    setStatusReason("");
  };

  const confirmStatusChange = async () => {
    if (!statusDialog) return;

    if (requiresReason(statusDialog.nextEstado) && !statusReason.trim()) {
      toast.error("Debes indicar un motivo para continuar");
      return;
    }

    setIsSubmittingStatus(true);
    const updated = await updateEstadoUsuario(
      statusDialog.usuario.id,
      statusDialog.nextEstado,
      requiresReason(statusDialog.nextEstado) ? statusReason.trim() : undefined
    );
    setIsSubmittingStatus(false);

    if (updated) {
      closeStatusDialog();
    }
  };

  const getEstadoVisual = (estado: UserAccountStatus) => {
    if (estado === "ACTIVO") {
      return {
        label: "Activar cuenta",
        helper: "El usuario recuperará acceso al sistema.",
        buttonClass: "bg-success hover:bg-success/90 text-white",
        chipClass: "bg-success/10 text-success",
        icon: CheckCircle2,
      };
    }

    if (estado === "SUSPENDIDO") {
      return {
        label: "Suspender cuenta",
        helper: "La cuenta quedará temporalmente bloqueada.",
        buttonClass: "bg-amber-600 hover:bg-amber-700 text-white",
        chipClass: "bg-amber-100 text-amber-700",
        icon: PauseCircle,
      };
    }

    return {
      label: "Desactivar cuenta",
      helper: "La cuenta quedará inactiva hasta reactivación manual.",
      buttonClass: "bg-destructive hover:bg-destructive/90 text-white",
      chipClass: "bg-destructive/10 text-destructive",
      icon: AlertTriangle,
    };
  };

  const resetUsuarioForm = () => {
    setUsuarioForm({
      dni: "",
      password: "",
      nombres: "",
      apellidos: "",
      rol: "MOZO",
      sedeId: sedes.length > 0 ? sedes[0].id : "",
    });
    setSelectedRol("MOZO");
  };

  const startEditUsuario = (usuario: Usuario) => {
    setEditingUsuario(usuario);
    setSelectedRol(usuario.rol);
    setUsuarioForm({
      dni: usuario.dni,
      password: "",
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      rol: usuario.rol,
      sedeId: usuario.sedeId || "",
    });

    toast(`Editando usuario: ${usuario.nombres} ${usuario.apellidos}`, {
      icon: "✏️",
    });

    requestAnimationFrame(() => {
      personalFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const cancelEditUsuario = () => {
    setEditingUsuario(null);
    resetUsuarioForm();
    toast("Edición cancelada", {
      icon: "↩️",
    });
  };

  const handleSubmitUsuario = () => {
    if (editingUsuario) {
      updateUsuario();
      return;
    }

    createUsuario();
  };

  // Filtrar usuarios por búsqueda
  const filteredUsuarios = usuarios.filter((u) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      u.nombres.toLowerCase().includes(searchLower) ||
      u.apellidos.toLowerCase().includes(searchLower) ||
      u.dni.includes(searchQuery) ||
      u.rol.toLowerCase().includes(searchLower)
    );
  });

  const handleSaveBusinessInfo = () => {
    toast.success("Información del negocio actualizada");
  };

  // Cargar datos al montar
  useEffect(() => {
    if (currentUser?.token) {
      fetchSedes();
      fetchUsuarios();
    }
  }, [currentUser?.token, fetchSedes, fetchUsuarios]);

  // Actualizar sedeId por defecto cuando se cargan las sedes
  useEffect(() => {
    if (!editingUsuario && sedes.length > 0 && !usuarioForm.sedeId) {
      setUsuarioForm((prev) => ({ ...prev, sedeId: sedes[0].id }));
    }
  }, [sedes, usuarioForm.sedeId, editingUsuario]);

  const dialogCurrentStatus = statusDialog ? getUsuarioEstado(statusDialog.usuario) : null;
  const dialogTargetStatus = statusDialog?.nextEstado;
  const dialogStatusVisual = dialogTargetStatus ? getEstadoVisual(dialogTargetStatus) : null;
  const dialogNeedsReason = dialogTargetStatus ? requiresReason(dialogTargetStatus) : false;

  if (!currentUser || currentUser.role !== "admin") return null;

  return (
    <div className="flex h-screen bg-background">
      <Sidebar isMobileOpen={isMobileSidebarOpen} onMobileClose={handleMobileSidebarClose} />
      <div className="flex flex-1 flex-col">
        <Header onMobileMenuToggle={handleMobileMenuToggle} />
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <AdminHeader activeTab={activeTab} onHelp={() => toast("Función de ayuda en desarrollo")} />

          <AdminTabs
            value={activeTab}
            onValueChange={setActiveTab}
            generalContent={
              <GeneralTabContent
                businessInfoCard={
                  <BusinessInfoCard
                    restaurantInfo={restaurantInfo}
                    onChange={setRestaurantInfo}
                    onSave={handleSaveBusinessInfo}
                  />
                }
                locationsCard={
                  <LocationsCard
                    sedes={sedes}
                    loading={loadingSedes}
                    sedeForm={sedeForm}
                    editingSede={editingSede}
                    isModalOpen={isSedeModalOpen}
                    setIsModalOpen={setIsSedeModalOpen}
                    onOpenCreate={openCreateModal}
                    onSave={handleSaveSede}
                    onEdit={openEditModal}
                    onDelete={deleteSede}
                    onRestore={restoreSede}
                    onChangeForm={setSedeForm}
                  />
                }

              />
            }
            personalContent={
              <PersonalTabContent
                formCard={
                  <div ref={personalFormRef}>
                    <PersonalFormCard
                      usuarioForm={usuarioForm}
                      selectedRol={selectedRol}
                      sedes={sedes}
                      mode={editingUsuario ? "edit" : "create"}
                      onChangeForm={setUsuarioForm}
                      onSelectRol={setSelectedRol}
                      onSubmit={handleSubmitUsuario}
                      onCancelEdit={cancelEditUsuario}
                    />
                  </div>
                }
                listCard={
                  <PersonalListCard
                    usuarios={usuarios}
                    filteredUsuarios={filteredUsuarios}
                    loading={loadingUsuarios}
                    searchQuery={searchQuery}
                    statusFilter={statusFilter}
                    onSearchChange={setSearchQuery}
                    onStatusFilterChange={(value) => setStatusFilter(value)}
                    onEdit={startEditUsuario}
                    onSetStatus={handleSetUsuarioEstado}
                    canManageStatus={currentUser.backendRole === "ADMIN_SISTEMA"}
                  />
                }
              />
            }
          />

          <Dialog
            open={Boolean(statusDialog)}
            onOpenChange={(open) => {
              if (!open) {
                closeStatusDialog();
              }
            }}
          >
            <DialogContent className="sm:max-w-[560px] p-0 overflow-hidden">
              <div className="bg-gradient-to-r from-primary/10 via-accent/40 to-background p-6 border-b border-border">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-foreground">
                    {dialogStatusVisual && <dialogStatusVisual.icon className="w-5 h-5" />}
                    {dialogStatusVisual?.label || "Actualizar estado"}
                  </DialogTitle>
                  <DialogDescription>
                    {dialogStatusVisual?.helper}
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="px-6 pb-6 pt-4 space-y-4">
                {statusDialog && (
                  <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                    <p className="text-sm font-semibold text-foreground">
                      {statusDialog.usuario.nombres} {statusDialog.usuario.apellidos}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {statusDialog.usuario.rol} • {statusDialog.usuario.sedeNombre || "Sin sede"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-1 rounded-full bg-muted text-muted-foreground">
                        Estado actual: {dialogCurrentStatus}
                      </span>
                      <span className="text-muted-foreground">→</span>
                      <span className={`px-2 py-1 rounded-full ${dialogStatusVisual?.chipClass || "bg-primary/10 text-primary"}`}>
                        Nuevo estado: {dialogTargetStatus}
                      </span>
                    </div>
                  </div>
                )}

                {dialogNeedsReason && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">Motivo del cambio</p>
                    <Textarea
                      value={statusReason}
                      onChange={(event) => setStatusReason(event.target.value)}
                      placeholder="Describe brevemente el motivo del cambio de estado..."
                      className="min-h-[110px] resize-none"
                    />
                    <p className="text-xs text-muted-foreground">
                      Este motivo queda registrado para auditoría interna.
                    </p>
                  </div>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeStatusDialog}
                    disabled={isSubmittingStatus}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={confirmStatusChange}
                    disabled={isSubmittingStatus}
                    className={dialogStatusVisual?.buttonClass}
                  >
                    {isSubmittingStatus
                      ? "Guardando..."
                      : dialogStatusVisual?.label || "Guardar cambios"}
                  </Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>

        </main>
      </div>
    </div>
  );
}
