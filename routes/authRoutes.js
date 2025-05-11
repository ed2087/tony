// routes/authRoutes.js
import express from 'express';
import {
  signup,
  login,
  handleSignup,
  handleLogin,
  handleLogout
} from '../controllers/auth_controller.js';

const router = express.Router();

// GET: Render pages
router.get('/register', signup);
router.get('/login', login);

// POST: Handle form submissions
router.post('/register', handleSignup);
router.post('/login', handleLogin);
router.get('/logout', handleLogout);

export default router;
