import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";

interface AdminHeaderProps {
  activeTab: string;
  onHelp: () => void;
}

export default function AdminHeader({ activeTab, onHelp }: AdminHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-6 gap-4">
      <div className="flex items-center gap-3">
        <div>
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            {activeTab === "personal" ? "Gestión de Personal" : "Configuración General"}
          </h1>
        <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            {activeTab === "personal"
              ? "Registro y Gestión de Usuarios Internos"
              : "Gestione los ajustes globales del sistema, sedes y seguridad."}
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-start border-border text-primary hover:bg-accent h-9"
        onClick={onHelp}
      >
        <HelpCircle className="w-4 h-4 mr-2" />
        Ayuda
      </Button>
    </div>
  );
}
