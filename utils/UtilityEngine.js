import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import xss from 'xss';
import { Types } from 'mongoose';
// in controllers/reflectionsController.js

export default class UtilityEngine {
  // ========================
  // Database Utilities
  // ========================

    /**
   * Check if a string is a valid MongoDB ObjectId
   * @param {string} id - The ID to check
   * @returns {boolean} True if valid ObjectId format
   */
    static isValidId(id) {
      return id && typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
    }

  /**
   * Check if a value exists in the database
   * @param {Model} model - Mongoose model
   * @param {string} field - Field to check
   * @param {any} value - Value to search for
   * @param {object} config - { caseSensitive: false, trim: true }
   * @returns {Promise<{exists: boolean, message?: string}>}
   */
  static async checkExistsInDb(model, field, value, config = {}) {
    const defaults = { caseSensitive: false, trim: true };
    const { caseSensitive, trim } = { ...defaults, ...config };

    try {
      let query = {};
      let processedValue = value;

      if (trim && typeof processedValue === 'string') {
        processedValue = processedValue.trim();
      }

      if (!caseSensitive && typeof processedValue === 'string') {
        query[field] = { $regex: new RegExp(`^${processedValue}$`, 'i') };
      } else {
        query[field] = processedValue;
      }

      const exists = await model.exists(query);
      return { exists, message: exists ? undefined : `${field} does not exist` };
    } catch (error) {
      return { exists: false, message: 'Database check failed' };
    }
  }

  /**
   * Check if a value is unique in the database
   * @param {Model} model - Mongoose model
   * @param {string} field - Field to check
   * @param {any} value - Value to check
   * @param {object} config - { excludeId: null, caseSensitive: false, trim: true }
   * @returns {Promise<{unique: boolean, message?: string}>}
   */
  static async checkUniqueInDb(model, field, value, config = {}) {
    const defaults = { excludeId: null, caseSensitive: false, trim: true };
    const { excludeId, caseSensitive, trim } = { ...defaults, ...config };

    try {
      let query = {};
      let processedValue = value;

      if (trim && typeof processedValue === 'string') {
        processedValue = processedValue.trim();
      }

      if (!caseSensitive && typeof processedValue === 'string') {
        query[field] = { $regex: new RegExp(`^${processedValue}$`, 'i') };
      } else {
        query[field] = processedValue;
      }

      if (excludeId) {
        query._id = { $ne: excludeId };
      }

      const exists = await model.exists(query);
      return { unique: !exists, message: exists ? `${field} already exists` : undefined };
    } catch (error) {
      return { unique: false, message: 'Database check failed' };
    }
  }

  /**
   * Check if a document exists by ID
   * @param {Model} model - Mongoose model
   * @param {string} id - Document ID
   * @param {object} config - { convertToObjectId: true }
   * @returns {Promise<{exists: boolean, message?: string}>}
   */
  static async checkById(model, id, config = {}) {
    const defaults = { convertToObjectId: true };
    const { convertToObjectId } = { ...defaults, ...config };

    try {
      const docId = convertToObjectId ? new Types.ObjectId(id) : id;
      const exists = await model.exists({ _id: docId });
      return { exists, message: exists ? undefined : 'Document not found' };
    } catch (error) {
      return { exists: false, message: 'Invalid ID format' };
    }
  }

  /**
   * Check if all IDs in an array exist in the database
   * @param {Model} model - Mongoose model
   * @param {Array} idsArray - Array of IDs
   * @param {object} config - { convertToObjectId: true }
   * @returns {Promise<{allExist: boolean, missingIds?: Array, message?: string}>}
   */
  static async checkArrayOfIdsExist(model, idsArray, config = {}) {
    const defaults = { convertToObjectId: true };
    const { convertToObjectId } = { ...defaults, ...config };

    try {
      const objectIds = idsArray.map(id => 
        convertToObjectId ? new Types.ObjectId(id) : id
      );
      
      const existingDocs = await model.find({ 
        _id: { $in: objectIds } 
      }).select('_id').lean();

      const existingIds = existingDocs.map(doc => doc._id.toString());
      const missingIds = idsArray.filter(id => 
        !existingIds.includes(convertToObjectId ? new Types.ObjectId(id).toString() : id)
      );

      return {
        allExist: missingIds.length === 0,
        missingIds: missingIds.length > 0 ? missingIds : undefined,
        message: missingIds.length > 0 
          ? `Missing documents with IDs: ${missingIds.join(', ')}` 
          : undefined
      };
    } catch (error) {
      return { allExist: false, message: 'Database check failed' };
    }
  }

  // ========================
  // Query Utilities
  // ========================

  /**
   * Build pagination parameters from query
   * @param {object} queryParams - Request query params
   * @param {object} config - { defaultPage: 1, defaultLimit: 10, maxLimit: 100 }
   * @returns {object} { page, limit, skip }
   */
  static buildPagination(queryParams, config = {}) {
    const defaults = { defaultPage: 1, defaultLimit: 10, maxLimit: 100 };
    const { defaultPage, defaultLimit, maxLimit } = { ...defaults, ...config };

    const page = Math.max(1, parseInt(queryParams.page || defaultPage));
    let limit = parseInt(queryParams.limit || defaultLimit);
    limit = Math.min(limit, maxLimit);

    return {
      page,
      limit,
      skip: (page - 1) * limit
    };
  }

  /**
   * Build filter object from query params
   * @param {object} queryParams - Request query params
   * @param {Array} allowedFields - Whitelist of filterable fields
   * @param {object} config - { exactMatch: false }
   * @returns {object} Filter object
   */
  static buildFilter(queryParams, allowedFields, config = {}) {
    const defaults = { exactMatch: false };
    const { exactMatch } = { ...defaults, ...config };

    const filter = {};
    for (const [key, value] of Object.entries(queryParams)) {
      if (allowedFields.includes(key)) {
        if (exactMatch) {
          filter[key] = value;
        } else {
          filter[key] = { $regex: value, $options: 'i' };
        }
      }
    }
    return filter;
  }

  /**
   * Build sort object from query params
   * @param {object} queryParams - Request query params
   * @param {object} config - { defaultSort: '-createdAt' }
   * @returns {object} Sort object
   */
  static buildSort(queryParams, config = {}) {
    const defaults = { defaultSort: '-createdAt' };
    const { defaultSort } = { ...defaults, ...config };

    if (queryParams.sort) {
      const order = queryParams.order === 'desc' ? -1 : 1;
      return { [queryParams.sort]: order };
    }
    return defaultSort;
  }

  /**
   * Parse search query for multiple fields
   * @param {object} queryParams - Request query params
   * @param {Array} fields - Fields to search in
   * @param {object} config - { caseSensitive: false }
   * @returns {object} MongoDB search query
   */
  static parseSearch(queryParams, fields, config = {}) {
    const defaults = { caseSensitive: false };
    const { caseSensitive } = { ...defaults, ...config };

    const searchTerm = queryParams.search || queryParams.q;
    if (!searchTerm || !fields.length) return {};

    const searchConditions = fields.map(field => ({
      [field]: { 
        $regex: searchTerm, 
        $options: caseSensitive ? '' : 'i' 
      }
    }));

    return searchConditions.length > 1 
      ? { $or: searchConditions } 
      : searchConditions[0];
  }

  // ========================
  // Date Utilities
  // ========================

  /**
   * Check if a value is a valid date
   * @param {any} value - Value to check
   * @returns {boolean} True if valid date
   */
  static isValidDate(value) {
    return !isNaN(Date.parse(value));
  }

  /**
   * Check if a date is in the future
   * @param {Date|string} value - Date to check
   * @returns {boolean} True if future date
   */
  static isFutureDate(value) {
    const date = new Date(value);
    return date > new Date();
  }

  /**
   * Check if a date is in the past
   * @param {Date|string} value - Date to check
   * @returns {boolean} True if past date
   */
  static isPastDate(value) {
    const date = new Date(value);
    return date < new Date();
  }

  /**
   * Check if a date is within a range
   * @param {Date|string} start - Start date
   * @param {Date|string} end - End date
   * @param {Date|string} testDate - Date to test
   * @returns {boolean} True if within range
   */
  static isWithinRange(start, end, testDate) {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const dateToTest = new Date(testDate);
    return dateToTest >= startDate && dateToTest <= endDate;
  }

  // ========================
  // Security Utilities
  // ========================

  /**
   * Generate JWT token
   * @param {object} payload - Token payload
   * @param {string} secret - JWT secret
   * @param {string|number} expiresIn - Expiration time
   * @returns {string} JWT token
   */
  static generateToken(payload, secret, expiresIn = '1h') {
    return jwt.sign(payload, secret, { expiresIn });
  }

  /**
   * Verify JWT token
   * @param {string} token - JWT token
   * @param {string} secret - JWT secret
   * @returns {object|false} Decoded payload or false
   */
  static verifyToken(token, secret) {
    try {
      return jwt.verify(token, secret);
    } catch (error) {
      return false;
    }
  }

  /**
   * Hash a password
   * @param {string} password - Plain text password
   * @returns {Promise<string>} Hashed password
   */
  static async hashPassword(password) {
    return new Promise((resolve, reject) => {
      const salt = crypto.randomBytes(16).toString('hex');
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) reject(err);
        resolve(`${salt}:${derivedKey.toString('hex')}`);
      });
    });
  }

  /**
   * Compare password with hash
   * @param {string} password - Plain text password
   * @param {string} hash - Hashed password
   * @returns {Promise<boolean>} True if match
   */
  static async comparePassword(password, hash) {
    return new Promise((resolve, reject) => {
      const [salt, key] = hash.split(':');
      crypto.scrypt(password, salt, 64, (err, derivedKey) => {
        if (err) reject(err);
        resolve(key === derivedKey.toString('hex'));
      });
    });
  }

  // ========================
  // Sanitization Utilities
  // ========================

  /**
   * Sanitize HTML input
   * @param {string} input - HTML input
   * @param {Array} allowedTags - Allowed HTML tags
   * @returns {string} Sanitized HTML
   */
  static sanitizeHtml(input, allowedTags = []) {
    const options = {
      whiteList: allowedTags.reduce((acc, tag) => ({ ...acc, [tag]: [] }), {}),
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script']
    };
    return xss(input, options);
  }

  /**
   * Strip script tags from input
   * @param {string} input - Input string
   * @returns {string} Sanitized string
   */
  static stripScripts(input) {
    return input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  }

  /**
   * Clean excessive whitespace
   * @param {string} input - Input string
   * @returns {string} Cleaned string
   */
  static cleanWhitespace(input) {
    return input.replace(/\s+/g, ' ').trim();
  }

  /**
   * Sanitize object fields
   * @param {object} obj - Input object
   * @param {object} config - { trimStrings: true, stripHtml: true }
   * @returns {object} Sanitized object
   */
  static sanitizeFields(obj, config = {}) {
    const defaults = { trimStrings: true, stripHtml: true };
    const { trimStrings, stripHtml } = { ...defaults, ...config };

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        let processed = value;
        if (trimStrings) processed = processed.trim();
        if (stripHtml) processed = this.stripScripts(processed);
        sanitized[key] = processed;
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  // ========================
  // String Utilities
  // ========================

  /**
   * Convert string to slug
   * @param {string} str - Input string
   * @returns {string} Slugified string
   */
  static slugify(str) {
    return str
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Generate random string
   * @param {number} length - String length
   * @param {object} config - { numbers: true, letters: true, symbols: false }
   * @returns {string} Random string
   */
  static generateRandomString(length = 16, config = {}) {
    const defaults = { numbers: true, letters: true, symbols: false };
    const { numbers, letters, symbols } = { ...defaults, ...config };

    let chars = '';
    if (letters) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    if (numbers) chars += '0123456789';
    if (symbols) chars += '!@#$%^&*()_+-=[]{}|;\':",./<>?`~';

    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Truncate string with ellipsis
   * @param {string} str - Input string
   * @param {number} length - Max length
   * @param {object} config - { ellipsis: true }
   * @returns {string} Truncated string
   */
  static truncate(str, length, config = {}) {
    const defaults = { ellipsis: true };
    const { ellipsis } = { ...defaults, ...config };

    if (str.length <= length) return str;
    return ellipsis 
      ? `${str.substring(0, length - 3)}...` 
      : str.substring(0, length);
  }

  /**
   * Check if string is valid JSON
   * @param {string} str - Input string
   * @returns {boolean} True if valid JSON
   */
  static isJson(str) {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Capitalize first letter of string
   * @param {string} str - Input string
   * @returns {string} Capitalized string
   */
  static capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }


  //  create static console debug method with color and timestamp and log level
  /**
   * Debugging utility for console logging
   * @param {string} message - Message to log
   * @param {string} level - Log level (info, warn, error)
   * @param {string} color - Color for console output (default: 'white')
   */
  static debug(data, level = 'info', color = 'white') {
    const colors = {
      info: '\x1b[32m', // Green
      warn: '\x1b[33m', // Yellow
      error: '\x1b[31m', // Red
      white: '\x1b[37m' // White
    };
    const reset = '\x1b[0m'; // Reset color

    const timestamp = new Date().toISOString();
    // display start of ??? ============================ and the at the end of the line
    console.log(`Start of debugging message ============================>`);
      console.log(`[${timestamp}] [${level.toUpperCase()}] ${data}${reset}`);
    console.log(`End of debugging message ==============================>`);
  }


  /**
   * Get document by ID from any Mongoose model
   * @param {Model} model - Mongoose model
   * @param {string} id - Document _id
   * @param {object} config - { lean: true, excludeFields: ['password'] }
   * @returns {Promise<object|null>}
   */
  static async getById(model, id, config = {}) {
    const defaults = {
      lean: true,
      excludeFields: ['password', 'resetToken', 'verificationCode','createdAt']
    };
    const { lean, excludeFields } = { ...defaults, ...config };

    try {
      const projection = excludeFields.reduce((acc, field) => {
        acc[field] = 0;
        return acc;
      }, {});

      const query = model.findById(id, projection);
      return lean ? await query.lean() : await query;
    } catch (error) {
      console.error('UtilityEngine.getById error:', error);
      return null;
    }
  }

}