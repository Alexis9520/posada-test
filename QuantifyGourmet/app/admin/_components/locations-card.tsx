import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { Sede, SedeFormData } from "./admin-types";
import { getSedeIcon } from "./admin-helpers";

interface LocationsCardProps {
  sedes: Sede[];
  loading: boolean;
  sedeForm: SedeFormData;
  editingSede: Sede | null;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  onOpenCreate: () => void;
  onSave: () => void;
  onEdit: (sede: Sede) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onChangeForm: (next: SedeFormData) => void;
}

export default function LocationsCard({
  sedes,
  loading,
  sedeForm,
  editingSede,
  isModalOpen,
  setIsModalOpen,
  onOpenCreate,
  onSave,
  onEdit,
  onDelete,
  onRestore,
  onChangeForm,
}: LocationsCardProps) {
  return (
    <Card className="border border-border shadow-sm bg-card">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <div className="bg-accent p-1.5 rounded-lg">
              <MapPin className="w-5 h-5 text-primary" />
            </div>
            Sedes y Sucursales
          </CardTitle>
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={onOpenCreate}
              >
                <Plus className="w-4 h-4 mr-1" />
                Nueva
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{editingSede ? "Editar Sede" : "Nueva Sede"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="sedeNombre">Nombre</Label>
                  <Input
                    id="sedeNombre"
                    value={sedeForm.nombre}
                    onChange={(e) => onChangeForm({ ...sedeForm, nombre: e.target.value })}
                    placeholder="Ej: Sede Central"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sedeTipo">Tipo</Label>
                  <Select
                    value={sedeForm.tipo}
                    onValueChange={(value: "RESTAURANTE" | "POLLERIA" | "DELIVERY_HUB") =>
                      onChangeForm({ ...sedeForm, tipo: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RESTAURANTE">Restaurante</SelectItem>
                      <SelectItem value="POLLERIA">Pollería</SelectItem>
                      <SelectItem value="DELIVERY_HUB">Delivery Hub</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sedeDireccion">Dirección</Label>
                  <Input
                    id="sedeDireccion"
                    value={sedeForm.direccion}
                    onChange={(e) => onChangeForm({ ...sedeForm, direccion: e.target.value })}
                    placeholder="Av. Principal 123"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sedeTelefono">Teléfono</Label>
                  <Input
                    id="sedeTelefono"
                    value={sedeForm.telefono}
                    onChange={(e) => onChangeForm({ ...sedeForm, telefono: e.target.value })}
                    placeholder="987654321"
                  />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancelar</Button>
                </DialogClose>
                <Button
                  onClick={onSave}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {editingSede ? "Guardar Cambios" : "Crear Sede"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-[320px] overflow-y-auto">
          {loading ? (
            <div className="text-center py-4 text-muted-foreground">Cargando sedes...</div>
          ) : sedes.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              No hay sedes registradas
            </div>
          ) : (
            sedes.map((sede) => (
              <div
                key={sede.id}
                className="flex items-center justify-between p-3 bg-muted rounded-lg border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-card p-2 rounded-lg shadow-sm">
                    {getSedeIcon(sede.tipo, "w-5 h-5 text-primary")}
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">
                      {sede.nombre} - {sede.tipo === "RESTAURANTE" ? "Restaurante" : sede.tipo === "POLLERIA" ? "Pollería" : "Delivery Hub"}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {sede.direccion || "Sin dirección"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {sede.activo ? (
                    <>
                      <span className="text-xs font-medium text-success bg-success/10 px-2 py-1 rounded-full">
                        Activo
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        onClick={() => onEdit(sede)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => onDelete(sede.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-full">
                        Inactivo
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-success"
                        onClick={() => onRestore(sede.id)}
                        title="Restaurar"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
