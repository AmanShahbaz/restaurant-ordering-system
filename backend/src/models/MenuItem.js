import mongoose from 'mongoose';
import { schemaOptions } from './jsonOptions.js';

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 1 },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    emoji: { type: String, default: '🍽️' },
    // '/images/dishes/x.jpg' (built-in photo) or '/api/images/<id>' (uploaded)
    imageUrl: { type: String, default: '' },
    available: { type: Boolean, default: true },
  },
  schemaOptions
);

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
