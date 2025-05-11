// controllers/auth_controller.js

import AuthEngine from '../utils/AuthEngine.js';
import User from '../model/User.js';
import jwtConfig from '../utils/jwtConfig.js';
import dotenv from 'dotenv';
dotenv.config();

// Auth engine instance using centralized config
const authEngine = new AuthEngine({
  userModel: User,
  // jwtSecret and tokenExpiry come from centralized config
});

// GET: Login page
export const login = (req, res) => {
  res.status(200).render('auth/login', {
    title: 'Iniciar Sesión',
    user: req.user || null
  });
};

// GET: Register page
export const signup = (req, res) => {
  res.status(200).render('auth/register', {
    title: 'Registrarse',
    user: req.user || null
  });
};

// POST: Register
export async function handleSignup(req, res) {
  try {
    console.log("handleSignup------------------")
    const result = await authEngine.signup(req, res, req.body);
    if (!result.success) return res.status(400).json(result);

    // Use centralized cookie options
    res.cookie('token', result.token, jwtConfig.cookieOptions);
    console.log('Set signup cookie - token length:', result.token.length);

    return res.status(201).json({ success: true, user: result.user });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ success: false, message: 'Signup failed' });
  }
}

// POST: Login
export async function handleLogin(req, res) {
  try {
    console.log("handleLogin------------------")
    const result = await authEngine.login(req, res, req.body);
    if (!result.success) return res.status(401).json(result);

    // Use centralized cookie options for consistency
    res.cookie('token', result.token, jwtConfig.cookieOptions);
    console.log('Set cookie - token length:', result.token.length);

    return res.status(200).json({ success: true, user: result.user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
}

// GET: Logout
export async function handleLogout(req, res) {
  try {
    // Clear the cookie with same options (except maxAge)
    const clearOptions = {
      ...jwtConfig.cookieOptions,
      maxAge: 0 // Expire immediately
    };
    
    res.clearCookie('token', clearOptions);
    console.log('Token cookie cleared');
    
    res.status(200).redirect("/");
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ success: false, message: 'Logout failed' });
  }
}