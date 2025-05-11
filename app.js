// Core modules
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';

// Conditionally load environment variables
if (process.env.NODE_ENV !== 'production') {
  const dotenv = await import('dotenv');
  dotenv.config();
}

// Initialize Express app
const app = express();
app.set('trust proxy', 1);

// Environment vars
const DB = process.env.MONGODB_URI;
const PORT = process.env.PORT || 3001;

//dev helper
import {writeProjectSummary} from './devhelper/projectSummaryHelper.js';
import { createAutoRunWrapper } from './devhelper/projectSummary.js';
import { attachUserIfTokenExists } from './middlewares/authMiddleware.js';

// Your other routers
import AuthRoutes from './routes/authRoutes.js';
import HomeRouter from './routes/homeRoutes.js'; // Home route router
import AdminRouter from './routes/adminRoutes.js'; // Admin route router
import CommentRoutes from './routes/commentRoutes.js';
import EmailRoutes from './routes/emailRoutes.js';
import announcementsRoutes from './routes/announcementsRoutes.js';
import reflectionsRoutes   from './routes/reflectionsRoutes.js';
import eventsRoutes        from './routes/eventsRoutes.js';
import testimonialsRoutes from './routes/testimonialsRoutes.js';

// Set up EJS
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Enhanced cookie security
app.use((req, res, next) => {
  // Store original cookie function
  const originalCookie = res.cookie;
  
  // Override cookie function with security enhancements
  res.cookie = function(name, value, options = {}) {
    // Apply secure defaults
    const secureOptions = {
      // Make cookies httpOnly by default for security
      httpOnly: options.httpOnly !== false,
      
      // Only set secure in production
      secure: process.env.NODE_ENV === 'production' ? 
              (options.secure !== false) : options.secure,
      
      // Set SameSite Lax by default to prevent CSRF
      sameSite: options.sameSite || 'Lax',
      
      // Apply all other options passed in
      ...options
    };
    
    console.log(`Setting cookie: ${name} with options:`, 
      JSON.stringify({
        httpOnly: secureOptions.httpOnly,
        secure: secureOptions.secure,
        sameSite: secureOptions.sameSite
      })
    );
    return originalCookie.call(this, name, value, secureOptions);
  };
  
  next();
});

// Debugging incoming requests
app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.url}`);
  console.log(`Cookies present: ${Object.keys(req.cookies).join(', ') || 'none'}`);
  
  // Debug token presence without exposing it
  const hasAuthToken = !!req.cookies?.token;
  console.log(`Auth token present: ${hasAuthToken ? 'Yes' : 'No'}`);
  
  next();
});

// ✅ THEN attach user
app.use(attachUserIfTokenExists);

// ✅ THEN expose user to views
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  
  // Log user authentication status
  if (req.user) {
    console.log(`Request authenticated as: ${req.user.email} (${req.user.id})`);
  } else {
    console.log('Request not authenticated');
  }
  
  next();
});

//dev helper
writeProjectSummary(process.cwd(), {
  format: 'markdown',
  outputFile: 'PROJECT_STRUCTURE_REPORT.md',
});
writeProjectSummary(process.cwd()); // or give it any path

// Routes
app.use('/testimonials', testimonialsRoutes);
app.use('/announcements', announcementsRoutes);
app.use('/reflections',   reflectionsRoutes);
app.use('/events',        eventsRoutes);
app.use('/comments', CommentRoutes);
app.use('/emails', EmailRoutes);
app.use('/auth', AuthRoutes);
app.use('/admin', AdminRouter);
app.use('/', HomeRouter);

// Catch all (404 page) - Improved with JSON support for API requests
app.use("*", (req, res, next) => {
  console.log("404 page not found:", req.originalUrl);

  // If it's an API request, return JSON
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(404).json({ 
      success: false, 
      message: 'Route not found' 
    });
  }

  // For regular browser requests, render the error page
  try {
    res.status(404).render('error', { 
      status: 404,
      message: 'Page not found',
      error: { status: 404 },
      stack: ''
    });
  } catch (renderError) {
    // Fallback if rendering fails
    console.error('Error rendering 404 page:', renderError);
    res.status(404).send('Page not found');
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error caught:', err);
  
  // Set appropriate status code
  const statusCode = err.status || 500;
  
  // Prepare error info - limit details in production
  const errorInfo = {
    message: process.env.NODE_ENV === 'production' 
      ? 'An error occurred' 
      : (err.message || 'Unknown error'),
    status: statusCode,
    stack: process.env.NODE_ENV === 'development' ? err.stack : ''
  };
  
  // If it's an API request, return JSON
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(statusCode).json({
      success: false,
      message: errorInfo.message,
      status: statusCode
    });
  }
  
  // For regular browser requests, try to render the error page
  try {
    res.status(statusCode).render('error', {
      status: statusCode,
      message: errorInfo.message,
      error: { status: statusCode },
      stack: errorInfo.stack
    });
  } catch (renderError) {
    // Fallback if rendering fails
    console.error('Error rendering error page:', renderError);
    res.status(statusCode).send(`Error: ${errorInfo.message}`);
  }
});

// Connect to MongoDB and start server
mongoose.connect(DB)
.then(() => {
  console.log('Connected to MongoDB');
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`JWT_SECRET length: ${process.env.JWT_SECRET?.length || 0} chars`);
  });
})
.catch(err => {
  console.error('Error connecting to MongoDB', err);
});