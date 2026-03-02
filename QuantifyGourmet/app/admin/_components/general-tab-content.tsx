import type { ReactNode } from "react";

interface GeneralTabContentProps {
  businessInfoCard: ReactNode;
  locationsCard: ReactNode;
}

export default function GeneralTabContent({
  businessInfoCard,
  locationsCard,
}: GeneralTabContentProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {businessInfoCard}
      {locationsCard}
    </div>
  );
}
