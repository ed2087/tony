// admin_controller.js - Patched version
// This file contains the controller functions for the admin routes

import Announcement from '../model/Announcement.js';
import Comment from '../model/Comment.js';
import Event from '../model/Event.js';
import Reflection from '../model/Reflection.js';
import Testimonial from '../model/Testimonial.js';
import User from '../model/User.js';


// engines
import UtilityEngine from '../utils/UtilityEngine.js';


/// ==================== GLOBAL LOGGER ====================
/**
 * Global logging function for consistent logging format
 * @param {string} action - The action/function being performed
 * @param {string} info - Additional information about the action
 * @param {object} [data] - Optional data payload
 */
const logAction = (action, info, data = null) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    action,
    info,
    ...(data && { data })
  };
  console.log('ADMIN ACTION:', JSON.stringify(logEntry, null, 2));
};


// ==================== CMS PAGE ====================

/**
 * @route GET /admin/cms
 * @desc Renders the CMS dashboard page for admins
 */
export const getAdminCmsPage = async (req, res) => {
  try {
    const user = req.user || null;
    console.log("getAdminCmsPage", user)
    // Use Promise.all for parallel data fetching with error handling
    const [announcements, reflections, events, users, testimonials, pendingComments] = await Promise.all([
      Announcement.find({}).sort({ createdAt: -1 }).lean().catch(() => []),
      Reflection.find({}).sort({ createdAt: -1 }).lean().catch(() => []),
      Event.find({}).sort({ date: 1 }).lean().catch(() => []),
      User.find({}).sort({ createdAt: -1 }).lean().catch(() => []),
      Testimonial.find({}).sort({ createdAt: -1 }).lean().catch(() => []),
      Comment.find({ isApproved: false }).populate('author').lean().catch(() => [])
    ]); 

    // Validate user is authorized
    if (!user) {
      logAction('Access Denied', 'No user logged in');
      return res.status(401).render('unauthorized', {
        title: 'Unauthorized',
        message: 'Please login to access this page.'
      });
    }

    // Get user data and check if admin
    const userData = await UtilityEngine.getById(User, user.id);
    const isAdmin = userData && userData.role === 'admin';

    if (!isAdmin) {
      logAction('Access Denied', `User ${user.id} attempted to access admin CMS`);
      return res.status(403).render('unauthorized', {
        title: 'Unauthorized',
        message: 'Access denied. Admins only.'
      });
    }

    // Log successful CMS data load
    logAction('Render CMS Page', `Admin ${user.id} accessed CMS`, {
      announcementsCount: announcements.length,
      reflectionsCount: reflections.length,
      eventsCount: events.length,
      usersCount: users.length,
      testimonialsCount: testimonials.length,
      pendingCommentsCount: pendingComments.length
    });

    // Render CMS page with data
    res.render('admin/cms', {
      title: 'CMS',
      description: 'Content Management System',
      user,
      isAdmin: 'admin',
      announcements: announcements || [],
      reflections: reflections || [],
      events: events || [],
      users: users || [],
      testimonials: testimonials || [],
      pendingComments: pendingComments || []
    });

  } catch (error) {
    console.error('Error rendering CMS page:', error);
    logAction('CMS Render Error', 'Server failed to render CMS page', { error: error.message });
    res.status(500).render('error', {
      title: 'Server Error',
      message: 'Something went wrong loading the CMS.'
    });
  }
};


// ==================== ANNOUNCEMENTS ====================

/**
 * @route POST /admin/announcements
 * @desc Create a new announcement
 */
export const createAnnouncement = async (req, res) => {
  try {
    const { title, body, expirationDate } = req.body;
    if (!title || !body) {
      return res.status(400).json({ 
        success: false, 
        message: 'Title and body are required fields' 
      });
    }

    const newAnnouncement = new Announcement({
      title,
      body,
      author: req.user?.name || 'Admin',
      expiresAt: expirationDate ? new Date(expirationDate) : null,
    });

    await newAnnouncement.save();
    logAction('Create Announcement', 'New announcement created', newAnnouncement);

    return res.status(201).json({ success: true, data: newAnnouncement });
  } catch (error) {
    console.error('Error creating announcement:', error);
    logAction('Create Announcement Error', 'Failed to create announcement', { error: error.message });
    return res.status(500).json({ success: false, message: 'Failed to create announcement' });
  }
};


/**
 * @route PUT /admin/announcements/:id
 * @desc Update an existing announcement
 */
export const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid announcement ID format' });
    }

    const updated = await Announcement.findByIdAndUpdate(id, req.body, { new: true });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Announcement not found' });
    }

    logAction('Update Announcement', `Announcement ${id} updated`, updated);
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating announcement:', error);
    logAction('Update Announcement Error', `Failed to update announcement ${req.params.id}`, { error: error.message });
    return res.status(500).json({ success: false, message: 'Failed to update announcement' });
  }
};


/**
 * @route DELETE /admin/announcements/:id
 * @desc Delete an announcement
 */
export const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid announcement ID format' });
    }

    const deleted = await Announcement.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Announcement not found' });
    }

    logAction('Delete Announcement', `Announcement ${id} deleted`);
    return res.status(200).json({ success: true, message: 'Announcement deleted successfully' });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    logAction('Delete Announcement Error', `Failed to delete announcement ${req.params.id}`, { error: error.message });
    return res.status(500).json({ success: false, message: 'Failed to delete announcement' });
  }
};


/**
 * @route GET /admin/announcements
 * @desc Get all announcements
 */
export const getAllAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 }).lean();
    logAction('Fetch Announcements', 'Fetched all announcements', { count: announcements.length });
    return res.status(200).json({ success: true, data: announcements });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    logAction('Fetch Announcements Error', 'Failed to fetch announcements', { error: error.message });
    return res.status(500).json({ success: false, message: 'Failed to fetch announcements' });
  }
};


/**
 * @route GET /admin/announcements/:id
 * @desc Get a specific announcement by ID
 */
export const getAnnouncementById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid announcement ID format' });
    }

    const announcement = await Announcement.findById(id).lean();
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found' });
    }

    logAction('Get Announcement By ID', `Fetched announcement ${id}`, announcement);
    return res.status(200).json({ success: true, data: announcement });
  } catch (error) {
    console.error('Error fetching announcement by ID:', error);
    logAction('Fetch Announcement Error', `Failed to fetch announcement ${req.params.id}`, { error: error.message });
    return res.status(500).json({ success: false, message: 'Failed to fetch announcement' });
  }
};


// ==================== REFLECTIONS ====================

/**
 * @route POST /admin/reflections
 * @desc Create a new reflection
 */
export const createReflection = async (req, res) => {
  try {
    const { title, body, tags } = req.body;

    if (!title || !body) {
      return res.status(400).json({ 
        success: false, 
        message: 'Title and body are required fields' 
      });
    }

    const newReflection = new Reflection({ 
      title, 
      body, 
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim())) : []
    });

    await newReflection.save();
    logAction('Create Reflection', 'New reflection created', newReflection);

    res.status(201).json({ success: true, data: newReflection });
  } catch (error) {
    console.error('Error creating reflection:', error);
    logAction('Create Reflection Error', 'Failed to create reflection', { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to create reflection' });
  }
};


/**
 * @route PUT /admin/reflections/:id
 * @desc Update an existing reflection
 */
export const updateReflection = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reflection ID format' });
    }

    const updated = await Reflection.findByIdAndUpdate(id, req.body, { new: true });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Reflection not found' });
    }

    logAction('Update Reflection', `Reflection ${id} updated`, updated);
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating reflection:', error);
    logAction('Update Reflection Error', `Failed to update reflection ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to update reflection' });
  }
};


/**
 * @route DELETE /admin/reflections/:id
 * @desc Delete a reflection
 */
export const deleteReflection = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reflection ID format' });
    }

    const deleted = await Reflection.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Reflection not found' });
    }

    logAction('Delete Reflection', `Reflection ${id} deleted`);
    res.status(200).json({ success: true, message: 'Reflection deleted successfully' });
  } catch (error) {
    console.error('Error deleting reflection:', error);
    logAction('Delete Reflection Error', `Failed to delete reflection ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to delete reflection' });
  }
};


/**
 * @route GET /admin/reflections
 * @desc Get all reflections
 */
export const getAllReflections = async (req, res) => {
  try {
    const reflections = await Reflection.find().sort({ createdAt: -1 }).lean();
    logAction('Fetch Reflections', 'Fetched all reflections', { count: reflections.length });
    res.status(200).json({ success: true, data: reflections });
  } catch (error) {
    console.error('Error fetching reflections:', error);
    logAction('Fetch Reflections Error', 'Failed to fetch reflections', { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to fetch reflections' });
  }
};


/**
 * @route GET /admin/reflections/:id
 * @desc Get a specific reflection by ID
 */
export const getReflectionById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid reflection ID format' });
    }

    const reflection = await Reflection.findById(id).lean();

    if (!reflection) {
      return res.status(404).json({ success: false, message: 'Reflection not found' });
    }

    logAction('Get Reflection By ID', `Fetched reflection ${id}`, reflection);
    res.status(200).json({ success: true, data: reflection });
  } catch (error) {
    console.error('Error fetching reflection by ID:', error);
    logAction('Fetch Reflection Error', `Failed to fetch reflection ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to fetch reflection' });
  }
};


// ==================== EVENTS ====================

/**
 * @route POST /admin/events
 * @desc Create a new event
 */
export const createEvent = async (req, res) => {
  try {
    const { title, description, location, date } = req.body;

    if (!title || !description || !location || !date) {
      return res.status(400).json({ 
        success: false, 
        message: 'Title, description, location and date are required fields' 
      });
    }

    const newEvent = new Event({ title, description, location, date });
    await newEvent.save();

    logAction('Create Event', 'New event created', newEvent);
    res.status(201).json({ success: true, data: newEvent });
  } catch (error) {
    console.error('Error creating event:', error);
    logAction('Create Event Error', 'Failed to create event', { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to create event' });
  }
};


/**
 * @route PUT /admin/events/:id
 * @desc Update an existing event
 */
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID format' });
    }

    const updated = await Event.findByIdAndUpdate(id, req.body, { new: true });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    logAction('Update Event', `Event ${id} updated`, updated);
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating event:', error);
    logAction('Update Event Error', `Failed to update event ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to update event' });
  }
};


/**
 * @route DELETE /admin/events/:id
 * @desc Delete an event
 */
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID format' });
    }

    const deleted = await Event.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    logAction('Delete Event', `Event ${id} deleted`);
    res.status(200).json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Error deleting event:', error);
    logAction('Delete Event Error', `Failed to delete event ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to delete event' });
  }
};


/**
 * @route GET /admin/events
 * @desc Get all events
 */
export const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 }).lean();
    logAction('Fetch Events', 'Fetched all events', { count: events.length });
    res.status(200).json({ success: true, data: events });
  } catch (error) {
    console.error('Error fetching events:', error);
    logAction('Fetch Events Error', 'Failed to fetch events', { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to fetch events' });
  }
};


/**
 * @route GET /admin/events/:id
 * @desc Get a specific event by ID
 */
export const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID format' });
    }

    const event = await Event.findById(id).lean();

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    logAction('Get Event By ID', `Fetched event ${id}`, event);
    res.status(200).json({ success: true, data: event });
  } catch (error) {
    console.error('Error fetching event by ID:', error);
    logAction('Fetch Event Error', `Failed to fetch event ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to fetch event' });
  }
};


// ==================== USERS ====================

/**
 * @route PUT /admin/users/:id
 * @desc Update user data
 */
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format' });
    }

    const updateFields = req.body;
    const updatedUser = await User.findByIdAndUpdate(id, updateFields, { new: true });

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    logAction('Update User', `User ${id} updated`, updatedUser);
    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('Error updating user:', error);
    logAction('Update User Error', `Failed to update user ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to update user' });
  }
};


/**
 * @route GET /admin/users
 * @desc Get all users
 */
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).lean();
    logAction('Fetch Users', 'Fetched all users', { count: users.length });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error('Error fetching users:', error);
    logAction('Fetch Users Error', 'Failed to fetch users', { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
};


/**
 * @route GET /admin/users/:id
 * @desc Get a user by ID
 */
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format' });
    }

    const user = await User.findById(id)
      .select('-password -resetToken -verificationCode')
      .lean();

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    logAction('Get User By ID', `Fetched user ${id}`, user);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    logAction('Fetch User Error', `Failed to fetch user ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};


/**
 * @route DELETE /admin/users/:id
 * @desc Delete a user
 */
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format' });
    }

    const deleted = await User.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    logAction('Delete User', `User ${id} deleted`);
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    logAction('Delete User Error', `Failed to delete user ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
};


/**
 * @route PATCH /admin/users/:id/toggle-status
 * @desc Toggle a user's active status
 */
export const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format' });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isActive = !user.isActive;
    await user.save();

    logAction('Toggle User Status', `User ${id} status toggled`, {
      newStatus: user.isActive ? 'active' : 'inactive'
    });

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        status: user.isActive ? 'active' : 'inactive'
      }
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    logAction('Toggle User Status Error', `Failed to toggle user ${req.params.id}`, { error: error.message });
    res.status(500).json({ success: false, message: 'Failed to toggle user status' });
  }
};




// ==================== TESTIMONIAL ====================


export const createTestimonial = async (req, res) => {
  try {
    const { title, body, image } = req.body;
    const author = req.user.id;
    
    const newTestimonial = new Testimonial({
      author,
      title,
      body,
      image
    });
    
    await newTestimonial.save();
    res.status(201).json({ success: true, data: newTestimonial });
  } catch (error) {
    console.error('Error creating testimonial:', error);
    res.status(500).json({ success: false, message: 'Failed to create testimonial' });
  }
};

export const getAllTestimonials = async (req, res) => {
  try {
    const testimonials = await Testimonial.find({ isPublished: true })
      .populate('author', 'firstName lastName')
      .sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, data: testimonials });
  } catch (error) {
    console.error('Error fetching testimonials:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch testimonials' });
  }
};

export const getTestimonialById = async (req, res) => {
  try {
    const { id } = req.params;
    const testimonial = await Testimonial.findById(id)
      .populate('author', 'firstName lastName');
    
    if (!testimonial) {
      return res.status(404).json({ success: false, message: 'Testimonial not found' });
    }
    
    res.status(200).json({ success: true, data: testimonial });
  } catch (error) {
    console.error('Error fetching testimonial:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch testimonial' });
  }
};

export const updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await Testimonial.findByIdAndUpdate(id, req.body, { new: true });
    
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Testimonial not found' });
    }
    
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating testimonial:', error);
    res.status(500).json({ success: false, message: 'Failed to update testimonial' });
  }
};

export const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    await Testimonial.findByIdAndDelete(id);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting testimonial:', error);
    res.status(500).json({ success: false, message: 'Failed to delete testimonial' });
  }
};

export const toggleFeaturedTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    const testimonial = await Testimonial.findById(id);
    
    if (!testimonial) {
      return res.status(404).json({ success: false, message: 'Testimonial not found' });
    }
    
    testimonial.isFeatured = !testimonial.isFeatured;
    await testimonial.save();
    
    res.status(200).json({ success: true, data: testimonial });
  } catch (error) {
    console.error('Error toggling featured status:', error);
    res.status(500).json({ success: false, message: 'Failed to toggle featured status' });
  }
};

// View rendering controllers
export const getTestimonialsPage = async (req, res) => {
  try {
    const testimonials = await Testimonial.find({ isPublished: true })
      .populate('author', 'firstName lastName')
      .sort({ createdAt: -1 });

      console.log(req.user)
      
    res.render('testimonials/index', {
      title: 'Testimonios',
      testimonials,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error rendering testimonials page:', error);
    res.status(500).render('error', { 
      message: 'Error loading testimonials' 
    });
  }
};

export const getTestimonialPage = async (req, res) => {
  try {
    const { id } = req.params;
    const testimonial = await Testimonial.findById(id)
      .populate('author', 'firstName lastName');
      
    if (!testimonial) {
      return res.status(404).render('error', { 
        message: 'Testimonial not found' 
      });
    }
    
    res.render('testimonials/show', {
      title: testimonial.title,
      testimonial,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error rendering testimonial page:', error);
    res.status(500).render('error', { 
      message: 'Error loading testimonial' 
    });
  }
};

// Add missing mongoose import
import mongoose from 'mongoose';