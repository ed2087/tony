// models/EmailTemplate.js
import mongoose from 'mongoose';

const emailTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    maxlength: 100
  },
  subject: {
    type: String,
    required: true,
    maxlength: 200
  },
  body: {
    type: String,
    required: true
  },
  variables: {
    type: [String],
    default: []
  },
  category: {
    type: String,
    enum: ['General', 'Eventos', 'Anuncios', 'Bienvenida', 'Otro'],
    default: 'General'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('EmailTemplate', emailTemplateSchema);