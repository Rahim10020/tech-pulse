/**
 * Author profile page component.
 * Displays detailed information about a specific author including their articles and bio.
 * Supports both username and ID-based routing.
 */
import { cache } from "react";
import { notFound } from "next/navigation";
import AuthorProfile from "@/components/articles/AuthorProfile";
import { getAuthorById, getAuthorProfile } from "@/lib/authors";

// Essayer d'abord par nom d'utilisateur, puis par ID si c'est un nombre
const getAuthorData = cache(async (identifier) => {
  const username = decodeURIComponent(identifier);
  const author = await getAuthorProfile(username);
  if (author || !/^\d+$/.test(username)) return author;

  const authorById = await getAuthorById(username);
  return authorById ? getAuthorProfile(authorById.username) : null;
});

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const author = await getAuthorData(resolvedParams.id);

  if (!author) {
    return {
      title: "Auteur non trouvé - pixelpulse",
    };
  }

  return {
    title: `${author.username} - pixelpulse`,
    description: author.bio,
  };
}

export default async function AuthorPage({ params }) {
  const resolvedParams = await params;
  const author = await getAuthorData(resolvedParams.id);

  if (!author) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AuthorProfile author={author} />
    </div>
  );
}
