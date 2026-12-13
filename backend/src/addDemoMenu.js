// npm run db:add-demo-menu – adds the demo categories and dishes that an
// older database is missing. Nothing existing is changed or deleted.
import mongoose from 'mongoose';
import { config } from './config.js';
import { addMissingDemoMenu } from './seed.js';

await mongoose.connect(config.mongoUrl);
const added = await addMissingDemoMenu();
await mongoose.disconnect();
console.log(`Added ${added.categories} categories and ${added.dishes} dishes`);
