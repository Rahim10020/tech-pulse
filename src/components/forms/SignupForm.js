"use client";

import { useState } from "react";
import GoogleLoginButton from "@/components/forms/GoogleLoginButton";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/routes";

export default function SignupForm({ onSubmit, isLoading = false }) {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Le nom d'utilisateur est requis";
    } else if (formData.username.length < 3) {
      newErrors.username =
        "Le nom d'utilisateur doit contenir au moins 3 caractères";
    }

    if (!formData.email.trim()) {
      newErrors.email = "L'email est requis";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Format d'email invalide";
    }

    if (!formData.password) {
      newErrors.password = "Le mot de passe est requis";
    } else {
      const passwordErrors = [];

      if (formData.password.length < 8) {
        passwordErrors.push(
          "Le mot de passe doit contenir au moins 8 caractères",
        );
      }

      if (!/(?=.*[a-z])/.test(formData.password)) {
        passwordErrors.push(
          "Le mot de passe doit contenir au moins une lettre minuscule",
        );
      }

      if (!/(?=.*[A-Z])/.test(formData.password)) {
        passwordErrors.push(
          "Le mot de passe doit contenir au moins une lettre majuscule",
        );
      }

      if (!/(?=.*\d)/.test(formData.password)) {
        passwordErrors.push(
          "Le mot de passe doit contenir au moins un chiffre",
        );
      }

      if (passwordErrors.length > 0) {
        newErrors.password = passwordErrors.join(", ");
      }
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Veuillez confirmer votre mot de passe";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Les mots de passe ne correspondent pas";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (validateForm()) {
      onSubmit({
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
    }
  };

  return (
    <div className="space-y-4">
      <GoogleLoginButton disabled={isLoading} />

      <form onSubmit={handleSubmit} className="space-y-4 mt-6">
        {/* Username Field */}
        <Input
          label="Nom d'utilisateur"
          type="text"
          name="username"
          value={formData.username}
          onChange={handleChange}
          error={errors.username}
          placeholder=""
          disabled={isLoading}
          autoComplete="username"
          className="h5-title"
          required
        />

        {/* Email Field */}
        <Input
          label="Adresse e-mail"
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          placeholder=""
          disabled={isLoading}
          autoComplete="email"
          className="h5-title"
          required
        />

        {/* Password Field */}
        <Input
          label="Mot de passe"
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          error={errors.password}
          placeholder=""
          disabled={isLoading}
          autoComplete="new-password"
          className="h5-title"
          showPasswordToggle={true}
          required
        />

        {/* Confirm Password Field */}
        <Input
          label="Confirmer le mot de passe"
          type="password"
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          placeholder=""
          disabled={isLoading}
          autoComplete="new-password"
          className="h5-title"
          showPasswordToggle={true}
          required
        />

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full h5-title"
          isLoading={isLoading}
        >
          Créer mon compte
        </Button>

        <p className="small-text text-center text-gray-500 mt-4">
          Vous avez déjà un compte ?{" "}
          <a
            href={ROUTES.LOGIN}
            className="text-teal-600 hover:text-teal-700 underline"
          >
            Se connecter
          </a>
        </p>
      </form>
    </div>
  );
}
