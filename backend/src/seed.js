// Demo accounts and menu, added only when the database has no users yet.
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Category } from './models/Category.js';
import { MenuItem } from './models/MenuItem.js';

const USERS = [
  { name: 'Ayesha Admin', email: 'admin@demo.com', password: 'admin123', role: 'admin' },
  { name: 'Kamran Kitchen', email: 'kitchen@demo.com', password: 'kitchen123', role: 'staff' },
  { name: 'Sara Customer', email: 'customer@demo.com', password: 'customer123', role: 'customer' },
];

// Free photos from Unsplash, stored in frontend/public/images/dishes
const PHOTOS = {
  'Chicken Samosa (3 pcs)': 'chicken-samosa',
  'Dahi Bhalla': 'dahi-bhalla',
  'Chicken Karahi (Half)': 'chicken-karahi',
  'Beef Biryani': 'beef-biryani',
  'Daal Makhani': 'daal-makhani',
  'Garlic Naan': 'garlic-naan',
  'Gulab Jamun (2 pcs)': 'gulab-jamun',
  Kheer: 'kheer',
  'Mint Margarita': 'mint-margarita',
  'Doodh Patti Chai': 'doodh-patti-chai',
  'Zinger Burger': 'zinger-burger',
  'Smash Beef Burger': 'smash-burger',
  'Chicken Tikka Pizza (Medium)': 'chicken-tikka-pizza',
  'Margherita Pizza (Medium)': 'margherita-pizza',
  'Club Sandwich': 'club-sandwich',
  'Grilled Chicken Sandwich': 'grilled-chicken-sandwich',
};
const photoFor = (name) => (PHOTOS[name] ? `/images/dishes/${PHOTOS[name]}.jpg` : '');

const MENU = {
  Starters: [
    { name: 'Chicken Samosa (3 pcs)', description: 'Crispy pastry with spiced chicken filling.', price: 350, emoji: '🥟' },
    { name: 'Dahi Bhalla', description: 'Lentil dumplings in yoghurt with tamarind chutney.', price: 420, emoji: '🥣' },
  ],
  Burgers: [
    { name: 'Zinger Burger', description: 'Crispy fried chicken fillet with lettuce and spicy mayo in a toasted bun.', price: 650, emoji: '🍔' },
    { name: 'Smash Beef Burger', description: 'Two smashed beef patties with cheese, pickles and house sauce.', price: 850, emoji: '🍔' },
  ],
  Pizza: [
    { name: 'Chicken Tikka Pizza (Medium)', description: 'Tikka chicken, onions, peppers and mozzarella on a hand-stretched base.', price: 1400, emoji: '🍕' },
    { name: 'Margherita Pizza (Medium)', description: 'Tomato sauce, mozzarella and fresh basil.', price: 1100, emoji: '🍕' },
  ],
  Sandwiches: [
    { name: 'Club Sandwich', description: 'Triple-decker with chicken, egg, cheese and salad, served with fries.', price: 750, emoji: '🥪' },
    { name: 'Grilled Chicken Sandwich', description: 'Toasted sandwich with spiced chicken and melted cheese.', price: 600, emoji: '🥪' },
  ],
  Mains: [
    { name: 'Chicken Karahi (Half)', description: 'Wok-cooked chicken with tomatoes, ginger and green chillies.', price: 1450, emoji: '🍛' },
    { name: 'Beef Biryani', description: 'Fragrant basmati rice layered with slow-cooked beef.', price: 950, emoji: '🍚' },
    { name: 'Daal Makhani', description: 'Black lentils simmered overnight with butter and cream.', price: 750, emoji: '🫘' },
    { name: 'Garlic Naan', description: 'Tandoor-baked bread brushed with garlic butter.', price: 120, emoji: '🫓' },
  ],
  Desserts: [
    { name: 'Gulab Jamun (2 pcs)', description: 'Warm milk dumplings in rose syrup.', price: 300, emoji: '🍮' },
    { name: 'Kheer', description: 'Slow-cooked rice pudding with cardamom and pistachio.', price: 350, emoji: '🍨', available: false },
  ],
  Drinks: [
    { name: 'Mint Margarita', description: 'Fresh mint, lemon and soda.', price: 380, emoji: '🍹' },
    { name: 'Doodh Patti Chai', description: 'Strong tea brewed in milk.', price: 150, emoji: '☕' },
  ],
};

export async function seedIfEmpty() {
  if (await User.exists({})) return false;

  for (const { password, ...user } of USERS) {
    await User.create({ ...user, passwordHash: await bcrypt.hash(password, 10) });
  }
  for (const [name, dishes] of Object.entries(MENU)) {
    const category = await Category.create({ name });
    await MenuItem.create(dishes.map((dish) => ({ ...dish, imageUrl: photoFor(dish.name), categoryId: category.id })), { ordered: true });
  }
  return true;
}

// Databases created before dishes had photos: give the demo dishes theirs,
// without touching dishes that already have a photo.
export async function addMissingDemoPhotos() {
  let added = 0;
  for (const name of Object.keys(PHOTOS)) {
    const result = await MenuItem.updateMany(
      { name, $or: [{ imageUrl: { $exists: false } }, { imageUrl: '' }] },
      { imageUrl: photoFor(name) }
    );
    added += result.modifiedCount;
  }
  return added;
}

// Adds demo categories and dishes that are missing from an older database
// (for example Burgers, Pizza and Sandwiches), without changing or deleting
// anything that is already there. Run with: npm run db:add-demo-menu
export async function addMissingDemoMenu() {
  const added = { categories: 0, dishes: 0 };
  for (const [name, dishes] of Object.entries(MENU)) {
    let category = await Category.findOne({ name }).collation({ locale: 'en', strength: 2 });
    if (!category) {
      category = await Category.create({ name });
      added.categories++;
    }
    for (const dish of dishes) {
      if (await MenuItem.exists({ name: dish.name })) continue;
      await MenuItem.create({ ...dish, imageUrl: photoFor(dish.name), categoryId: category.id });
      added.dishes++;
    }
  }
  return added;
}
