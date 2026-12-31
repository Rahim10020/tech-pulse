"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Header from "@/components/layout/Header";

const AUTH_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password"];

function isAuthPath(pathname) {
  return AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

// Sur la page de création, l'en-tête est caché en mode éditeur
function CreatePageHeader() {
  const searchParams = useSearchParams();
  const isEditorMode =
    searchParams.get("editor") === "1" || searchParams.get("mode") === "editor";

  return isEditorMode ? null : <Header />;
}

export default function AppShell({ children }) {
  const pathname = usePathname();

  return (
    <>
      {pathname === "/create" ? (
        <Suspense fallback={null}>
          <CreatePageHeader />
        </Suspense>
      ) : (
        !isAuthPath(pathname) && <Header />
      )}
      {children}
    </>
  );
}
