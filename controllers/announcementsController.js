// controllers/announcementsController.js
import Announcement from '../model/Announcement.js';
import UtilityEngine from '../utils/UtilityEngine.js';
// Import marked for Markdown processing
import { marked } from 'marked'; // You'll need to install this: npm install marked

// Configure marked options for better rendering
marked.setOptions({
  breaks: true,      // Convert line breaks to <br>
  gfm: true,         // GitHub Flavored Markdown
  headerIds: false,  // Don't add IDs to headers
  mangle: false      // Don't escape heading content
});

// Helper function to process Markdown in announcements
function processMarkdown(announcement) {
  if (announcement) {
    // Create a new property for the HTML version of the body
    announcement.bodyHtml = marked.parse(announcement.body || '');
  }
  return announcement;
}

// Helper function to process arrays of announcements
function processAnnouncementsMarkdown(announcements) {
  if (announcements && Array.isArray(announcements)) {
    return announcements.map(announcement => processMarkdown(announcement));
  }
  return announcements;
}

// Display all active announcements with pagination and search
export const getAnnouncementsPage = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 9; // 9 announcements per page
    const skip = (page - 1) * limit;
    
    // Get search query
    const searchQuery = req.query.search || '';
    
    // Current date for filtering expired announcements
    const now = new Date();
    
    // Build query for active announcements
    let query = { 
      isActive: true,
      $or: [
        { expiresAt: { $gt: now } },
        { expiresAt: null }
      ]
    };
    
    if (searchQuery) {
      query.$and = [
        {
          $or: [
            { title: { $regex: searchQuery, $options: 'i' } },
            { body: { $regex: searchQuery, $options: 'i' } }
          ]
        }
      ];
    }
    
    // Get featured/pinned announcements separately
    const featuredAnnouncements = await Announcement.find({ 
      ...query, 
      isPinned: true 
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();
    
    // Get total count for pagination (excluding featured ones)
    const featuredIds = featuredAnnouncements.map(a => a._id);
    const regularQuery = {
      ...query,
      _id: { $nin: featuredIds }
    };
    
    const total = await Announcement.countDocuments(regularQuery);
    const totalPages = Math.ceil(total / limit);
    
    // Get regular announcements (excludes featured ones)
    const announcements = await Announcement.find(regularQuery)
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    // Process Markdown in all announcements
    const processedFeatured = processAnnouncementsMarkdown(featuredAnnouncements);
    const processedAnnouncements = processAnnouncementsMarkdown(announcements);
    
    res.render('announcements/index', {
      title: 'Anuncios | Emaús',
      featuredAnnouncements: processedFeatured,
      announcements: processedAnnouncements,
      currentPage: page,
      totalPages,
      searchQuery,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error rendering announcements page:', error);
    res.status(500).render('error', {
      message: 'Error loading announcements'
    });
  }
};

// Display a single announcement
export const getAnnouncementPage = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ID format
    if (!UtilityEngine.isValidId(id)) {
      return res.status(400).render('error', {
        message: 'Invalid announcement ID format'
      });
    }
    
    // Get announcement
    const announcement = await Announcement.findById(id).lean();
    
    if (!announcement) {
      return res.status(404).render('error', {
        message: 'Announcement not found'
      });
    }
    
    // If not active and user is not admin, don't show
    if (!announcement.isActive && (!req.user || req.user.role !== 'admin')) {
      return res.status(403).render('error', {
        message: 'This announcement is not active'
      });
    }
    
    // Check if expired
    const now = new Date();
    if (announcement.expiresAt && announcement.expiresAt < now && (!req.user || req.user.role !== 'admin')) {
      return res.status(403).render('error', {
        message: 'This announcement has expired'
      });
    }
    
    // Get related announcements (excluding current)
    const relatedAnnouncements = await Announcement.find({
      _id: { $ne: announcement._id },
      isActive: true,
      $or: [
        { expiresAt: { $gt: now } },
        { expiresAt: null }
      ]
    })
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(3)
      .lean();
    
    // Process Markdown in the announcement and related announcements
    const processedAnnouncement = processMarkdown(announcement);
    const processedRelated = processAnnouncementsMarkdown(relatedAnnouncements);
    
    res.render('announcements/show', {
      title: `${processedAnnouncement.title} | Anuncios | Emaús`,
      announcement: processedAnnouncement,
      relatedAnnouncements: processedRelated,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error rendering announcement page:', error);
    res.status(500).render('error', {
      message: 'Error loading announcement'
    });
  }
};