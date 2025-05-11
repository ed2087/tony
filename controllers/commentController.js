// controllers/commentController.js
import Comment from '../model/Comment.js';
import User from '../model/User.js';
import UtilityEngine from '../utils/UtilityEngine.js';

export const createComment = async (req, res) => {
  try {
    const { contentType, contentId, body } = req.body;
    const author = req.user.id;

    const newComment = new Comment({
      author,
      body,
      contentType,
      contentId
    });

    await newComment.save();
    res.status(201).json({ success: true, data: newComment });
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(500).json({ success: false, message: 'Failed to create comment' });
  }
};

export const getCommentsByContent = async (req, res) => {
  try {
    const { contentType, contentId } = req.params;
    
    const comments = await Comment.find({ 
      contentType, 
      contentId,
      isApproved: true 
    })
    .populate('author', 'firstName lastName')
    .sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch comments' });
  }
};

export const likeComment = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findByIdAndUpdate(
      id,
      { $inc: { likes: 1 } },
      { new: true }
    );
    
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }
    
    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    console.error('Error liking comment:', error);
    res.status(500).json({ success: false, message: 'Failed to like comment' });
  }
};

export const approveComment = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findByIdAndUpdate(
      id,
      { isApproved: true },
      { new: true }
    );
    
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }
    
    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    console.error('Error approving comment:', error);
    res.status(500).json({ success: false, message: 'Failed to approve comment' });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    await Comment.findByIdAndDelete(id);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ success: false, message: 'Failed to delete comment' });
  }
};

export const getAllPendingComments = async (req, res) => {
  try {
    const comments = await Comment.find({ isApproved: false })
      .populate('author', 'firstName lastName')
      .sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    console.error('Error fetching pending comments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch pending comments' });
  }
};

// Adding new controller functions for the missing routes

export const getApprovedComments = async (req, res) => {
  console.log("getApprovedComments------------------------------------")
  try {
    const comments = await Comment.find({ isApproved: true })
      .populate('author', 'firstName lastName')
      .sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    console.error('Error fetching approved comments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch approved comments' });
  }
};

export const getAllComments = async (req, res) => {
  try {
    const comments = await Comment.find()
      .populate('author', 'firstName lastName')
      .sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    console.error('Error fetching all comments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch comments' });
  }
};