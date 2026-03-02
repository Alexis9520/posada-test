import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Store } from "lucide-react";
import type { RestaurantInfo } from "./admin-types";

interface BusinessInfoCardProps {
  restaurantInfo: RestaurantInfo;
  onChange: (next: RestaurantInfo) => void;
  onSave: () => void;
}

export default function BusinessInfoCard({
  restaurantInfo,
  onChange,
  onSave,
}: BusinessInfoCardProps) {
  return (
    <Card className="border border-border shadow-sm bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <div className="bg-accent p-1.5 rounded-lg">
            <Store className="w-5 h-5 text-primary" />
          </div>
          Información del Negocio
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="nombreComercial" className="text-sm font-medium text-foreground">
            Nombre Comercial
          </Label>
          <Input
            id="nombreComercial"
            value={restaurantInfo.nombreComercial}
            onChange={(e) =>
              onChange({ ...restaurantInfo, nombreComercial: e.target.value })
            }
            className="border-border focus:border-primary focus:ring-primary/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="ruc" className="text-sm font-medium text-foreground">
              RUC / ID Tributario
            </Label>
            <Input
              id="ruc"
              value={restaurantInfo.ruc}
              onChange={(e) => onChange({ ...restaurantInfo, ruc: e.target.value })}
              className="border-border focus:border-primary focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="telefono" className="text-sm font-medium text-foreground">
              Teléfono Contacto
            </Label>
            <Input
              id="telefono"
              value={restaurantInfo.telefono}
              onChange={(e) =>
                onChange({ ...restaurantInfo, telefono: e.target.value })
              }
              className="border-border focus:border-primary focus:ring-primary/20"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="direccionLegal" className="text-sm font-medium text-foreground">
            Dirección Legal
          </Label>
          <Input
            id="direccionLegal"
            value={restaurantInfo.direccionLegal}
            onChange={(e) =>
              onChange({ ...restaurantInfo, direccionLegal: e.target.value })
            }
            className="border-border focus:border-primary focus:ring-primary/20"
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={onSave} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            <Save className="w-4 h-4 mr-2 text-primary-foreground" />
            Guardar Cambios
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
