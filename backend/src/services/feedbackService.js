import { Feedback } from '../models/Feedback.js';
import { events } from '../events.js';
import { NotFoundError } from '../errors.js';
import { cleanFeedback } from '../utils/validation.js';

export async function createFeedback(body) {
  const feedback = await Feedback.create(cleanFeedback(body));
  events.emit('feedback:created', feedback);
  return feedback;
}

export function listFeedback() {
  return Feedback.find().sort({ createdAt: -1 });
}

export async function deleteFeedback(id) {
  if (!(await Feedback.findByIdAndDelete(id))) throw new NotFoundError('Feedback not found');
}
