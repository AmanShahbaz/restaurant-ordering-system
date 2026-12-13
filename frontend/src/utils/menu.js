// Pure menu helpers (no React).

// Dishes in the chosen category ('all' = every category) whose name or
// description contains the search text (ignoring case)
export function filterDishes(items, categoryId, search) {
  const term = String(search || '').trim().toLowerCase();
  return items.filter(
    (i) =>
      (categoryId === 'all' || i.categoryId === categoryId) &&
      (!term || i.name.toLowerCase().includes(term) || (i.description || '').toLowerCase().includes(term))
  );
}

// Address of the menu page showing one category
export const categoryPath = (id) => (id === 'all' ? '/menu' : `/menu?category=${id}`);
