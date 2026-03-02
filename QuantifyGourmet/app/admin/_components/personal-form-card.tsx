import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Lock, Plus, User } from "lucide-react";
import type { Sede, UsuarioFormData, UserRole } from "./admin-types";
import { ROLES } from "./admin-helpers";

interface PersonalFormCardProps {
  usuarioForm: UsuarioFormData;
  selectedRol: string;
  sedes: Sede[];
  mode: "create" | "edit";
  onChangeForm: (next: UsuarioFormData) => void;
  onSelectRol: (rol: string) => void;
  onSubmit: () => void;
  onCancelEdit: () => void;
}

export default function PersonalFormCard({
  usuarioForm,
  selectedRol,
  sedes,
  mode,
  onChangeForm,
  onSelectRol,
  onSubmit,
  onCancelEdit,
}: PersonalFormCardProps) {
  const isEditing = mode === "edit";

  return (
    <Card className="border border-border shadow-sm bg-card lg:col-span-3">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <div className="bg-accent p-1.5 rounded-lg">
            <User className="w-5 h-5 text-primary" />
          </div>
          {isEditing ? "Editar Personal" : "Registrar Nuevo Personal"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
            Información Personal
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Nombres Completos</Label>
              <div className="relative">
                <Input
                  placeholder="Ej. Juan Carlos"
                  value={usuarioForm.nombres}
                  onChange={(e) => onChangeForm({ ...usuarioForm, nombres: e.target.value })}
                  className="pl-10 border-border focus:border-primary"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Apellidos</Label>
              <div className="relative">
                <Input
                  placeholder="Ej. Pérez Gomez"
                  value={usuarioForm.apellidos}
                  onChange={(e) => onChangeForm({ ...usuarioForm, apellidos: e.target.value })}
                  className="pl-10 border-border focus:border-primary"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">DNI (Usuario)</Label>
              <div className="relative">
                <Input
                  placeholder="Documento de Identidad"
                  value={usuarioForm.dni}
                  onChange={(e) => onChangeForm({ ...usuarioForm, dni: e.target.value })}
                  maxLength={8}
                  disabled={isEditing}
                  className="pl-10 border-border focus:border-primary"
                />
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Contraseña</Label>
              <div className="relative">
                <Input
                  type="password"
                  placeholder={isEditing ? "Dejar vacía para mantener contraseña actual" : "••••••"}
                  value={usuarioForm.password}
                  onChange={(e) => onChangeForm({ ...usuarioForm, password: e.target.value })}
                  className="pl-10 border-border focus:border-primary"
                />
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
            Asignación de Rol
          </h4>
          <div className="grid grid-cols-4 gap-3">
            {ROLES.map((rol) => {
              const Icon = rol.icon;
              const isSelected = selectedRol === rol.value;
              return (
                <button
                  key={rol.value}
                  type="button"
                  onClick={() => {
                    onSelectRol(rol.value);
                    onChangeForm({ ...usuarioForm, rol: rol.value as UserRole });
                  }}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    isSelected
                      ? "border-primary bg-accent"
                      : "border-border bg-card hover:border-muted"
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      isSelected ? rol.color : "bg-muted"
                    }`}
                  >
                    <Icon className={`w-6 h-6 ${rol.foreground}`} />
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isSelected ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {rol.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-border" />

        <div className="grid grid-cols-1 gap-6">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Asignar Sede</Label>
            <div className="flex gap-2">
              {sedes.filter((s) => s.activo).map((sede) => (
                <button
                  key={sede.id}
                  type="button"
                  onClick={() => onChangeForm({ ...usuarioForm, sedeId: sede.id })}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    usuarioForm.sedeId === sede.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {sede.nombre}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          {isEditing && (
            <Button
              variant="outline"
              onClick={onCancelEdit}
              className="mr-2"
            >
              Cancelar edición
            </Button>
          )}
          <Button
            onClick={onSubmit}
            disabled={
              !usuarioForm.nombres ||
              !usuarioForm.apellidos ||
              !usuarioForm.dni ||
              (!isEditing && !usuarioForm.password)
            }
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-8"
          >
            <Plus className="w-4 h-4 mr-2 text-primary-foreground" />
            {isEditing ? "Guardar Cambios" : "Crear Usuario"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
