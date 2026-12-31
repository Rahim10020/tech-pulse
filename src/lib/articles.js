import { prisma } from "@/lib/prisma";
import { safeImageUrl, sanitizeArticleHtml } from "@/lib/sanitize";

// lib/articles.js

// Configuration pour les relations communes
const includeRelations = {
  author: {
    select: {
      id: true,
      username: true,
      avatar: true,
      bio: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      color: true,
      textColor: true,
    },
  },
  tags: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  _count: {
    select: {
      likes: true,
      comments: true,
    },
  },
};

// Fonction utilitaire pour générer un slug unique
async function generateUniqueSlug(title) {
  const baseSlug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  let slug = baseSlug;
  let counter = 1;

  // Vérifier l'unicité du slug
  while (await prisma.article.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

// Fonction utilitaire pour obtenir ou créer la catégorie par défaut
async function getDefaultCategory() {
  // Chercher une catégorie par défaut existante
  let defaultCategory = await prisma.category.findFirst({
    where: {
      slug: "non-classe",
    },
  });

  // Si elle n'existe pas, la créer
  if (!defaultCategory) {
    defaultCategory = await prisma.category.create({
      data: {
        name: "Non classé",
        slug: "non-classe",
        description: "Articles sans catégorie spécifique",
        color: "bg-gray-100",
        textColor: "text-gray-800",
      },
    });
  }

  return defaultCategory;
}

// Récupérer un article par son slug avec les likes
/**
 * Retrieves an article by its slug with full details including likes and comments
 * @param {string} slug - The article slug
 * @param {number|null} userId - The user ID to check if they liked the article
 * @returns {Object|null} The article object with additional metadata or null if not found
 */
export async function getArticleBySlug(slug, userId = null) {
  try {
    const article = await prisma.article.findUnique({
      where: {
        slug: slug,
        published: true,
      },
      include: {
        ...includeRelations,
        likes: true,
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
        comments: {
          where: { parentId: null }, // Les réponses sont dans "replies"
          include: {
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
            replies: {
              include: {
                author: {
                  select: {
                    id: true,
                    username: true,
                    avatar: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!article) {
      return null;
    }

    // Incrémenter les vues
    await incrementArticleViews(article.id);

    // Calculer si l'utilisateur a liké l'article
    const isLikedByUser = userId
      ? article.likes.some((like) => like.userId === userId)
      : false;

    // Formatter la réponse avec les nouvelles données
    return {
      ...article,
      content: sanitizeArticleHtml(article.content),
      likesCount: article._count.likes, // Ajout explicite
      isLikedByUser, // État du like pour l'utilisateur
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
      likes: undefined,
    };
  } catch (error) {
    console.error("Error fetching article by slug:", error);
    return null;
  }
}

// Récupérer un article par son ID
export async function getArticleById(id) {
  try {
    const article = await prisma.article.findUnique({
      where: {
        id: parseInt(id),
        published: true,
      },
      include: {
        ...includeRelations,
        comments: {
          include: {
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!article) {
      return null;
    }

    return {
      ...article,
      content: sanitizeArticleHtml(article.content),
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    };
  } catch (error) {
    console.error("Error fetching article by ID:", error);
    return null;
  }
}

// Récupérer tous les articles avec pagination
/**
 * Retrieves articles with pagination and optional category filtering
 * @param {number} page - The page number (default: 1)
 * @param {number} limit - Number of articles per page (default: 10)
 * @param {string|null} categorySlug - Category slug to filter by (default: null)
 * @returns {Object} Object containing articles array and pagination metadata
 */
export async function getArticles(page = 1, limit = 10, categorySlug = null) {
  try {
    const skip = (page - 1) * limit;

    // Construire les conditions de filtrage
    const whereConditions = {
      published: true,
    };

    // Filtrer par catégorie si spécifiée
    if (categorySlug && categorySlug !== "all") {
      whereConditions.category = {
        slug: categorySlug,
      };
    }

    // Récupérer les articles avec pagination
    const [articles, totalArticles] = await Promise.all([
      prisma.article.findMany({
        where: whereConditions,
        include: includeRelations,
        orderBy: {
          publishedAt: "desc",
        },
        skip: skip,
        take: limit,
      }),
      prisma.article.count({
        where: whereConditions,
      }),
    ]);

    // Formatter les articles
    const formattedArticles = articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));

    return {
      articles: formattedArticles,
      totalArticles,
      totalPages: Math.ceil(totalArticles / limit),
      currentPage: page,
      hasNextPage: skip + limit < totalArticles,
      hasPreviousPage: page > 1,
    };
  } catch (error) {
    console.error("Error fetching articles:", error);
    return {
      articles: [],
      totalArticles: 0,
      totalPages: 0,
      currentPage: page,
      hasNextPage: false,
      hasPreviousPage: false,
    };
  }
}

// Récupérer les articles en vedette
export async function getFeaturedArticles(limit = 3) {
  try {
    const articles = await prisma.article.findMany({
      where: {
        featured: true,
        published: true,
      },
      include: includeRelations,
      orderBy: {
        publishedAt: "desc",
      },
      take: limit,
    });

    return articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));
  } catch (error) {
    console.error("Error fetching featured articles:", error);
    return [];
  }
}

// Récupérer les articles par auteur
export async function getArticlesByAuthor(authorId, limit = 10) {
  try {
    const articles = await prisma.article.findMany({
      where: {
        authorId: parseInt(authorId),
        published: true,
      },
      include: includeRelations,
      orderBy: {
        publishedAt: "desc",
      },
      take: limit,
    });

    return articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));
  } catch (error) {
    console.error("Error fetching articles by author:", error);
    return [];
  }
}

// Rechercher des articles
export async function searchArticles(query, limit = 10) {
  try {
    const searchTerm = query.toLowerCase();

    const articles = await prisma.article.findMany({
      where: {
        published: true,
        OR: [
          {
            title: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
          {
            content: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
          {
            tags: {
              some: {
                name: {
                  contains: searchTerm,
                  mode: "insensitive",
                },
              },
            },
          },
          {
            category: {
              name: {
                contains: searchTerm,
                mode: "insensitive",
              },
            },
          },
          {
            author: {
              username: {
                contains: searchTerm,
                mode: "insensitive",
              },
            },
          },
        ],
      },
      include: includeRelations,
      orderBy: {
        publishedAt: "desc",
      },
      take: limit,
    });

    return articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));
  } catch (error) {
    console.error("Error searching articles:", error);
    return [];
  }
}

// Récupérer les articles populaires (basé sur les likes)
export async function getPopularArticles(limit = 5) {
  try {
    const articles = await prisma.article.findMany({
      where: {
        published: true,
      },
      include: includeRelations,
      orderBy: {
        likes: {
          _count: "desc",
        },
      },
      take: limit,
    });

    return articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));
  } catch (error) {
    console.error("Error fetching popular articles:", error);
    return [];
  }
}

// Récupérer les articles récents
export async function getRecentArticles(limit = 5) {
  try {
    const articles = await prisma.article.findMany({
      where: {
        published: true,
      },
      include: includeRelations,
      orderBy: {
        publishedAt: "desc",
      },
      take: limit,
    });

    return articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));
  } catch (error) {
    console.error("Error fetching recent articles:", error);
    return [];
  }
}

// Récupérer les articles liés (même catégorie, excluant l'article actuel)
export async function getRelatedArticles(articleId, limit = 3) {
  try {
    // D'abord récupérer l'article actuel pour connaître sa catégorie
    const currentArticle = await prisma.article.findUnique({
      where: { id: parseInt(articleId) },
      select: { categoryId: true },
    });

    if (!currentArticle) {
      return [];
    }

    const articles = await prisma.article.findMany({
      where: {
        id: {
          not: parseInt(articleId),
        },
        categoryId: currentArticle.categoryId,
        published: true,
      },
      include: includeRelations,
      orderBy: {
        publishedAt: "desc",
      },
      take: limit,
    });

    return articles.map((article) => ({
      ...article,
      likes: article._count.likes,
      commentsCount: article._count.comments,
      publishedAt: article.publishedAt.toISOString().split("T")[0],
      imageUrl: article.imageUrl,
    }));
  } catch (error) {
    console.error("Error fetching related articles:", error);
    return [];
  }
}

// Générer les slugs pour le sitemap ou la génération statique
export async function getAllArticleSlugs() {
  try {
    const articles = await prisma.article.findMany({
      where: {
        published: true,
      },
      select: {
        slug: true,
        updatedAt: true,
      },
    });

    return articles.map((article) => ({
      slug: article.slug,
      lastModified: article.updatedAt.toISOString().split("T")[0],
    }));
  } catch (error) {
    console.error("Error fetching article slugs:", error);
    return [];
  }
}

// Incrémenter les vues d'un article
export async function incrementArticleViews(articleId) {
  try {
    await prisma.article.update({
      where: { id: parseInt(articleId) },
      data: {
        views: {
          increment: 1,
        },
      },
    });
    return true;
  } catch (error) {
    console.error("Error incrementing article views:", error);
    return false;
  }
}

// Ajouter un like à un article
export async function likeArticle(articleId, userId) {
  try {
    // Vérifier si l'utilisateur a déjà liké cet article
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_articleId: {
          userId: parseInt(userId),
          articleId: parseInt(articleId),
        },
      },
    });

    if (existingLike) {
      return { success: false, message: "Article déjà liké" };
    }

    await prisma.like.create({
      data: {
        userId: parseInt(userId),
        articleId: parseInt(articleId),
      },
    });

    return { success: true, message: "Article liké avec succès" };
  } catch (error) {
    console.error("Error liking article:", error);
    return { success: false, message: "Erreur lors du like" };
  }
}

// Retirer un like d'un article
export async function unlikeArticle(articleId, userId) {
  try {
    await prisma.like.delete({
      where: {
        userId_articleId: {
          userId: parseInt(userId),
          articleId: parseInt(articleId),
        },
      },
    });

    return { success: true, message: "Like retiré avec succès" };
  } catch (error) {
    console.error("Error unliking article:", error);
    return { success: false, message: "Erreur lors du retrait du like" };
  }
}

// Vérifier si un utilisateur a liké un article
export async function hasUserLikedArticle(articleId, userId) {
  try {
    const like = await prisma.like.findUnique({
      where: {
        userId_articleId: {
          userId: parseInt(userId),
          articleId: parseInt(articleId),
        },
      },
    });

    return !!like;
  } catch (error) {
    console.error("Error checking user like:", error);
    return false;
  }
}

// Ajouter un commentaire à un article
export async function addComment(articleId, userId, content, parentId = null) {
  try {
    const comment = await prisma.comment.create({
      data: {
        content,
        authorId: parseInt(userId),
        articleId: parseInt(articleId),
        parentId: parentId ? parseInt(parentId) : null,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });

    return { success: true, comment };
  } catch (error) {
    console.error("Error adding comment:", error);
    return { success: false, message: "Erreur lors de l'ajout du commentaire" };
  }
}

// **FONCTION PRINCIPALE - Créer un brouillon (toujours)**
export async function createDraft(draftData) {
  try {
    const {
      title = "Brouillon sans titre",
      description = "",
      category,
      readTime,
      imageUrl,
      authorId,
    } = draftData;

    const content = sanitizeArticleHtml(draftData.content);

    // Validation minimale pour les brouillons
    if (!title.trim() && !content.trim()) {
      return {
        success: false,
        error: "Au moins un titre ou du contenu est requis",
      };
    }

    // Déterminer la catégorie
    let categoryData;
    if (category && category !== "non-classe") {
      // Catégorie spécifiée par l'utilisateur
      categoryData = await prisma.category.findUnique({
        where: { slug: category },
      });

      if (!categoryData) {
        return {
          success: false,
          error: "Catégorie non trouvée",
        };
      }
    } else {
      // Utiliser la catégorie par défaut
      categoryData = await getDefaultCategory();
    }

    // Générer un slug temporaire pour le brouillon
    const tempSlug = `draft-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Créer le brouillon avec les contraintes du schéma
    const draft = await prisma.article.create({
      data: {
        title: title.trim(),
        slug: tempSlug, // Slug temporaire pour respecter la contrainte unique
        content: content.trim(),
        description: description.trim() || null,
        readTime: readTime || null,
        imageUrl: safeImageUrl(imageUrl),
        featured: false,
        published: false, // Brouillon = non publié
        // publishedAt prendra la valeur par défaut (now()) mais sera ignorée car published=false
        author: {
          connect: { id: parseInt(authorId) },
        },
        category: {
          connect: { id: categoryData.id },
        },
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        category: true,
        tags: true,
      },
    });

    return {
      success: true,
      article: draft,
    };
  } catch (error) {
    console.error("Error creating draft:", error);
    return {
      success: false,
      error: "Erreur lors de la création du brouillon",
    };
  }
}

// **FONCTION PRINCIPALE - Créer un article publié**
/**
 * Creates a new published article
 * @param {Object} articleData - The article data
 * @param {string} articleData.title - Article title
 * @param {string} articleData.content - Article content
 * @param {string} articleData.description - Article description
 * @param {string} articleData.category - Category slug
 * @param {Array} articleData.tags - Array of tag names
 * @param {number} articleData.readTime - Estimated reading time
 * @param {boolean} articleData.featured - Whether article is featured
 * @param {string} articleData.imageUrl - Article image URL
 * @param {number} articleData.authorId - Author user ID
 * @returns {Object} Result object with success status and article data or error
 */
export async function createArticle(articleData) {
  try {
    const {
      title,
      description,
      category,
      readTime,
      featured = false,
      imageUrl,
      authorId,
    } = articleData;

    const content = sanitizeArticleHtml(articleData.content);

    // Validation stricte pour les articles publiés
    if (!title?.trim()) {
      return {
        success: false,
        error: "Le titre est requis",
      };
    }

    if (!content.trim()) {
      return {
        success: false,
        error: "Le contenu est requis",
      };
    }

    if (!category || category === "non-classe") {
      return {
        success: false,
        error: "Une catégorie valide est requise pour publier un article",
      };
    }

    // Vérifier que la catégorie existe
    const categoryData = await prisma.category.findUnique({
      where: { slug: category },
    });

    if (!categoryData) {
      return {
        success: false,
        error: "Catégorie non trouvée",
      };
    }

    // Générer un slug unique
    const slug = await generateUniqueSlug(title);

    // Créer l'article publié
    const article = await prisma.article.create({
      data: {
        title: title.trim(),
        slug,
        content: content.trim(),
        description: description?.trim() || null,
        readTime: readTime || null,
        imageUrl: safeImageUrl(imageUrl),
        featured,
        published: true,
        publishedAt: new Date(),
        author: {
          connect: { id: parseInt(authorId) },
        },
        category: {
          connect: { id: categoryData.id },
        },
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        category: true,
        tags: true,
      },
    });

    return {
      success: true,
      article,
    };
  } catch (error) {
    console.error("Error creating article:", error);
    return {
      success: false,
      error: "Erreur lors de la création de l'article",
    };
  }
}

// **FONCTION AMÉLIORE - Récupérer les brouillons d'un auteur**
export async function getDraftsByAuthor(authorId, limit = 10) {
  try {
    const drafts = await prisma.article.findMany({
      where: {
        authorId: parseInt(authorId),
        published: false,
      },
      include: includeRelations,
      orderBy: {
        updatedAt: "desc",
      },
      take: limit,
    });

    return drafts.map((draft) => ({
      ...draft,
      likes: draft._count.likes,
      commentsCount: draft._count.comments,
      createdAt: draft.createdAt.toISOString().split("T")[0],
      updatedAt: draft.updatedAt.toISOString().split("T")[0],
      imageUrl: draft.imageUrl,
    }));
  } catch (error) {
    console.error("Error fetching drafts by author:", error);
    return [];
  }
}

// Récupérer un brouillon pour le modifier (réservé à son auteur)
export async function getDraftById(draftId, authorId) {
  if (!Number.isInteger(draftId)) return null;

  const draft = await prisma.article.findFirst({
    where: { id: draftId, authorId, published: false },
    include: { category: { select: { name: true, slug: true } } },
  });

  return draft && { ...draft, content: sanitizeArticleHtml(draft.content) };
}

// **FONCTION CORRIGÉE - Publier un brouillon**
export async function publishDraft(articleId, authorId) {
  try {
    // Récupérer le brouillon
    const draft = await prisma.article.findUnique({
      where: {
        id: parseInt(articleId),
        authorId: parseInt(authorId),
        published: false,
      },
      include: {
        category: true,
      },
    });

    if (!draft) {
      return { success: false, error: "Brouillon non trouvé ou déjà publié" };
    }

    // Validation avant publication
    if (!draft.title?.trim()) {
      return { success: false, error: "Le titre est requis pour publier" };
    }

    if (!draft.content?.trim()) {
      return { success: false, error: "Le contenu est requis pour publier" };
    }

    if (!draft.category || draft.category.slug === "non-classe") {
      return {
        success: false,
        error:
          "Une catégorie valide est requise pour publier. Veuillez modifier le brouillon et choisir une catégorie.",
      };
    }

    // Générer un slug unique pour la publication
    const slug = await generateUniqueSlug(draft.title);

    // Publier l'article avec la vraie date de publication
    const publishedArticle = await prisma.article.update({
      where: { id: parseInt(articleId) },
      data: {
        slug, // Remplacer le slug temporaire par le vrai slug
        published: true,
        publishedAt: new Date(), // Vraie date de publication
      },
      include: {
        author: {
          select: {
            username: true,
          },
        },
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    });

    return { success: true, article: publishedArticle };
  } catch (error) {
    console.error("Error publishing draft:", error);
    return {
      success: false,
      error: "Erreur lors de la publication du brouillon",
    };
  }
}

// **FONCTION AMÉLIORÉE - Mettre à jour un brouillon**
export async function updateDraft(articleId, authorId, updateData) {
  try {
    // Vérifier que l'article appartient à l'auteur et qu'il s'agit d'un brouillon
    const existingDraft = await prisma.article.findUnique({
      where: {
        id: parseInt(articleId),
        authorId: parseInt(authorId),
        published: false, // S'assurer que c'est un brouillon
      },
    });

    if (!existingDraft) {
      return { success: false, error: "Brouillon non trouvé" };
    }

    const {
      title,
      content,
      description,
      category,
      readTime,
      featured,
      imageUrl,
    } = updateData;

    // Déterminer la catégorie
    let categoryId = existingDraft.categoryId;
    if (category) {
      if (category === "non-classe") {
        const defaultCategory = await getDefaultCategory();
        categoryId = defaultCategory.id;
      } else {
        const categoryRecord = await prisma.category.findUnique({
          where: { slug: category },
        });
        if (categoryRecord) {
          categoryId = categoryRecord.id;
        }
      }
    }

    // Mettre à jour le brouillon
    const updatedDraft = await prisma.article.update({
      where: { id: parseInt(articleId) },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(content !== undefined && {
          content: sanitizeArticleHtml(content).trim(),
        }),
        ...(description !== undefined && {
          description: description?.trim() || null,
        }),
        ...(readTime && { readTime }),
        ...(featured !== undefined && { featured }),
        ...(imageUrl !== undefined && { imageUrl: safeImageUrl(imageUrl) }),
        ...(categoryId && { categoryId }),
        updatedAt: new Date(),
      },
      include: {
        author: {
          select: {
            username: true,
          },
        },
        category: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    });

    return { success: true, article: updatedDraft };
  } catch (error) {
    console.error("Error updating draft:", error);
    return {
      success: false,
      error: "Erreur lors de la mise à jour du brouillon",
    };
  }
}

// **FONCTION CORRIGÉE - Mettre à jour ou créer un brouillon (pour auto-save)**
export async function updateOrCreateDraft(draftData, existingDraftId = null) {
  try {
    const {
      title,
      content,
      description,
      category,
      readTime,
      imageUrl,
      authorId,
    } = draftData;

    // Si on a un brouillon existant, le mettre à jour
    if (existingDraftId) {
      return await updateDraft(existingDraftId, authorId, {
        title,
        content,
        description,
        category,
        readTime,
        imageUrl,
      });
    } else {
      // Créer un nouveau brouillon
      const result = await createDraft({
        title: title || "Brouillon sans titre",
        content: content || "",
        description,
        category,
        readTime,
        imageUrl,
        authorId,
      });

      return {
        ...result,
        isNew: true,
      };
    }
  } catch (error) {
    console.error("Error updating or creating draft:", error);
    return {
      success: false,
      error: "Erreur lors de la sauvegarde du brouillon",
    };
  }
}

// **FONCTION CORRIGÉE - Supprimer un brouillon**
export async function deleteDraft(draftId, userId) {
  try {
    // Vérifier que le brouillon appartient à l'utilisateur
    const draft = await prisma.article.findFirst({
      where: {
        id: draftId,
        authorId: userId,
        published: false, // S'assurer que c'est un brouillon
      },
    });

    if (!draft) {
      return {
        success: false,
        error:
          "Brouillon non trouvé ou vous n'êtes pas autorisé à le supprimer",
      };
    }

    // Supprimer le brouillon
    await prisma.article.delete({
      where: {
        id: draftId,
      },
    });

    return {
      success: true,
    };
  } catch (error) {
    console.error("Error deleting draft:", error);
    return {
      success: false,
      error: "Erreur lors de la suppression du brouillon",
    };
  }
}

// Fermer la connexion Prisma (pour les tests ou la fin d'application)
export async function disconnectPrisma() {
  await prisma.$disconnect();
}
