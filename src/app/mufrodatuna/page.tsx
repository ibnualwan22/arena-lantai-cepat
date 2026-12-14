import { Suspense } from "react";
import CmsShell from "@/components/CmsShell";
import MufrodatunaSectionClient from "@/components/MufrodatunaSectionClient";

export default function MufrodatunaPage() {
  return (
    <CmsShell>
      <Suspense fallback={<div className="text-sm text-slate-400 py-10 text-center">Memuat halaman Mufrodatuna…</div>}>
        <MufrodatunaSectionClient />
      </Suspense>
    </CmsShell>
  );
}
