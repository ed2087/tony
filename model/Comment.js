// model/Comment.js
import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  body: {
    type: String,
    required: true,
    maxlength: 1000
  },
  contentType: {
    type: String,
    required: true,
    enum: ['Reflection', 'Announcement', 'Event', 'Testimonial']
  },
  contentId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  likes: {
    type: Number,
    default: 0
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient querying of comments by content
commentSchema.index({ contentType: 1, contentId: 1 });

export default mongoose.model('Comment', commentSchema);