// routes/eventsRoutes.js
import express from 'express';
import {
  getEventsPage,
  getEventPage
} from '../controllers/eventsController.js';

const router = express.Router();

// List upcoming & past events
router.get('/', getEventsPage);

// View a single event
router.get('/:id', getEventPage);

export default router;