import { Image } from '../models/Image.js';
import { NotFoundError, ValidationError } from '../errors.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const UPLOADED_URL = /^\/api\/images\/([a-f0-9]{24})$/;

// The first bytes of a file show its real type, whatever the browser claims
const SIGNATURES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 4).toString('hex') === '89504e47',
  'image/webp': (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP',
};

export async function saveImage(data, contentType) {
  const looksRight = SIGNATURES[contentType];
  if (!Buffer.isBuffer(data) || !looksRight || !looksRight(data)) {
    throw new ValidationError('Upload a JPG, PNG or WebP image');
  }
  const image = await Image.create({ data, contentType });
  return { url: `/api/images/${image.id}` };
}

export async function getImage(id) {
  const image = await Image.findById(id);
  if (!image) throw new NotFoundError('Image not found');
  return image;
}

// Removes an uploaded photo that a dish no longer uses
export async function deleteUploadedImage(url) {
  const match = UPLOADED_URL.exec(url || '');
  if (match) await Image.findByIdAndDelete(match[1]);
}
