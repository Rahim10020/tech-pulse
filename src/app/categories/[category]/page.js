/**
 * Category articles page component.
 * Displays all articles belonging to a specific category.
 * Supports dynamic category routing and article filtering.
 */
import { cache } from "react";
import { notFound } from "next/navigation";
import ArticleList from "@/components/articles/ArticleList";
import CategoryFilter from "@/components/articles/CategoryFilter";
import { getCategoryBySlug } from "@/lib/categories";

const loadCategory = cache(getCategoryBySlug);

export async function generateMetadata({ params }) {
  const { category: slug } = await params;
  const category = await loadCategory(slug);

  if (!category) {
    return { title: "Catégorie non trouvée - pixelpulse" };
  }

  return {
    title: `${category.name} - pixelpulse`,
    description:
      category.description || `Articles de la catégorie ${category.name}`,
  };
}

export default async function CategoryPage({ params }) {
  const { category: slug } = await params;
  const category = await loadCategory(slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container-sm py-6">
        <h1 className="h2-title text-gray-900 mb-6">
          Articles : {category.name}
        </h1>

        <CategoryFilter activeCategory={slug} />
        <ArticleList category={slug} />
      </div>
    </div>
  );
}
