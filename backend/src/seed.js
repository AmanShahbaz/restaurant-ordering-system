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
};
const photoFor = (name) => (PHOTOS[name] ? `/images/dishes/${PHOTOS[name]}.jpg` : '');

const MENU = {
  Starters: [
    { name: 'Chicken Samosa (3 pcs)', description: 'Crispy pastry with spiced chicken filling.', price: 350, emoji: '🥟' },
    { name: 'Dahi Bhalla', description: 'Lentil dumplings in yoghurt with tamarind chutney.', price: 420, emoji: '🥣' },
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
