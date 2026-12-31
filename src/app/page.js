/**
 * Home page component for Tech Pulse.
 * Displays featured articles, search functionality, and navigation.
 * Reads the recent articles on the server.
 */
import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import Footer from "@/components/layout/Footer";
import ArticleCard from "@/components/articles/ArticleCard";
import HeroSection from "@/components/home/HeroSection";
import { getRecentArticles } from "@/lib/articles";

// Les derniers articles sont lus à chaque visite
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const recentArticles = await getRecentArticles(3);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <HeroSection />

      <div className="container mx-auto max-w-5xl py-8">
        <h2 className="text-2xl font-poppins font-bold text-gray-900 mb-8">
          Articles récents
        </h2>

        {/* Articles en layout horizontal */}
        {recentArticles.map((article, index) => (
          <div
            key={article.id}
            className={
              index === 0
                ? "rounded-t-lg"
                : index === recentArticles.length - 1
                  ? "rounded-b-lg"
                  : "w-full"
            }
          >
            <ArticleCard
              title={article.title}
              content={article.content}
              readTime={article.readTime}
              imageColor={article.imageColor}
              imageUrl={article.imageUrl || null}
              href={`/articles/${article.slug}`}
              author={article.author}
              publishedAt={article.publishedAt}
              category={article.category}
              likes={article.likes || 0}
              commentsCount={article.commentsCount || 0}
              horizontal={true}
            />
          </div>
        ))}

        {/* Lien vers tous les articles */}
        <div className="text-center mt-8 mb-12">
          <Link
            href={ROUTES.ARTICLES}
            className="text-teal-600 hover:underline"
          >
            Voir tous les articles...
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
}
