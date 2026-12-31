"use client";

import { useCallback, useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

/**
 * Demande une confirmation avec la fenêtre du site au lieu de confirm().
 *
 *   const { confirm, confirmDialog } = useConfirm();
 *   if (!(await confirm({ title, message, type: "danger" }))) return;
 *
 * confirmDialog doit être placé dans le rendu de la page.
 */
export function useConfirm() {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setRequest({ options, resolve });
      }),
    [],
  );

  const answer = (accepted) => {
    request?.resolve(accepted);
    setRequest(null);
  };

  const confirmDialog = (
    <ConfirmDialog
      {...request?.options}
      isOpen={!!request}
      onConfirm={() => answer(true)}
      onCancel={() => answer(false)}
    />
  );

  return { confirm, confirmDialog };
}
