import mongoose from 'mongoose';
import { schemaOptions } from './jsonOptions.js';

export const ROLES = ['customer', 'staff', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'customer' },
  },
  schemaOptions
);

export const User = mongoose.model('User', userSchema);
