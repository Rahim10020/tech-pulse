/** @description Page d'affichage d'un article spécifique */
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import ArticleDetail from "@/components/articles/ArticleDetail";
import { getArticleBySlug } from "@/lib/articles";
import { verifyToken } from "@/lib/auth";

// Partagé entre les métadonnées et la page : une visite compte une seule vue
const loadArticle = cache(async (slug) => {
  const token = (await cookies()).get("token")?.value;
  const session = token ? await verifyToken(token) : null;
  return getArticleBySlug(slug, session?.userId);
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await loadArticle(slug);

  if (!article) {
    return {
      title: "Article non trouvé - pixelpulse",
    };
  }

  return {
    title: `${article.title} - pixelpulse`,
    description: article.description,
    openGraph: {
      title: article.title,
      description: article.description,
      type: "article",
      publishedTime: article.publishedAt,
      authors: [article.author.username],
      ...(article.imageUrl && { images: [article.imageUrl] }),
    },
  };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const article = await loadArticle(slug);

  if (!article) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ArticleDetail article={article} />
    </div>
  );
}
