// controllers/eventsController.js
import Event from '../model/Event.js';
import UtilityEngine from '../utils/UtilityEngine.js';
import { marked } from 'marked'; // Add this import

// Configure marked options
marked.setOptions({
  breaks: true,      // Convert line breaks to <br>
  gfm: true,         // GitHub Flavored Markdown
  headerIds: false,  // Don't add IDs to headers
  mangle: false      // Don't escape heading content
});

// Display all events with pagination, filters and splitting into upcoming and past
export const getEventsPage = async (req, res) => {
    try {
      // Get pagination and filters
      const page      = parseInt(req.query.page, 10)     || 1;
      const pastPage  = parseInt(req.query.pastPage, 10) || 1;
      const limit     = 6;   // upcoming per page
      const pastLimit = 10;  // past per page
      const skip      = (page     - 1) * limit;
      const pastSkip  = (pastPage - 1) * pastLimit;
      
      // Get filters from query
      const searchQuery = req.query.search || '';
      const typeFilter  = req.query.type   || '';
      const dateFilter  = req.query.date   || '';
      
      // Base queries
      const now = new Date();
      let upcomingQuery = { date: { $gte: now }, isActive: true };
      let pastQuery     = { date: { $lt:  now }, isActive: true };
      
      // Text search on title/description/location
      if (searchQuery) {
        const regex = { $regex: searchQuery, $options: 'i' };
        const cond  = { $or: [{ title: regex }, { description: regex }, { location: regex }] };
        upcomingQuery = { ...upcomingQuery, ...cond };
        pastQuery     = { ...pastQuery,     ...cond };
      }
      
      // Event type filter
      if (typeFilter) {
        upcomingQuery.eventType = typeFilter;
        pastQuery.eventType     = typeFilter;
      }
      
      // Date‐range filter (upcoming only)
      if (dateFilter) {
        const startOfToday = new Date();
        startOfToday.setHours(0,0,0,0);
        const startOfTomorrow = new Date(startOfToday);
        startOfTomorrow.setDate(startOfToday.getDate() + 1);
        const endOfWeek = new Date(startOfToday);
        endOfWeek.setDate(startOfToday.getDate() + 7);
        const endOfMonth = new Date(startOfToday);
        endOfMonth.setMonth(startOfToday.getMonth() + 1);
        
        if (dateFilter === 'today') {
          upcomingQuery.date = { $gte: startOfToday, $lt: startOfTomorrow };
        } else if (dateFilter === 'week') {
          upcomingQuery.date = { $gte: startOfToday, $lte: endOfWeek };
        } else if (dateFilter === 'month') {
          upcomingQuery.date = { $gte: startOfToday, $lte: endOfMonth };
        }
      }
      
      // Find featured event (if any)
      const featuredEvent = await Event.findOne({
        date: { $gte: now },
        isActive: true,
        isFeatured: true
      }).lean();
      
      // Count & fetch upcoming
      const totalUpcoming = await Event.countDocuments(upcomingQuery);
      const upcomingEvents = await Event.find(upcomingQuery)
        .sort({ date: 1 })
        .skip(skip)
        .limit(limit)
        .lean();
      
      // Count & fetch past
      const totalPast = await Event.countDocuments(pastQuery);
      const pastEvents = await Event.find(pastQuery)
        .sort({ date: -1 })
        .skip(pastSkip)
        .limit(pastLimit)
        .lean();
      
      // Compute pages
      const totalUpcomingPages = Math.max(1, Math.ceil(totalUpcoming / limit));
      const totalPastPages = Math.max(1, Math.ceil(totalPast / pastLimit));
      
      // Render view
      res.render('events/index', {
        title: 'Eventos | Emaús',
        featuredEvent,
        upcomingEvents,
        pastEvents,
        currentPage: page,
        totalUpcomingPages,
        pastPage,
        totalPastPages,
        searchQuery,
        typeFilter,
        dateFilter,
        user: req.user || null
      });
    } catch (error) {
      console.error('Error rendering events page:', error);
      res.status(500).render('error', {
        message: 'Error loading events'
      });
    }
};

// Display a single event
export const getEventPage = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ID format
    if (!UtilityEngine.isValidId(id)) {
      return res.status(400).render('error', {
        message: 'ID de evento inválido',
        user: req.user || null
      });
    }
    
    // Get event
    const event = await Event.findById(id).lean();
    
    if (!event) {
      return res.status(404).render('error', {
        message: 'Evento no encontrado',
        user: req.user || null
      });
    }
    
    // If not active and user is not admin, don't show
    if (!event.isActive && (!req.user || req.user.role !== 'admin')) {
      return res.status(403).render('error', {
        message: 'Este evento no está activo',
        user: req.user || null
      });
    }
    
    // Process Markdown for event description
    event.descriptionHtml = marked.parse(event.description);
    
    // Get related events (upcoming events of same type, excluding current)
    const now = new Date();
    const relatedEvents = await Event.find({
      _id: { $ne: event._id },
      date: { $gte: now },
      eventType: event.eventType,
      isActive: true
    })
      .sort({ date: 1 })
      .limit(3)
      .lean();
    
    res.render('events/show', {
      title: `${event.title} | Eventos | Emaús`,
      event,
      relatedEvents,
      user: req.user || null,
      marked // Pass marked to template for client-side fallback
    });
  } catch (error) {
    console.error('Error rendering event page:', error);
    res.status(500).render('error', {
      message: 'Error al cargar el evento',
      user: req.user || null
    });
  }
};