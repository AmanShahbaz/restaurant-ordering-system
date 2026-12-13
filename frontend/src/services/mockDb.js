// A tiny in-browser "database" used only in mock mode.
// It stands in for MongoDB when the frontend runs without the backend.
// NOTE: passwords are stored in plain text here because this is fake data
// in the browser. The real backend hashes them with bcrypt.
const DB_KEY = 'spice-route-mock-db-v3';

const seed = () => ({
  users: [
    { id: 'u1', name: 'Ayesha Admin', email: 'admin@demo.com', password: 'admin123', role: 'admin' },
    { id: 'u2', name: 'Kamran Kitchen', email: 'kitchen@demo.com', password: 'kitchen123', role: 'staff' },
    { id: 'u3', name: 'Sara Customer', email: 'customer@demo.com', password: 'customer123', role: 'customer' },
  ],
  categories: [
    { id: 'c1', name: 'Starters' },
    { id: 'c2', name: 'Mains' },
    { id: 'c3', name: 'Desserts' },
    { id: 'c4', name: 'Drinks' },
    { id: 'c5', name: 'Burgers' },
    { id: 'c6', name: 'Pizza' },
    { id: 'c7', name: 'Sandwiches' },
  ],
  menuItems: [
    { id: 'm1', imageUrl: '/images/dishes/chicken-samosa.jpg', name: 'Chicken Samosa (3 pcs)', description: 'Crispy pastry with spiced chicken filling.', price: 350, categoryId: 'c1', emoji: '🥟', available: true },
    { id: 'm2', imageUrl: '/images/dishes/dahi-bhalla.jpg', name: 'Dahi Bhalla', description: 'Lentil dumplings in yoghurt with tamarind chutney.', price: 420, categoryId: 'c1', emoji: '🥣', available: true },
    { id: 'm3', imageUrl: '/images/dishes/chicken-karahi.jpg', name: 'Chicken Karahi (Half)', description: 'Wok-cooked chicken with tomatoes, ginger and green chillies.', price: 1450, categoryId: 'c2', emoji: '🍛', available: true },
    { id: 'm4', imageUrl: '/images/dishes/beef-biryani.jpg', name: 'Beef Biryani', description: 'Fragrant basmati rice layered with slow-cooked beef.', price: 950, categoryId: 'c2', emoji: '🍚', available: true },
    { id: 'm5', imageUrl: '/images/dishes/daal-makhani.jpg', name: 'Daal Makhani', description: 'Black lentils simmered overnight with butter and cream.', price: 750, categoryId: 'c2', emoji: '🫘', available: true },
    { id: 'm6', imageUrl: '/images/dishes/garlic-naan.jpg', name: 'Garlic Naan', description: 'Tandoor-baked bread brushed with garlic butter.', price: 120, categoryId: 'c2', emoji: '🫓', available: true },
    { id: 'm7', imageUrl: '/images/dishes/gulab-jamun.jpg', name: 'Gulab Jamun (2 pcs)', description: 'Warm milk dumplings in rose syrup.', price: 300, categoryId: 'c3', emoji: '🍮', available: true },
    { id: 'm8', imageUrl: '/images/dishes/kheer.jpg', name: 'Kheer', description: 'Slow-cooked rice pudding with cardamom and pistachio.', price: 350, categoryId: 'c3', emoji: '🍨', available: false },
    { id: 'm9', imageUrl: '/images/dishes/mint-margarita.jpg', name: 'Mint Margarita', description: 'Fresh mint, lemon and soda.', price: 380, categoryId: 'c4', emoji: '🍹', available: true },
    { id: 'm10', imageUrl: '/images/dishes/doodh-patti-chai.jpg', name: 'Doodh Patti Chai', description: 'Strong tea brewed in milk.', price: 150, categoryId: 'c4', emoji: '☕', available: true },
    { id: 'm11', imageUrl: '/images/dishes/zinger-burger.jpg', name: 'Zinger Burger', description: 'Crispy fried chicken fillet with lettuce and spicy mayo in a toasted bun.', price: 650, categoryId: 'c5', emoji: '🍔', available: true },
    { id: 'm12', imageUrl: '/images/dishes/smash-burger.jpg', name: 'Smash Beef Burger', description: 'Two smashed beef patties with cheese, pickles and house sauce.', price: 850, categoryId: 'c5', emoji: '🍔', available: true },
    { id: 'm13', imageUrl: '/images/dishes/chicken-tikka-pizza.jpg', name: 'Chicken Tikka Pizza (Medium)', description: 'Tikka chicken, onions, peppers and mozzarella on a hand-stretched base.', price: 1400, categoryId: 'c6', emoji: '🍕', available: true },
    { id: 'm14', imageUrl: '/images/dishes/margherita-pizza.jpg', name: 'Margherita Pizza (Medium)', description: 'Tomato sauce, mozzarella and fresh basil.', price: 1100, categoryId: 'c6', emoji: '🍕', available: true },
    { id: 'm15', imageUrl: '/images/dishes/club-sandwich.jpg', name: 'Club Sandwich', description: 'Triple-decker with chicken, egg, cheese and salad, served with fries.', price: 750, categoryId: 'c7', emoji: '🥪', available: true },
    { id: 'm16', imageUrl: '/images/dishes/grilled-chicken-sandwich.jpg', name: 'Grilled Chicken Sandwich', description: 'Toasted sandwich with spiced chicken and melted cheese.', price: 600, categoryId: 'c7', emoji: '🥪', available: true },
  ],
  orders: [],
  feedback: [],
});

export function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fall through and reseed */
  }
  const db = seed();
  saveDb(db);
  return db;
}

export function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function resetDb() {
  const db = seed();
  saveDb(db);
  return db;
}

export function newId(prefix) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
