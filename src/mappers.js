function formatDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

export function mapCategory(row) {
  return {
    id: row.id,
    name: row.name,
    english: row.english,
    slug: row.slug,
    description: row.description,
    sortOrder: row.sort_order,
  };
}

export function mapNews(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    content: row.content,
    author: row.author,
    authorImage: row.author_image || "",
    image: row.image,
    date: formatDate(row.published_at),
    category: row.category_name,
    categorySlug: row.category_slug,
    categoryEnglish: row.category_english,
  };
}
