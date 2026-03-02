import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Users } from "lucide-react";
import type { ReactNode } from "react";

interface AdminTabsProps {
  value: string;
  onValueChange: (value: string) => void;
  generalContent: ReactNode;
  personalContent: ReactNode;
}

export default function AdminTabs({
  value,
  onValueChange,
  generalContent,
  personalContent,
}: AdminTabsProps) {
  return (
    <Tabs value={value} onValueChange={onValueChange} className="space-y-6">
      <TabsList className="bg-card border border-border p-1 h-auto rounded-xl shadow-sm">
        <TabsTrigger
          value="general"
          className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md rounded-lg py-2.5 px-4"
        >
          <Settings className="w-4 h-4 mr-2" /> General
        </TabsTrigger>
        <TabsTrigger
          value="personal"
          className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md rounded-lg py-2.5 px-4"
        >
          <Users className="w-4 h-4 mr-2" /> Personal
        </TabsTrigger>
      </TabsList>

      <TabsContent value="general" className="space-y-6">
        {generalContent}
      </TabsContent>

      <TabsContent value="personal">{personalContent}</TabsContent>
    </Tabs>
  );
}
