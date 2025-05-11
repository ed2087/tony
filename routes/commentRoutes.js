// routes/commentRoutes.js
import express from 'express';
import { 
  createComment, 
  getCommentsByContent, 
  likeComment, 
  approveComment,
  deleteComment,
  getAllPendingComments,
  getApprovedComments,
  getAllComments
} from '../controllers/commentController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Debug route registration
console.log('Registering comment routes');

// Public routes
router.get('/content/:contentType/:contentId', getCommentsByContent);
router.post('/like/:id', likeComment);

// Protected routes
router.post('/', verifyToken, createComment);
router.put('/approve/:id', verifyToken, approveComment);
router.delete('/:id', verifyToken, deleteComment);

// Important: Place these specific routes BEFORE the generic parameter route
router.get('/pending', verifyToken, getAllPendingComments);
router.get('/approved', verifyToken, getApprovedComments);
router.get('/all', verifyToken, getAllComments);

console.log('Comment routes registered:', 
  router.stack.map(r => r.route?.path).filter(Boolean)
);

export default router;