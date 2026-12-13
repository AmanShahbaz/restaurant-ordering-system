import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({ _id: String, value: { type: Number, default: 0 } });

export const Counter = mongoose.model('Counter', counterSchema);

// $inc is atomic, so two orders placed at the same moment get different numbers
export async function nextOrderNumber() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'orders' },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return 1000 + counter.value;
}
