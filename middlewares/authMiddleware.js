// middlewares/authMiddleware.js - Updated with centralized JWT config

import AuthEngine from '../utils/AuthEngine.js';
import User from '../model/User.js';
import jwt from 'jsonwebtoken';
import jwtConfig from '../utils/jwtConfig.js';

// Create a single AuthEngine instance for all middleware
const authEngine = new AuthEngine({
  userModel: User,
  // No need to pass jwtSecret, it will use the centralized config
});

export function verifyToken(req, res, next) {
  try {
    console.log('Verifying token in authentication middleware');
    
    const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;
    
    if (!token) {
      console.log('No token provided');
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    // Try to verify with authEngine first
    let decoded = null;
    try {
      decoded = authEngine.verifyToken(token);
    } catch (engineError) {
      console.error('AuthEngine verification failed:', engineError.message);
      
      // Fall back to direct JWT verification
      try {
        decoded = jwt.verify(token, jwtConfig.secret);
      } catch (jwtError) {
        console.error('Direct JWT verification also failed:', jwtError.message);
        return res.status(401).json({ success: false, message: 'Invalid or expired token' });
      }
    }

    if (!decoded) {
      console.log('Invalid token - no payload decoded');
      return res.status(401).json({ success: false, message: 'Invalid token format' });
    }

    console.log(`✅ User authenticated: ${decoded.email} (ID: ${decoded.id})`);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Token verification error:', err);
    return res.status(500).json({ success: false, message: 'Authentication error' });
  }
}

export function attachUserIfTokenExists(req, res, next) {
  const token = req.cookies?.token;

  if (token) {
    try {
      // Try direct JWT verification for consistency
      let decoded = null;
      try {
        decoded = jwt.verify(token, jwtConfig.secret);
        console.log('✅ Direct JWT verification succeeded');
      } catch (jwtError) {
        console.error('Token verification error:', jwtError.message);
      }

      if (decoded) {
        req.user = decoded;
        console.log(`✅ User attached to request: ${decoded.email} (${decoded.id})`);
      } else {
        console.log('⚠️ Token exists but could not decode');
      }
    } catch (err) {
      console.log('❌ Token decode error (non-blocking):', err.message);
    }
  } else {
    console.log('🔍 No token found in cookies.');
  }

  next();
}

// Helper function for debugging
export function dumpTokenInfo(req) {
  console.log('=== TOKEN DEBUG ===');
  
  // Check for token in cookies
  const cookieToken = req.cookies?.token;
  console.log('Cookie token present:', cookieToken ? 'Yes' : 'No');
  if (cookieToken) {
    console.log('Cookie token length:', cookieToken.length);
    // Log a safe preview
    console.log('Token preview:', 
      cookieToken.length > 20 
        ? `${cookieToken.substring(0, 10)}...${cookieToken.substring(cookieToken.length - 10)}`
        : '[too short]'
    );
  }
  
  // Check for token in Authorization header
  const authHeader = req.headers.authorization;
  console.log('Authorization header present:', authHeader ? 'Yes' : 'No');
  
  // Check JWT secret status
  console.log('JWT Secret length:', jwtConfig.secret.length);
  console.log('JWT Secret preview:', jwtConfig.secret.substring(0, 3) + '...');
  
  console.log('==================');
}