// controllers/emailController.js
import EmailTemplate from '../model/EmailTemplate.js';
import EmailLog from '../model/EmailLog.js';
import User from '../model/User.js';
import sgMail from '@sendgrid/mail';
import dotenv from 'dotenv';

dotenv.config();
sgMail.setApiKey(process.env.SENDGRID_KEY);

// Template management
export const createEmailTemplate = async (req, res) => {
  try {
    const { name, subject, body, variables, category } = req.body;
    
    const newTemplate = new EmailTemplate({
      name, 
      subject, 
      body, 
      variables, 
      category
    });
    
    await newTemplate.save();
    res.status(201).json({ success: true, data: newTemplate });
  } catch (error) {
    console.error('Error creating email template:', error);
    res.status(500).json({ success: false, message: 'Failed to create email template' });
  }
};

export const getAllEmailTemplates = async (req, res) => {
  try {
    const templates = await EmailTemplate.find().sort({ name: 1 });
    res.status(200).json({ success: true, data: templates });
  } catch (error) {
    console.error('Error fetching email templates:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch email templates' });
  }
};

export const getEmailTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await EmailTemplate.findById(id);
    
    if (!template) {
      return res.status(404).json({ success: false, message: 'Email template not found' });
    }
    
    res.status(200).json({ success: true, data: template });
  } catch (error) {
    console.error('Error fetching email template:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch email template' });
  }
};

export const updateEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await EmailTemplate.findByIdAndUpdate(id, req.body, { new: true });
    
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Email template not found' });
    }
    
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating email template:', error);
    res.status(500).json({ success: false, message: 'Failed to update email template' });
  }
};

export const deleteEmailTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    await EmailTemplate.findByIdAndDelete(id);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting email template:', error);
    res.status(500).json({ success: false, message: 'Failed to delete email template' });
  }
};

// Email sending
export const sendSingleEmail = async (req, res) => {
  try {
    const { userId, subject, body, templateId } = req.body;
    
    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    let emailContent = body;
    let emailSubject = subject;
    
    // If using template
    if (templateId) {
      const template = await EmailTemplate.findById(templateId);
      if (!template) {
        return res.status(404).json({ success: false, message: 'Email template not found' });
      }
      
      emailContent = template.body
        .replace('{firstName}', user.firstName || '')
        .replace('{lastName}', user.lastName || '')
        .replace('{email}', user.email || '');
      
      emailSubject = template.subject;
    }
    
    // Send email
    const msg = {
      to: user.email,
      from: process.env.SENDGRID_SENDER,
      subject: emailSubject,
      html: emailContent,
    };
    
    await sgMail.send(msg);
    
    // Log email
    const emailLog = new EmailLog({
      subject: emailSubject,
      body: emailContent,
      recipients: [user.email],
      recipientCount: 1,
      status: 'sent',
      template: templateId || null,
      sender: process.env.SENDGRID_SENDER
    });
    
    await emailLog.save();
    
    res.status(200).json({ success: true, message: 'Email sent successfully' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ success: false, message: 'Failed to send email' });
  }
};

export const sendMassEmail = async (req, res) => {
  try {
    const { userFilter, subject, body, templateId } = req.body;
    
    // Get users based on filter
    let query = {};
    
    if (userFilter === 'active') {
      query.isActive = true;
    } else if (userFilter === 'inactive') {
      query.isActive = false;
    } else if (userFilter === 'members') {
      query.isMember = 'yes';
    } else if (userFilter === 'new') {
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      query.createdAt = { $gte: oneMonthAgo };
    }
    
    const users = await User.find(query).select('email firstName lastName');
    
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'No users found matching the criteria' });
    }
    
    let emailContent = body;
    let emailSubject = subject;
    
    // If using template
    if (templateId) {
      const template = await EmailTemplate.findById(templateId);
      if (!template) {
        return res.status(404).json({ success: false, message: 'Email template not found' });
      }
      emailSubject = template.subject;
    }
    
    // Array to store all recipient emails
    const recipientEmails = [];
    
    // Send emails
    for (const user of users) {
      // If using template, personalize content for each user
      if (templateId) {
        const template = await EmailTemplate.findById(templateId);
        emailContent = template.body
          .replace('{firstName}', user.firstName || '')
          .replace('{lastName}', user.lastName || '')
          .replace('{email}', user.email || '');
      }
      
      const msg = {
        to: user.email,
        from: process.env.SENDGRID_SENDER,
        subject: emailSubject,
        html: emailContent,
      };
      
      await sgMail.send(msg);
      recipientEmails.push(user.email);
    }
    
    // Log mass email
    const emailLog = new EmailLog({
      subject: emailSubject,
      body: emailContent,
      recipients: recipientEmails,
      recipientCount: recipientEmails.length,
      status: 'sent',
      template: templateId || null,
      sender: process.env.SENDGRID_SENDER
    });
    
    await emailLog.save();
    
    res.status(200).json({ 
      success: true, 
      message: `Email sent to ${recipientEmails.length} recipients` 
    });
  } catch (error) {
    console.error('Error sending mass email:', error);
    res.status(500).json({ success: false, message: 'Failed to send mass email' });
  }
};

export const getEmailLogs = async (req, res) => {
  try {
    const logs = await EmailLog.find()
      .sort({ sentAt: -1 })
      .limit(50);
    
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    console.error('Error fetching email logs:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch email logs' });
  }
};

// Email UI controllers
export const getEmailPage = async (req, res) => {
  try {
    const templates = await EmailTemplate.find().sort({ name: 1 });
    const recentLogs = await EmailLog.find().sort({ sentAt: -1 }).limit(10);
    
    res.render('admin/email', {
      title: 'Email Management',
      templates,
      recentLogs,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error rendering email page:', error);
    res.status(500).render('error', { 
      message: 'Error loading email page' 
    });
  }
};