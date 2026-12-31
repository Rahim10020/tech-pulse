// lib/public-user.js - Champs d'un utilisateur visibles par tout le monde
// Ne jamais ajouter ici : password, email, googleId, provider

export const PUBLIC_USER_SELECT = {
  id: true,
  username: true,
  bio: true,
  avatar: true,
  joinedAt: true,
  createdAt: true,
  location: true,
  website: true,
  twitter: true,
  linkedin: true,
  github: true,
  role: true,
};
