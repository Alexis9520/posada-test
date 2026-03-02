import type { ReactNode } from "react";

interface PersonalTabContentProps {
  formCard: ReactNode;
  listCard: ReactNode;
}

export default function PersonalTabContent({ formCard, listCard }: PersonalTabContentProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {formCard}
      {listCard}
    </div>
  );
}
