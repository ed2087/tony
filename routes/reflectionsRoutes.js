// routes/reflectionsRoutes.js
import express from 'express';
import {
  getReflectionsPage,
  getReflectionPage
} from '../controllers/reflectionsController.js';

const router = express.Router();

// List all reflections
router.get('/', getReflectionsPage);

// View a single reflection
router.get('/:id', getReflectionPage);

export default router;
