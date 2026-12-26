import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { processImage, receiveImage } from '../middleware/uploadMidleware.js';
import User from '../models/usersModel.js';
import { deleteImage, saveImage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';

// Pictures from Google or Facebook are web addresses, so only our own files are deleted.
const removeOwnFile = async (picture) => {
  if (picture?.startsWith('/uploads/profiles/')) await deleteImage('profiles', picture);
};

export default (limiters) => {
  const router = express.Router();
  router.use(protect);

  router.post('/upload', limiters.uploads, receiveImage('profilePicture'), async (req, res) => {
    const { buffer, filename } = await processImage(req.file, 512);
    const { profilePicture: previous } = await User.findById(req.user.id);
    const profilePicture = await saveImage('profiles', filename, buffer);
    await User.updateProfilePicture(req.user.id, profilePicture);
    await removeOwnFile(previous);
    res.json({ message: 'Profile picture uploaded successfully', profilePicture });
  });

  router.delete('/picture', async (req, res) => {
    const { profilePicture } = await User.findById(req.user.id);
    if (!profilePicture) throw new HttpError(400, 'No profile picture to delete');
    await User.updateProfilePicture(req.user.id, null);
    await removeOwnFile(profilePicture);
    res.json({ message: 'Profile picture deleted successfully' });
  });
  return router;
};
