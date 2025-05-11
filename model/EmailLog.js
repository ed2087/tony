// models/EmailLog.js
import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
    description: {
    type: String,
    required: true,
    maxlength: 500
  },
  recipients: {
    type: [String],
    required: true
  },
  recipientCount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['queued', 'sent', 'failed', 'partial'],
    default: 'queued'
  },
  template: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmailTemplate'
  },
  sender: {
    type: String,
    required: true
  },
  sentAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('EmailLog', emailLogSchema);