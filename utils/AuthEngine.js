// utils/AuthEngine.js - Updated with centralized JWT config

import ValidationEngine from './ValidationEngine.js';
import UtilityEngine from './UtilityEngine.js';
import jwt from 'jsonwebtoken';
import jwtConfig from './jwtConfig.js';

export default class AuthEngine {
  constructor({ userModel, jwtSecret = null, tokenExpiry = null }) {
    if (!userModel) throw new Error('User model is required');

    this.User = userModel;
    
    // Always use the centralized JWT config
    this.jwtSecret = jwtConfig.secret;
    this.tokenExpiry = tokenExpiry || jwtConfig.tokenExpiry;

    console.log(`🔑 AuthEngine instance using JWT secret: ${this.jwtSecret.substring(0, 3)}...`);
    
    this.validator = new ValidationEngine();
    this.utils = UtilityEngine;
  }

  async signup(req, res, data) {
    try {
      const {
        email, password, verifyPassword, firstName, lastName, birthday,
        gender, maritalStatus, church, isMember, phone,
        emergencyName, emergencyPhone, referral
      } = data;

      const validations = [
        await this.validator.validateEmail(res, req, email),
        await this.validator.validatePassword(res, req, password),
        await this.validator.validateMatch(res, req, password, verifyPassword)
      ];

      for (const result of validations) {
        if (!result.success) return result;
      }

      const emailCheck = await this.utils.checkUniqueInDb(this.User, 'email', email);
      if (!emailCheck.unique) {
        return { success: false, field: 'email', value: email, message: emailCheck.message };
      }

      const hashedPassword = await this.utils.hashPassword(password);
      const newUser = new this.User({
        email, password: hashedPassword, firstName, lastName, birthday,
        gender, maritalStatus, church, isMember, phone,
        emergencyName, emergencyPhone, referral
      });
      await newUser.save();

      const token = this.generateToken({ id: newUser._id, email });

      return {
        success: true,
        token,
        user: {
          id: newUser._id, email, firstName, lastName, birthday,
          gender, maritalStatus, church, isMember, phone,
          emergencyName, emergencyPhone, referral
        }
      };
    } catch (error) {
      console.error('Signup error:', error);
      return { success: false, message: 'Signup failed', error: error.message };
    }
  }

  async login(req, res, data) {
    const { email, password } = data;

    console.log({ data, isAt: "AuthEngine-login" });

    const isValidEmail = await this.validator.validateEmail(res, req, email);
    const isValidPassword = await this.validator.validatePassword(res, req, password);
    if (!isValidEmail.success) return isValidEmail;
    if (!isValidPassword.success) return isValidPassword;

    const user = await this.User.findOne({ email });
    if (!user) return { success: false, message: 'User not found', field: 'email' };

    const isMatch = await this.utils.comparePassword(password, user.password);
    if (!isMatch) return { success: false, message: 'Incorrect password', field: 'password' };

    const token = this.generateToken({ 
      id: user._id, 
      email, 
      role: user.role || 'user'
    });
    
    console.log('Generated token length:', token.length);
    // Log first and last few chars of token for debugging (but not the whole token)
    const tokenPreview = `${token.substring(0, 10)}...${token.substring(token.length - 10)}`;
    console.log('Token preview:', tokenPreview);
    
    return { 
      success: true, 
      token, 
      user: { 
        id: user._id, 
        email, 
        role: user.role || 'user' 
      } 
    };
  }

  // Use direct JWT methods with our secret
  generateToken(payload) {
    try {
      return jwt.sign(payload, this.jwtSecret, { expiresIn: this.tokenExpiry });
    } catch (error) {
      console.error('Token generation error:', error);
      throw error;
    }
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (error) {
      console.error('Token verification error:', error.message);
      return null;
    }
  }

  getUserFromRequest(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    return this.verifyToken(token);
  }
}