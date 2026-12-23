import fs from 'node:fs';
import path from 'node:path';

export const CAMPOUT_DIR = path.join(process.cwd(), 'public', 'camp-out');
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|heic)$/i;

function titleFromName(file) {
  return file
    .replace(IMAGE_EXT, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCampOutPhotos() {
  let files = [];
  try {
    files = fs.readdirSync(CAMPOUT_DIR);
  } catch {
    return [];
  }
  let captions = {};
  try {
    captions = JSON.parse(fs.readFileSync(path.join(CAMPOUT_DIR, 'captions.json'), 'utf8'));
  } catch {
    captions = {};
  }
  return files
    .filter((f) => IMAGE_EXT.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((file) => ({
      file,
      url: `/camp-out/${encodeURIComponent(file)}`,
      caption: captions[file] || titleFromName(file),
      alt: captions[file] || `Camp Out — ${titleFromName(file)}`,
    }));
}
