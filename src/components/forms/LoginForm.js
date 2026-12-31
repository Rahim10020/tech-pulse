"use client";

import { useState } from "react";
import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import GoogleLoginButton from "@/components/forms/GoogleLoginButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginForm({ onSubmit, isLoading }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="space-y-4">
      <GoogleLoginButton disabled={isLoading} />

      <form onSubmit={handleSubmit} className="space-y-4 mt-6">
        <Input
          label="Adresse e-mail"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder=""
          required
          className="h5-title"
        />

        <Input
          label="Mot de passe"
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder=""
          required
          className="h5-title"
          showPasswordToggle={true}
        />

        <div className="text-right">
          <Link
            href={ROUTES.FORGOT_PASSWORD}
            className="small-text text-gray-500 hover:text-gray-700 underline"
          >
            Mot de passe oublié ?
          </Link>
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full h5-title"
          isLoading={isLoading}
        >
          {isLoading ? "Connexion..." : "Se connecter"}
        </Button>

        <p className="small-text text-center text-gray-500 mt-4">
          Vous n&apos;avez pas de compte ?{" "}
          <Link
            href={ROUTES.SIGNUP}
            className="text-teal-600 hover:text-teal-700 underline"
          >
            S&apos;inscrire
          </Link>
        </p>
      </form>
    </div>
  );
}
