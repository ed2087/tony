// routes/adminRoutes.js - Fixed version

import express from 'express';
import {
  getAdminCmsPage,

  // Announcements
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getAllAnnouncements,
  getAnnouncementById,

  // Reflections
  createReflection,
  updateReflection,
  deleteReflection,
  getAllReflections,
  getReflectionById,

  // Events
  createEvent,
  updateEvent,
  deleteEvent,
  getAllEvents,
  getEventById,

  // Users
  getAllUsers,
  getUserById,
  updateUser,
  toggleUserStatus,
  deleteUser,

  // Testimonials
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  toggleFeaturedTestimonial,
  getTestimonialsPage,
  getTestimonialPage,
  getAllTestimonials // ← This is the one that was missing
} from '../controllers/admin_controller.js';

import { verifyToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Debug middleware
router.use((req, res, next) => {
  console.log(`Admin route: ${req.method} ${req.url}`);
  next();
});

// CMS page
router.get('/cms', verifyToken, getAdminCmsPage);

// ANNOUNCEMENTS
router.post('/announcements', verifyToken, createAnnouncement);
router.put('/announcements/:id', verifyToken, updateAnnouncement);
router.delete('/announcements/:id', verifyToken, deleteAnnouncement);
router.get('/announcements', verifyToken, getAllAnnouncements);
router.get('/announcements/:id', verifyToken, getAnnouncementById);

// REFLECTIONS
router.post('/reflections', verifyToken, createReflection);
router.put('/reflections/:id', verifyToken, updateReflection);
router.delete('/reflections/:id', verifyToken, deleteReflection);
router.get('/reflections', verifyToken, getAllReflections);
router.get('/reflections/:id', verifyToken, getReflectionById);

// EVENTS
router.post('/events', verifyToken, createEvent);
router.put('/events/:id', verifyToken, updateEvent);
router.delete('/events/:id', verifyToken, deleteEvent);
router.get('/events', verifyToken, getAllEvents);
router.get('/events/:id', verifyToken, getEventById);

// USERS
router.get('/users', verifyToken, getAllUsers);
router.get('/users/:id', verifyToken, getUserById);
router.put('/users/:id', verifyToken, updateUser);
router.put('/users/:id/status', verifyToken, toggleUserStatus);
router.delete('/users/:id', verifyToken, deleteUser);

// TESTIMONIALS
router.post('/testimonials', verifyToken, createTestimonial);
router.put('/testimonials/:id', verifyToken, updateTestimonial);
router.delete('/testimonials/:id', verifyToken, deleteTestimonial);
router.put('/testimonials/:id/toggle-featured', verifyToken, toggleFeaturedTestimonial);
router.get('/testimonials', verifyToken, getAllTestimonials);



export default router;
