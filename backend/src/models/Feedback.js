import mongoose from 'mongoose';
import { schemaOptions } from './jsonOptions.js';

const feedbackSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    message: { type: String, required: true, trim: true },
  },
  schemaOptions
);

export const Feedback = mongoose.model('Feedback', feedbackSchema);
