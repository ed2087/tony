// controllers/reflectionsController.js
import Reflection from '../model/Reflection.js';
import UtilityEngine from '../utils/UtilityEngine.js';
import { marked } from 'marked';

// Display all published reflections with pagination and filters
export const getReflectionsPage = async (req, res) => {
  console.log("reflexion-page");
  console.log(req.user)
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 9; // 9 reflections per page
    const skip = (page - 1) * limit;
    
    // Get filters from query
    const searchQuery = req.query.search || '';
    const categoryFilter = req.query.category || '';
    const tagFilters = req.query.tags ? (Array.isArray(req.query.tags) ? req.query.tags : [req.query.tags]) : [];
    
    // Build query
    let query = { isPublished: true };
    
    if (searchQuery) {
      query.$or = [
        { title: { $regex: searchQuery, $options: 'i' } },
        { body: { $regex: searchQuery, $options: 'i' } }
      ];
    }
    
    if (categoryFilter) {
      query.category = categoryFilter;
    }
    
    if (tagFilters.length > 0) {
      query.tags = { $in: tagFilters };
    }
    
    // Get total count for pagination
    const total = await Reflection.countDocuments(query);
    const totalPages = Math.ceil(total / limit);
    
    // Get reflections
    const reflections = await Reflection.find(query)
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    // Get all unique tags for tag cloud
    const allTags = await Reflection.distinct('tags', { isPublished: true });
    
    res.render('reflections/index', {
      title: 'Reflexiones | Emaús',
      reflections,
      currentPage: page,
      totalPages,
      searchQuery,
      categoryFilter,
      tagFilters,
      tags: allTags,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error rendering reflections page:', error);
    res.status(500).render('error', {
      message: 'Error loading reflections'
    });
  }
};

// Display a single reflection
export const getReflectionPage = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ID format
    if (!UtilityEngine.isValidId(id)) {
      return res.status(400).render('error', {
        message: 'Invalid reflection ID format'
      });
    }
    
    // Get reflection
    const reflection = await Reflection.findById(id).lean();
    
    if (!reflection) {
      return res.status(404).render('error', {
        message: 'Reflection not found'
      });
    }
    
    // If not published and user is not admin, don't show
    if (!reflection.isPublished && (!req.user || req.user.role !== 'admin')) {
      return res.status(403).render('error', {
        message: 'This reflection is not published yet'
      });
    }
    
    // Get related reflections (same category or tags, excluding current)
    let relatedQuery = {
      _id: { $ne: reflection._id },
      isPublished: true,
      $or: [
        { category: reflection.category }
      ]
    };
    
    if (reflection.tags && reflection.tags.length > 0) {
      relatedQuery.$or.push({ tags: { $in: reflection.tags } });
    }
    
    const relatedReflections = await Reflection.find(relatedQuery)
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();
    
      console.log("hello")
    res.render('reflections/show', {
      title: `${reflection.title} | Reflexiones | Emaús`,
      reflection,
      relatedReflections,
      user: req.user || null,
      marked           // For markdown rendering
    });
  } catch (error) {
    console.error('Error rendering reflection page:', error);
    res.status(500).render('error', {
      message: 'Error loading reflection'
    });
  }
};