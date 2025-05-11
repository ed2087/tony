export default class ValidationEngine {
    constructor(globalConfig = {}) {
      this.globalConfig = globalConfig;
    }
  
    _mergeConfig(defaults, overrides) {
      return { ...defaults, ...(overrides || {}) };
    }
  
    _success(field, value) {
      return {
        success: true,
        field,
        value,
        message: `${field} is valid`
      };
    }
  
    _fail(field, value, message) {
      return {
        success: false,
        field,
        value,
        message
      };
    }
  
    async validateEmail(res, req, value, config = {}) {
      const defaultConfig = {
        trim: true,
        toLowerCase: true,
        allowEmpty: false,
        allowPlusSign: true
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let email = value;
      if (typeof email !== 'string') return this._fail('email', email, 'Invalid type');
      if (finalConfig.trim) email = email.trim();
      if (finalConfig.toLowerCase) email = email.toLowerCase();
  
      if (!finalConfig.allowEmpty && email === '') {
        return this._fail('email', email, 'Email cannot be empty');
      }
  
      const emailRegex = finalConfig.allowPlusSign 
        ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        : /^[^\s@+]+@[^\s@]+\.[^\s@]+$/;
      
      if (!emailRegex.test(email)) {
        return this._fail('email', email, 'Invalid email format');
      }
  
      return this._success('email', email);
    }
  
    async validateTitle(res, req, value, config = {}) {
      const defaultConfig = {
        minLength: 5,
        maxLength: 100,
        trim: true,
        allowedChars: null // Regex pattern for allowed characters
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let title = value;
      if (typeof title !== 'string') return this._fail('title', title, 'Invalid type');
      if (finalConfig.trim) title = title.trim();
  
      if (title.length < finalConfig.minLength) {
        return this._fail('title', title, `Title must be at least ${finalConfig.minLength} characters`);
      }
  
      if (title.length > finalConfig.maxLength) {
        return this._fail('title', title, `Title must be no more than ${finalConfig.maxLength} characters`);
      }
  
      if (finalConfig.allowedChars && !new RegExp(finalConfig.allowedChars).test(title)) {
        return this._fail('title', title, 'Title contains invalid characters');
      }
  
      return this._success('title', title);
    }
  
    async validateContent(res, req, value, config = {}) {
      const defaultConfig = {
        minLength: 30,
        maxLength: 10000,
        escapeHTML: false,
        allowedTags: [] // Array of allowed HTML tags if any
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let content = value;
      if (typeof content !== 'string') return this._fail('content', content, 'Invalid type');
  
      if (content.length < finalConfig.minLength) {
        return this._fail('content', content, `Content must be at least ${finalConfig.minLength} characters`);
      }
      if (content.length > finalConfig.maxLength) {
        return this._fail('content', content, `Content exceeds ${finalConfig.maxLength} characters`);
      }
  
      return this._success('content', content);
    }
  
    async validateUrl(res, req, value, config = {}) {
      const defaultConfig = {
        requireHttps: false,
        allowedDomains: null, // Array of allowed domains
        allowRelative: false
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let url = value;
      if (typeof url !== 'string') return this._fail('url', url, 'Invalid type');
  
      try {
        const parsed = new URL(url, finalConfig.allowRelative ? 'http://relative' : undefined);
        
        if (finalConfig.requireHttps && parsed.protocol !== 'https:') {
          return this._fail('url', url, 'Only HTTPS URLs allowed');
        }
        
        if (finalConfig.allowedDomains && 
            !finalConfig.allowedDomains.some(domain => parsed.hostname.endsWith(domain))) {
          return this._fail('url', url, 'Domain not allowed');
        }
        
        return this._success('url', url);
      } catch {
        return this._fail('url', url, 'Invalid URL');
      }
    }
  
    async validatePassword(res, req, value, config = {}) {
      const defaultConfig = {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumber: true,
        requireSpecialChar: true,
        allowedSpecialChars: '!@#$%^&*()_+-=[]{}|;\':",./<>?`~'
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      if (typeof value !== 'string') return this._fail('password', value, 'Invalid type');
  
      if (value.length < finalConfig.minLength) {
        return this._fail('password', null, `Password must be at least ${finalConfig.minLength} characters`);
      }
  
      if (finalConfig.requireUppercase && !/[A-Z]/.test(value)) {
        return this._fail('password', null, 'Password must contain at least one uppercase letter');
      }
  
      if (finalConfig.requireLowercase && !/[a-z]/.test(value)) {
        return this._fail('password', null, 'Password must contain at least one lowercase letter');
      }
  
      if (finalConfig.requireNumber && !/[0-9]/.test(value)) {
        return this._fail('password', null, 'Password must contain at least one number');
      }
  
      if (finalConfig.requireSpecialChar && 
          !new RegExp(`[${finalConfig.allowedSpecialChars.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]`).test(value)) {
        return this._fail('password', null, 'Password must contain at least one special character');
      }
  
      return this._success('password', null);
    }
  
    async validateMatch(res, req, value, comparisonValue, config = {}) {
      const defaultConfig = {
        caseSensitive: false,
        trim: true
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let val1 = value;
      let val2 = comparisonValue;
  
      if (finalConfig.trim && typeof val1 === 'string') val1 = val1.trim();
      if (finalConfig.trim && typeof val2 === 'string') val2 = val2.trim();
  
      if (!finalConfig.caseSensitive && typeof val1 === 'string' && typeof val2 === 'string') {
        val1 = val1.toLowerCase();
        val2 = val2.toLowerCase();
      }
  
      if (val1 !== val2) {
        return this._fail('match', value, 'Values do not match');
      }
  
      return this._success('match', value);
    }
  
    async validateNumber(res, req, value, config = {}) {
      const defaultConfig = {
        min: -Infinity,
        max: Infinity,
        integerOnly: false,
        allowString: false
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let num = value;
  
      if (typeof num === 'string' && finalConfig.allowString) {
        num = parseFloat(num);
        if (isNaN(num)) {
          return this._fail('number', value, 'Invalid number format');
        }
      }
  
      if (typeof num !== 'number' || isNaN(num)) {
        return this._fail('number', value, 'Invalid number');
      }
  
      if (finalConfig.integerOnly && !Number.isInteger(num)) {
        return this._fail('number', value, 'Must be an integer');
      }
  
      if (num < finalConfig.min) {
        return this._fail('number', value, `Number must be at least ${finalConfig.min}`);
      }
  
      if (num > finalConfig.max) {
        return this._fail('number', value, `Number must be no more than ${finalConfig.max}`);
      }
  
      return this._success('number', num);
    }
  
    async validateUsername(res, req, value, config = {}) {
      const defaultConfig = {
        minLength: 3,
        maxLength: 30,
        allowSpecialChars: false,
        allowedSpecialChars: '._-',
        trim: true
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      let username = value;
      if (typeof username !== 'string') return this._fail('username', username, 'Invalid type');
      if (finalConfig.trim) username = username.trim();
  
      if (username.length < finalConfig.minLength) {
        return this._fail('username', username, `Username must be at least ${finalConfig.minLength} characters`);
      }
  
      if (username.length > finalConfig.maxLength) {
        return this._fail('username', username, `Username must be no more than ${finalConfig.maxLength} characters`);
      }
  
      const specialCharsRegex = finalConfig.allowSpecialChars
        ? new RegExp(`[^a-zA-Z0-9${finalConfig.allowedSpecialChars.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]`)
        : /[^a-zA-Z0-9]/;
  
      if (specialCharsRegex.test(username)) {
        return this._fail('username', username, 'Username contains invalid characters');
      }
  
      return this._success('username', username);
    }
  
    async validateExistsInDb(res, req, model, field, value, config = {}) {
      const defaultConfig = {
        caseSensitive: false,
        trim: true
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      try {
        let query = {};
        let searchValue = value;
  
        if (finalConfig.trim && typeof searchValue === 'string') {
          searchValue = searchValue.trim();
        }
  
        if (!finalConfig.caseSensitive && typeof searchValue === 'string') {
          query[field] = { $regex: new RegExp(`^${searchValue}$`, 'i') };
        } else {
          query[field] = searchValue;
        }
  
        const exists = await model.exists(query);
        if (!exists) {
          return this._fail(field, value, `${field} does not exist`);
        }
        return this._success(field, value);
      } catch (error) {
        return this._fail(field, value, 'Database validation failed');
      }
    }
  
    async validateUniqueInDb(res, req, model, field, value, config = {}) {
      const defaultConfig = {
        caseSensitive: false,
        trim: true,
        excludeId: null // For updates, exclude current document
      };
      const finalConfig = this._mergeConfig(defaultConfig, config);
  
      try {
        let query = {};
        let searchValue = value;
  
        if (finalConfig.trim && typeof searchValue === 'string') {
          searchValue = searchValue.trim();
        }
  
        if (!finalConfig.caseSensitive && typeof searchValue === 'string') {
          query[field] = { $regex: new RegExp(`^${searchValue}$`, 'i') };
        } else {
          query[field] = searchValue;
        }
  
        if (finalConfig.excludeId) {
          query._id = { $ne: finalConfig.excludeId };
        }
  
        const exists = await model.exists(query);
        if (exists) {
          return this._fail(field, value, `${field} already exists`);
        }
        return this._success(field, value);
      } catch (error) {
        return this._fail(field, value, 'Database validation failed');
      }
    }
  }