"use client";

import { useState } from "react";
import Link from "next/link";
import { ROUTES, getArticleRoute } from "@/lib/routes";
import ArticleActions from "./ArticleActions";
import InteractiveComments from "../comments/InteractiveComments";
import NotFound from "../../app/not-found";

/**
 * ArticleDetail component displays a full article with content, actions, and comments section.
 */
export default function ArticleDetail({ article }) {
  // Calculer le nombre total initial (commentaires + réponses)
  const calculateInitialCount = () => {
    if (!Array.isArray(article.comments)) return 0;
    return article.comments.reduce(
      (total, comment) =>
        total + 1 + (comment.replies ? comment.replies.length : 0),
      0,
    );
  };

  const [commentsCount, setCommentsCount] = useState(calculateInitialCount());

  if (!article) {
    return NotFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="text-sm font-sans text-gray-500 mb-6">
          <Link href={ROUTES.HOME} className="hover:text-gray-700">
            Accueil
          </Link>
          <span className="text-gray-300">/</span>
          <Link href={ROUTES.ARTICLES} className="hover:text-gray-700">
            Articles
          </Link>
        </nav>

        {/* Article Header */}
        <header className="mb-8">
          <h1 className="h1-title text-gray-900 mb-4 leading-tight">
            {article.title}
          </h1>

          {/* Author & Meta */}
          <div className="flex items-center text-sm font-sans text-gray-600 mb-6">
            <span>Publié par </span>
            <Link
              href={`/author/${article.author.username}`}
              className="mx-1 text-gray-900 hover:text-teal-600 transition-colors font-medium"
            >
              {article.author.username}
            </Link>
            <span className="mx-2">•</span>
            <span>
              {new Date(article.publishedAt).toLocaleDateString("fr-FR")}
            </span>
            <span className="mx-2">•</span>
            <span>{article.readTime || "1 min"} de lecture</span>
          </div>
        </header>

        {/* Article Content */}
        <div className="bg-transparent mb-8">
          {article.description && (
            <p className="text-gray-700 leading-relaxed mb-6 font-sans">
              {article.description}
            </p>
          )}

          {/* Contenu de l'article, nettoyé côté serveur (lib/sanitize.js) */}
          <div
            className="article-content"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />
        </div>

        {/* Actions & Comments */}
        <div className="bg-transparent p-6">
          {/* Actions */}
          <ArticleActions article={article} commentsCount={commentsCount} />

          {/* Comments Section */}
          <div id="comments-section">
            <InteractiveComments
              articleSlug={article.slug}
              initialComments={article.comments || []}
              onCommentsCountChange={setCommentsCount}
              totalCount={commentsCount}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
