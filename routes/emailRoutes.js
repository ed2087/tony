// routes/emailRoutes.js
import express from 'express';
import {
  createEmailTemplate,
  getAllEmailTemplates,
  getEmailTemplateById,
  updateEmailTemplate,
  deleteEmailTemplate,
  sendSingleEmail,
  sendMassEmail,
  getEmailLogs,
  getEmailPage
} from '../controllers/emailController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Email UI
router.get('/', verifyToken, getEmailPage);

// Templates API
router.get('/templates', verifyToken, getAllEmailTemplates);
router.get('/templates/:id', verifyToken, getEmailTemplateById);
router.post('/templates', verifyToken, createEmailTemplate);
router.put('/templates/:id', verifyToken, updateEmailTemplate);
router.delete('/templates/:id', verifyToken, deleteEmailTemplate);

// Email sending
router.post('/send/single', verifyToken, sendSingleEmail);
router.post('/send/mass', verifyToken, sendMassEmail);

// Email logs
router.get('/logs', verifyToken, getEmailLogs);

export default router;