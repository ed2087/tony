import Announcement from '../model/Announcement.js';
import Reflection from '../model/Reflection.js';
import Event from '../model/Event.js';
import Testimonial from '../model/Testimonial.js';

export const home = async (req, res) => {
  try {
    const [announcements, reflections, events, testimonials] = await Promise.all([
      Announcement.find({}).sort({ createdAt: -1 }).limit(3).lean(),
      Reflection.find({}).sort({ createdAt: -1 }).limit(3).lean(),
      Event.find({}).sort({ date: 1 }).limit(3).lean(),
      Testimonial.find({ isPublished: true }).sort({ createdAt: -1 }).limit(3).lean()
    ]);

    console.log("home page- is user-------------------------------", req.user)

    res.status(200).render('home', {
      title: 'Inicio | Emaús',
      user: req.user || null,
      announcements,
      reflections,
      events,
      testimonials
    });
  } catch (error) {
    console.error('Error rendering home page:', error);
    res.status(500).render('error', {
      message: 'Error loading homepage content'
    });
  }
};
