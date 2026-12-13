import mongoose from 'mongoose';
import { schemaOptions } from './jsonOptions.js';

const categorySchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true } },
  schemaOptions
);
// Strength 2 ignores upper/lower case: "Mains" and "mains" are the same name
categorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export const Category = mongoose.model('Category', categorySchema);
