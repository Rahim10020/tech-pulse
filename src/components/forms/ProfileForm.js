"use client";

import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { validatePassword } from "@/lib/validations";

export default function ProfileForm({
  initialData,
  onSubmit,
  onPasswordChange,
  isLoading,
}) {
  const [formData, setFormData] = useState({
    bio: initialData?.bio || "",
    location: initialData?.location || "",
    website: initialData?.website || "",
    twitter: initialData?.twitter || "",
    linkedin: initialData?.linkedin || "",
    github: initialData?.github || "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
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

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({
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

    if (formData.website && !formData.website.startsWith("http")) {
      newErrors.website = "L'URL doit commencer par http:// ou https://";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePasswordForm = () => {
    const newErrors = {};

    if (!passwordData.currentPassword) {
      newErrors.currentPassword = "Le mot de passe actuel est requis";
    }

    if (!passwordData.newPassword) {
      newErrors.newPassword = "Le nouveau mot de passe est requis";
    } else {
      const { isValid, errors } = validatePassword(passwordData.newPassword);
      if (!isValid) newErrors.newPassword = errors[0];
    }

    if (!passwordData.confirmPassword) {
      newErrors.confirmPassword = "La confirmation du mot de passe est requise";
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = "Les mots de passe ne correspondent pas";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (validateForm()) {
      onSubmit(formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations de base */}
      <div className="bg-white border p-6">
        <h2 className="h3-title text-gray-900 mb-6">
          Informations personnelles
        </h2>

        <div className="grid gap-4">
          {/* Bio */}
          <div className="flex flex-col gap-2">
            <label htmlFor="bio" className="h5-title text-gray-700">
              Biographie
            </label>
            <textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={4}
              className="input-field text-sm"
              placeholder="Parlez-nous de vous..."
            />
          </div>

          {/* Localisation */}
          <div className="flex flex-col gap-2">
            <label htmlFor="location" className="h5-title text-gray-700">
              Localisation
            </label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="input-field text-sm"
              placeholder="Ville, Pays"
            />
          </div>
        </div>
      </div>

      {/* Liens et réseaux sociaux */}
      <div className="bg-white border p-6">
        <h2 className="h3-title text-gray-900 mb-4">
          Liens et réseaux sociaux
        </h2>

        <div className="grid gap-4">
          {/* Site web */}
          <div>
            <label htmlFor="website" className="h5-title text-gray-700 mb-1">
              Site web
            </label>
            <input
              type="url"
              id="website"
              name="website"
              value={formData.website}
              onChange={handleChange}
              className={`text-sm input-field ${errors.website ? "border-red-500" : ""}`}
              placeholder="https://votresite.com"
            />
            {errors.website && (
              <p className="small-text text-red-600 mt-1">{errors.website}</p>
            )}
          </div>

          {/* Twitter */}
          <div>
            <label htmlFor="twitter" className="h5-title text-gray-700 mb-1">
              Twitter
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 text-md text-gray-500 bg-gray-50 border-2 border-r-0 border-gray-300 rounded-l-md">
                @
              </span>
              <input
                type="text"
                id="twitter"
                name="twitter"
                value={formData.twitter}
                onChange={handleChange}
                className="text-sm flex-1 input-field rounded-l-none"
                placeholder="votre_pseudo"
              />
            </div>
          </div>

          {/* LinkedIn */}
          <div>
            <label htmlFor="linkedin" className="h5-title text-gray-700 mb-1">
              LinkedIn
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 text-md text-gray-500 bg-gray-50 border-2 border-r-0 border-gray-300 rounded-l-md">
                linkedin.com/in/
              </span>
              <input
                type="text"
                id="linkedin"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleChange}
                className="text-sm flex-1 input-field rounded-l-none"
                placeholder="votre-profil"
              />
            </div>
          </div>

          {/* GitHub */}
          <div>
            <label htmlFor="github" className="h5-title text-gray-700 mb-1">
              GitHub
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 text-md text-gray-500 bg-gray-50 border-2 border-r-0 border-gray-300 rounded-l-md">
                github.com/
              </span>
              <input
                type="text"
                id="github"
                name="github"
                value={formData.github}
                onChange={handleChange}
                className="text-sm flex-1 input-field rounded-l-none"
                placeholder="votre-username"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Changement de mot de passe */}
      <div className="bg-white border p-6">
        <h2 className="h3-title text-gray-900 mb-6">Changer le mot de passe</h2>

        <div className="grid gap-4">
          {/* Mot de passe actuel */}
          <Input
            label="Mot de passe actuel"
            type="password"
            name="currentPassword"
            value={passwordData.currentPassword}
            onChange={handlePasswordChange}
            error={errors.currentPassword}
            placeholder="Votre mot de passe actuel"
            showPasswordToggle={true}
            className="placeholder:text-sm"
          />

          {/* Nouveau mot de passe */}
          <Input
            label="Nouveau mot de passe"
            type="password"
            name="newPassword"
            value={passwordData.newPassword}
            onChange={handlePasswordChange}
            error={errors.newPassword}
            placeholder="Votre nouveau mot de passe"
            showPasswordToggle={true}
            className="placeholder:text-sm"
          />

          {/* Confirmation du mot de passe */}
          <Input
            label="Confirmer le nouveau mot de passe"
            type="password"
            name="confirmPassword"
            value={passwordData.confirmPassword}
            onChange={handlePasswordChange}
            error={errors.confirmPassword}
            placeholder="Confirmer votre nouveau mot de passe"
            showPasswordToggle={true}
            className="placeholder:text-sm"
          />
        </div>

        {/* Bouton de changement de mot de passe */}
        <div className="flex justify-end mt-6">
          <button
            type="button"
            onClick={async () => {
              if (!validatePasswordForm() || !onPasswordChange) return;
              const changed = await onPasswordChange(passwordData);
              if (changed) {
                setPasswordData({
                  currentPassword: "",
                  newPassword: "",
                  confirmPassword: "",
                });
              }
            }}
            disabled={isLoading}
            className="btn-primary"
          >
            {isLoading ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Changement...</span>
              </div>
            ) : (
              "Changer le mot de passe"
            )}
          </button>
        </div>
      </div>

      {/* Boutons d'action */}
      <div className="flex justify-end items-center gap-4 bg-white border p-6">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="btn-secondary"
          disabled={isLoading}
        >
          Annuler
        </button>

        <button type="submit" disabled={isLoading} className="btn-primary">
          {isLoading ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Mise à jour...</span>
            </div>
          ) : (
            "Sauvegarder"
          )}
        </button>
      </div>
    </form>
  );
}
