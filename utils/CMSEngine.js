// CMSEngine.js
// This engine handles CREATE, UPDATE, DELETE operations for Announcements, Reflections, Events

import Announcement from '../models/Announcement.js';
import Reflection from '../models/Reflection.js';
import Event from '../models/Event.js';

import UtilityEngine from './UtilityEngine.js';
import ValidationEngine from './ValidationEngine.js';

const validator = new ValidationEngine();

export default class CMSEngine {
  constructor() {
    this.util = UtilityEngine;
  }

  // =====================
  // ANNOUNCEMENTS
  // =====================

  async createAnnouncement(data) {
    const { title, body, author = 'Admin' } = data;
    const newAnnouncement = new Announcement({ title, body, author });
    await newAnnouncement.save();
    return { success: true, message: 'Announcement created', data: newAnnouncement };
  }

  async updateAnnouncement(id, data) {
    const updated = await Announcement.findByIdAndUpdate(id, data, { new: true });
    if (!updated) throw new Error('Announcement not found');
    return { success: true, message: 'Announcement updated', data: updated };
  }

  async deleteAnnouncement(id) {
    await Announcement.findByIdAndDelete(id);
    return { success: true, message: 'Announcement deleted' };
  }

  // =====================
  // REFLECTIONS
  // =====================

  async createReflection(data) {
    const { title, body, tags = [], author = 'Admin' } = data;
    const newReflection = new Reflection({ title, body, tags, author });
    await newReflection.save();
    return { success: true, message: 'Reflection created', data: newReflection };
  }

  async updateReflection(id, data) {
    const updated = await Reflection.findByIdAndUpdate(id, data, { new: true });
    if (!updated) throw new Error('Reflection not found');
    return { success: true, message: 'Reflection updated', data: updated };
  }

  async deleteReflection(id) {
    await Reflection.findByIdAndDelete(id);
    return { success: true, message: 'Reflection deleted' };
  }

  // =====================
  // EVENTS
  // =====================

  async createEvent(data) {
    const { title, description, date, location, time = '', registrationUrl = '' } = data;
    const newEvent = new Event({ title, description, date, location, time, registrationUrl });
    await newEvent.save();
    return { success: true, message: 'Event created', data: newEvent };
  }

  async updateEvent(id, data) {
    const updated = await Event.findByIdAndUpdate(id, data, { new: true });
    if (!updated) throw new Error('Event not found');
    return { success: true, message: 'Event updated', data: updated };
  }

  async deleteEvent(id) {
    await Event.findByIdAndDelete(id);
    return { success: true, message: 'Event deleted' };
  }
} 
