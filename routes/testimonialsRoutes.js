// routes/testimonialsRoutes.js
import express from 'express';
import {
  getTestimonialsPage,
  getTestimonialPage
} from '../controllers/admin_controller.js'; // controller logic is in admin_controller.js

const router = express.Router();

// List all testimonials
router.get('/', getTestimonialsPage);

// View a single testimonial
router.get('/:id', getTestimonialPage);

export default router;
