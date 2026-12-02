"use client";

import { WifiOffIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function OfflineNotice() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

  if (online) {
    return null;
  }

  return (
    <output className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-status-regular px-4 py-2 text-sm font-medium text-foreground">
      <WifiOffIcon className="size-4" aria-hidden />
      Sin conexión. Los cambios no se guardan hasta que vuelva.
    </output>
  );
}
