// routes/announcementsRoutes.js
import express from 'express';
import {
  getAnnouncementsPage,
  getAnnouncementPage
} from '../controllers/announcementsController.js';

const router = express.Router();

// List all announcements
router.get('/', getAnnouncementsPage);

// View a single announcement
router.get('/:id', getAnnouncementPage);

export default router;
