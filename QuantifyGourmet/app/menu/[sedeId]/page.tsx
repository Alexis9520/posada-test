"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function LegacyMenuBySedePage({ params }: { params: { sedeId: string } }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/menu?sede=${params.sedeId}`);
  }, [params.sedeId, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-orange-50">
      <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
    </div>
  );
}
