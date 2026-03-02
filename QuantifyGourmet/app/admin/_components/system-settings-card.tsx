import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Save, Settings, Volume2 } from "lucide-react";
import type { SystemSettings } from "./admin-types";

interface SystemSettingsCardProps {
  systemSettings: SystemSettings;
  onChange: (next: SystemSettings) => void;
  onSave: () => void;
}

export default function SystemSettingsCard({
  systemSettings,
  onChange,
  onSave,
}: SystemSettingsCardProps) {
  return (
    <Card className="border border-border shadow-sm bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <div className="bg-accent p-1.5 rounded-lg">
            <Settings className="w-5 h-5 text-primary" />
          </div>
          Sistema y Notificaciones
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium text-foreground flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-muted-foreground" />
              Alerta de Sonido
            </Label>
            <p className="text-xs text-muted-foreground">
              Reproducir sonido al recibir nuevos pedidos
            </p>
          </div>
          <Switch
            checked={systemSettings.alertaSonido}
            onCheckedChange={(checked) => onChange({ ...systemSettings, alertaSonido: checked })}
            className="data-[state=checked]:bg-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Moneda</Label>
            <Select
              value={systemSettings.moneda}
              onValueChange={(value) => onChange({ ...systemSettings, moneda: value })}
            >
              <SelectTrigger className="border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PEN">Nuevo Sol (S/.)</SelectItem>
                <SelectItem value="USD">Dólar ($)</SelectItem>
                <SelectItem value="EUR">Euro (€)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Idioma</Label>
            <Select
              value={systemSettings.idioma}
              onValueChange={(value) => onChange({ ...systemSettings, idioma: value })}
            >
              <SelectTrigger className="border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="es">Español (Latinoamérica)</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={onSave} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            <Save className="w-4 h-4 mr-2 text-primary-foreground" />
            Guardar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
