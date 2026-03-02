import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CloudUpload, Printer, Save } from "lucide-react";
import type { PrintSettings } from "./admin-types";

interface PrintSettingsCardProps {
  printSettings: PrintSettings;
  onChange: (next: PrintSettings) => void;
  onSave: () => void;
}

export default function PrintSettingsCard({
  printSettings,
  onChange,
  onSave,
}: PrintSettingsCardProps) {
  return (
    <Card className="border border-border shadow-sm bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <div className="bg-accent p-1.5 rounded-lg">
            <Printer className="w-5 h-5 text-primary" />
          </div>
          Ajustes de Impresión
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Impresora Cocina (KDS)</Label>
            <Select
              value={printSettings.impresoraCocina}
              onValueChange={(value) => onChange({ ...printSettings, impresoraCocina: value })}
            >
              <SelectTrigger className="border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EPSON TM-T20III">EPSON TM-T20III</SelectItem>
                <SelectItem value="EPSON TM-T88V">EPSON TM-T88V</SelectItem>
                <SelectItem value="STAR TSP143">STAR TSP143</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">Impresora Barra</Label>
            <Select
              value={printSettings.impresoraBarra}
              onValueChange={(value) => onChange({ ...printSettings, impresoraBarra: value })}
            >
              <SelectTrigger className="border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EPSON TM-m30">EPSON TM-m30</SelectItem>
                <SelectItem value="EPSON TM-T20III">EPSON TM-T20III</SelectItem>
                <SelectItem value="STAR mC-Print3">STAR mC-Print3</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">Logo en Recibo</Label>
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
            <CloudUpload className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-sm text-foreground font-medium">Arrastre o click para subir</p>
            <p className="text-xs text-muted-foreground mt-1">PNG, JPG (Max 2MB)</p>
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
