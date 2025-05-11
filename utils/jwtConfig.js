// Create this file: utils/jwtConfig.js
// This will be our central place for JWT configuration

import dotenv from 'dotenv';
dotenv.config();

// Ensure consistent JWT secret across the application
const JWT_SECRET = (process.env.JWT_SECRET || 'defaultsecret').trim();

// Mask secret for logging (show only first 3 chars)
const maskedSecret = JWT_SECRET.substring(0, 3) + '...';
console.log(`🔐 Centralized JWT Secret loaded (${JWT_SECRET.length} chars): ${maskedSecret}`);

// Export configuration
export default {
  secret: JWT_SECRET,
  tokenExpiry: '7d',
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  }
};