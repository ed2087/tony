// utils/EmailEngine.js
import sgMail from '@sendgrid/mail';
import EmailTemplate from '../models/EmailTemplate.js';
import EmailLog from '../models/EmailLog.js';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();
sgMail.setApiKey(process.env.SENDGRID_KEY);

export default class EmailEngine {
  constructor() {
    this.sender = process.env.SENDGRID_SENDER;
  }

  /**
   * Send email to a single recipient
   * @param {Object} options - Email options
   * @param {String} options.to - Recipient email
   * @param {String} options.subject - Email subject
   * @param {String} options.body - Email body (HTML)
   * @param {String} options.templateId - Optional template ID
   * @param {Object} options.variables - Template variables
   * @returns {Promise<Object>} - Result of the operation
   */
  async sendSingleEmail(options) {
    try {
      const { to, subject, body, templateId, variables = {} } = options;
      
      let emailContent = body;
      let emailSubject = subject;
      
      // Use template if provided
      if (templateId) {
        const template = await EmailTemplate.findById(templateId);
        if (!template) {
          throw new Error('Email template not found');
        }
        
        // Process template with variables
        emailContent = this._processTemplateVariables(template.body, variables);
        emailSubject = this._processTemplateVariables(template.subject, variables);
      }
      
      // Send email via SendGrid
      const msg = {
        to,
        from: this.sender,
        subject: emailSubject,
        html: emailContent,
      };
      
      await sgMail.send(msg);
      
      // Log the email
      const emailLog = new EmailLog({
        subject: emailSubject,
        body: emailContent,
        recipients: [to],
        recipientCount: 1,
        status: 'sent',
        template: templateId || null,
        sender: this.sender
      });
      
      await emailLog.save();
      
      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      console.error('EmailEngine: Error sending single email:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Send email to multiple recipients
   * @param {Object} options - Email options
   * @param {String|Array} options.to - Recipients (email or array of emails)
   * @param {String} options.subject - Email subject
   * @param {String} options.body - Email body (HTML)
   * @param {String} options.templateId - Optional template ID
   * @param {Boolean} options.personalize - Whether to personalize emails
   * @returns {Promise<Object>} - Result of the operation
   */
  async sendMassEmail(options) {
    try {
      const { to, subject, body, templateId, personalize = false } = options;
      
      // Convert 'to' to array if string
      const recipients = Array.isArray(to) ? to : [to];
      
      if (recipients.length === 0) {
        throw new Error('No recipients specified');
      }
      
      // Get template if provided
      let template = null;
      if (templateId) {
        template = await EmailTemplate.findById(templateId);
        if (!template) {
          throw new Error('Email template not found');
        }
      }
      
      // Track successful sends
      let successCount = 0;
      const failedRecipients = [];
      
      // Send to each recipient individually
      for (const recipient of recipients) {
        try {
          let emailContent = body;
          let emailSubject = subject;
          
          // If personalizing with template
          if (personalize && template) {
            // Get user info if available
            const user = await User.findOne({ email: recipient });
            
            if (user) {
              // Create variables object with user data
              const variables = {
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                email: user.email || ''
              };
              
              // Process template with variables
              emailContent = this._processTemplateVariables(template.body, variables);
              emailSubject = this._processTemplateVariables(template.subject, variables);
            } else {
              // Use template without personalization
              emailContent = template.body;
              emailSubject = template.subject;
            }
          } else if (template) {
            // Use template without personalization
            emailContent = template.body;
            emailSubject = template.subject;
          }
          
          // Send email via SendGrid
          const msg = {
            to: recipient,
            from: this.sender,
            subject: emailSubject,
            html: emailContent,
          };
          
          await sgMail.send(msg);
          successCount++;
        } catch (error) {
          console.error(`EmailEngine: Error sending to ${recipient}:`, error);
          failedRecipients.push(recipient);
        }
      }
      
      // Determine overall status
      let status = 'sent';
      if (successCount === 0) {
        status = 'failed';
      } else if (failedRecipients.length > 0) {
        status = 'partial';
      }
      
      // Log the mass email
      const emailLog = new EmailLog({
        subject,
        body,
        recipients,
        recipientCount: recipients.length,
        status,
        template: templateId || null,
        sender: this.sender
      });
      
      await emailLog.save();
      
      return { 
        success: successCount > 0, 
        message: `Email sent to ${successCount} of ${recipients.length} recipients`,
        failedRecipients
      };
    } catch (error) {
      console.error('EmailEngine: Error sending mass email:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Send email based on user filter
   * @param {Object} options - Email options
   * @param {String} options.filter - User filter (all, active, inactive, members, new)
   * @param {String} options.subject - Email subject
   * @param {String} options.body - Email body (HTML)
   * @param {String} options.templateId - Optional template ID
   * @param {Boolean} options.personalize - Whether to personalize emails
   * @returns {Promise<Object>} - Result of the operation
   */
  async sendFilteredEmail(options) {
    try {
      const { filter, subject, body, templateId, personalize = false } = options;
      
      // Build query based on filter
      let query = {};
      
      if (filter === 'active') {
        query.isActive = true;
      } else if (filter === 'inactive') {
        query.isActive = false;
      } else if (filter === 'members') {
        query.isMember = 'yes';
      } else if (filter === 'new') {
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
        query.createdAt = { $gte: oneMonthAgo };
      }
      
      // Get matching users
      const users = await User.find(query).select('email');
      
      if (users.length === 0) {
        throw new Error('No users match the selected filter');
      }
      
      // Extract emails
      const emails = users.map(user => user.email);
      
      // Send mass email
      return await this.sendMassEmail({
        to: emails,
        subject,
        body,
        templateId,
        personalize
      });
    } catch (error) {
      console.error('EmailEngine: Error sending filtered email:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Process template variables
   * @param {String} content - Template content
   * @param {Object} variables - Variables to replace
   * @returns {String} - Processed content
   * @private
   */
  _processTemplateVariables(content, variables) {
    let processed = content;
    
    // Replace each variable
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{${key}}`, 'g');
      processed = processed.replace(regex, value);
    }
    
    return processed;
  }
  
  /**
   * Get recent email logs
   * @param {Number} limit - Number of logs to retrieve
   * @returns {Promise<Array>} - Array of email logs
   */
  async getRecentLogs(limit = 50) {
    try {
      return await EmailLog.find()
        .sort({ sentAt: -1 })
        .limit(limit);
    } catch (error) {
      console.error('EmailEngine: Error fetching email logs:', error);
      return [];
    }
  }
  
  /**
   * Create email template
   * @param {Object} template - Template data
   * @returns {Promise<Object>} - Created template
   */
  async createTemplate(template) {
    try {
      const newTemplate = new EmailTemplate(template);
      await newTemplate.save();
      return { success: true, data: newTemplate };
    } catch (error) {
      console.error('EmailEngine: Error creating template:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Get all email templates
   * @returns {Promise<Array>} - Array of templates
   */
  async getAllTemplates() {
    try {
      return await EmailTemplate.find().sort({ name: 1 });
    } catch (error) {
      console.error('EmailEngine: Error fetching templates:', error);
      return [];
    }
  }
}