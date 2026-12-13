// npm run db:reset – deletes ALL data and puts the demo data back.
// Handy for starting the demonstration video with a clean system.
import mongoose from 'mongoose';
import { config } from './config.js';
import { seedIfEmpty } from './seed.js';
import { User } from './models/User.js';
import { Category } from './models/Category.js';
import { MenuItem } from './models/MenuItem.js';
import { Order } from './models/Order.js';
import { Counter } from './models/Counter.js';

await mongoose.connect(config.mongoUrl);
for (const model of [User, Category, MenuItem, Order, Counter]) await model.deleteMany({});
await seedIfEmpty();
await mongoose.disconnect();
console.log('Database reset to the demo data');
