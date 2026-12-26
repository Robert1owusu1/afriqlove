// Where uploaded images live. This version uses the server's disk, which hosts such as Render
// erase on restart. Replace these two functions to move to object storage.
import { mkdir, rm, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

export const uploadsRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');

export const saveImage = async (folder, filename, buffer) => {
  await mkdir(path.join(uploadsRoot, folder), { recursive: true });
  await writeFile(path.join(uploadsRoot, folder, filename), buffer, { flag: 'wx' });
  return `/uploads/${folder}/${filename}`;
};

export const deleteImage = async (folder, filename) => {
  await rm(path.join(uploadsRoot, folder, path.basename(filename)), { force: true });
};
