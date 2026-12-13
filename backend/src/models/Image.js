import mongoose from 'mongoose';

// Dish photos uploaded by admins. They are kept in MongoDB rather than on the
// API container's disk, so every API container can serve them and nothing is
// lost when a container is replaced.
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
  },
  { timestamps: true }
);

export const Image = mongoose.model('Image', imageSchema);
