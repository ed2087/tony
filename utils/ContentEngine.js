// ContentEngine.js
// This engine handles READ-ONLY data fetching for announcements, reflections, events
// It is meant to serve both public pages and admin dashboards

import Announcement from '../models/Announcement.js';
import Reflection from '../models/Reflection.js';
import Event from '../models/Event.js';

import UtilityEngine from './UtilityEngine.js';

export default class ContentEngine {
  constructor() {
    this.util = UtilityEngine;
  }

  // =====================
  // ANNOUNCEMENTS
  // =====================

  async getActiveAnnouncements({ search = '', limit = 10, page = 1 }) {
    const filter = {
      isActive: true,
      $or: [
        { title: { $regex: search, $options: 'i' } },
        { body: { $regex: search, $options: 'i' } },
      ]
    };

    const pagination = this.util.buildPagination({ page, limit });

    const results = await Announcement.find(filter)
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean();

    return results;
  }

  // =====================
  // REFLECTIONS
  // =====================

  async getPublishedReflections({ search = '', tags = [], limit = 10, page = 1 }) {
    const filter = {
      isPublished: true,
      $or: [
        { title: { $regex: search, $options: 'i' } },
        { body: { $regex: search, $options: 'i' } },
        { tags: { $in: tags.map(t => t.toLowerCase()) } }
      ]
    };

    const pagination = this.util.buildPagination({ page, limit });

    const results = await Reflection.find(filter)
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean();

    return results;
  }

  // =====================
  // EVENTS
  // =====================

  async getUpcomingEvents({ search = '', limit = 10, page = 1 }) {
    const now = new Date();
    const filter = {
      isActive: true,
      date: { $gte: now },
      $or: [
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ]
    };

    const pagination = this.util.buildPagination({ page, limit });

    const results = await Event.find(filter)
      .sort({ date: 1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean();

    return results;
  }

  // =====================
  // DASHBOARD DATA BUNDLE
  // =====================

  async getDashboardOverview() {
    const [announcements, reflections, events] = await Promise.all([
      this.getActiveAnnouncements({ limit: 5 }),
      this.getPublishedReflections({ limit: 5 }),
      this.getUpcomingEvents({ limit: 5 })
    ]);

    return { announcements, reflections, events };
  }
} 
