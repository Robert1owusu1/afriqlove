// Where uploaded images live: Cloudflare R2 when it is set up, otherwise this computer's disk.
// Images are always saved and shown as /uploads/<folder>/<filename>, so the bucket stays private
// and the database does not change when the storage does.
import { mkdir, readFile, rm, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { AwsClient } from 'aws4fetch';
import { env, isProduction } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const uploadsRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const TIMEOUT = 15000;

export const usesR2 = Boolean(env.R2_BUCKET);
const r2 = usesR2 && new AwsClient({
  accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto', retries: 2,
});

const callR2 = async (method, folder, filename, options = {}) => {
  let response;
  try {
    response = await r2.fetch(`${env.R2_ENDPOINT}/${env.R2_BUCKET}/${folder}/${filename}`, {
      method, signal: AbortSignal.timeout(TIMEOUT), ...options,
    });
  } catch (error) {
    console.error(`R2 ${method} failed: ${error.name}`);
    throw new HttpError(502, 'The photo storage could not be reached. Please try again.');
  }
  if (response.ok || response.status === 404) return response;
  // Only the status is logged: R2's answer can repeat parts of the signed request.
  await response.body?.cancel();
  console.error(`R2 ${method} failed with status ${response.status}`);
  throw new HttpError(502, 'The photo storage did not accept the request. Please try again.');
};

export const saveImage = async (folder, filename, buffer) => {
  if (usesR2) {
    const response = await callR2('PUT', folder, filename, { body: buffer, headers: { 'content-type': 'image/webp' } });
    if (!response.ok) {
      console.error('R2 PUT failed with status 404. Check R2_BUCKET.');
      throw new HttpError(502, 'The photo storage was not found. Check its settings.');
    }
  } else {
    // Hosts such as Render erase their disk on every restart, so the photo would be lost without a word.
    if (isProduction) throw new HttpError(503, 'Photo storage is not set up yet, so the photo was not saved.');
    await mkdir(path.join(uploadsRoot, folder), { recursive: true });
    await writeFile(path.join(uploadsRoot, folder, filename), buffer, { flag: 'wx' });
  }
  return `/uploads/${folder}/${filename}`;
};

// Gives back the image, or null when there is none.
export const readImage = async (folder, filename) => {
  if (usesR2) {
    const response = await callR2('GET', folder, filename);
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    await response.body?.cancel();
    return null;
  }
  try {
    return await readFile(path.join(uploadsRoot, folder, filename));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};

export const deleteImage = async (folder, filename) => {
  const name = path.basename(filename);
  if (usesR2) await callR2('DELETE', folder, name);
  else await rm(path.join(uploadsRoot, folder, name), { force: true });
};
