/** @description Page de connexion utilisateur */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/routes";
import { useAuth } from "@/context/AuthProvider";
import { useToast } from "@/context/ToastProvider";
import LoginForm from "@/components/forms/LoginForm";

// Page demandée avant la connexion, seulement si elle est sur ce site
function getCallbackPath() {
  const path = new URLSearchParams(window.location.search).get("callbackUrl");
  return path && /^\/(?![/\\])/.test(path) ? path : ROUTES.HOME;
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (formData) => {
    setIsLoading(true);

    try {
      const result = await login(formData.email, formData.password);

      if (result.success) {
        showToast("Connexion réussie !", "success");
        router.push(getCallbackPath());
      } else {
        showToast(result.error || "Erreur de connexion", "error");
      }
    } catch (error) {
      showToast("Une erreur est survenue", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto pt-24 px-6">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-poppins font-bold text-gray-900 mb-2">
          Connexion
        </h1>
      </div>

      <LoginForm onSubmit={handleLogin} isLoading={isLoading} />
    </div>
  );
}
