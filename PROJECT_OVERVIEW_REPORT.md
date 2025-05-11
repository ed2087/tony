# Project Summary

## Project Overview

- **Total Files:** 89
- **Total Lines:** 27,758
- **Total Size:** 0.86 MB

## Files by Extension

| Extension | Count | Lines | Size |
|-----------|-------|-------|------|
| .js | 54 | 13,592 | 455.43 KB |
| .ejs | 19 | 3,536 | 151.68 KB |
| .css | 12 | 5,574 | 121.60 KB |
| .json | 2 | 2,464 | 87.33 KB |
| .md | 2 | 2,592 | 61.33 KB |

## Dependencies

- @sendgrid/mail
- bcrypt
- cookie-parser
- dotenv
- ejs
- express
- jsonwebtoken
- marked
- mongoose
- nodemon
- tony
- xss

## File Details

## Route Files

### routes\adminRoutes.js
**Lines:** 96 | **Size:** 2.73 KB | **Modified:** 2025-05-07

```js
// routes/adminRoutes.js - Fixed version

import express from 'express';
import {
  getAdminCmsPage,

  // Announcements
  createAnnouncement,
```

### routes\announcementsRoutes.js
**Lines:** 17 | **Size:** 0.37 KB | **Modified:** 2025-05-07

```js
// routes/announcementsRoutes.js
import express from 'express';
import {
  getAnnouncementsPage,
  getAnnouncementPage
} from '../controllers/announcementsController.js';

const router = express.Router();
```

### routes\authRoutes.js
**Lines:** 23 | **Size:** 0.47 KB | **Modified:** 2025-04-30

```js
// routes/authRoutes.js
import express from 'express';
import {
  signup,
  login,
  handleSignup,
  handleLogin,
  handleLogout
```

### routes\commentRoutes.js
**Lines:** 38 | **Size:** 1.13 KB | **Modified:** 2025-05-09

```js
// routes/commentRoutes.js
import express from 'express';
import { 
  createComment, 
  getCommentsByContent, 
  likeComment, 
  approveComment,
  deleteComment,
```

### routes\emailRoutes.js
**Lines:** 35 | **Size:** 1.01 KB | **Modified:** 2025-05-07

```js
// routes/emailRoutes.js
import express from 'express';
import {
  createEmailTemplate,
  getAllEmailTemplates,
  getEmailTemplateById,
  updateEmailTemplate,
  deleteEmailTemplate,
```

### routes\eventsRoutes.js
**Lines:** 16 | **Size:** 0.33 KB | **Modified:** 2025-05-10

```js
// routes/eventsRoutes.js
import express from 'express';
import {
  getEventsPage,
  getEventPage
} from '../controllers/eventsController.js';

const router = express.Router();
```

### routes\homeRoutes.js
**Lines:** 11 | **Size:** 0.18 KB | **Modified:** 2025-04-29

```js
import express from 'express';

import { home } from '../controllers/home_controller.js';

const router = express.Router();

router.get('/', home);

```

### routes\reflectionsRoutes.js
**Lines:** 17 | **Size:** 0.36 KB | **Modified:** 2025-05-08

```js
// routes/reflectionsRoutes.js
import express from 'express';
import {
  getReflectionsPage,
  getReflectionPage
} from '../controllers/reflectionsController.js';

const router = express.Router();
```

### routes\testimonialsRoutes.js
**Lines:** 17 | **Size:** 0.41 KB | **Modified:** 2025-05-08

```js
// routes/testimonialsRoutes.js
import express from 'express';
import {
  getTestimonialsPage,
  getTestimonialPage
} from '../controllers/admin_controller.js'; // controller logic is in admin_controller.js

const router = express.Router();
```

### PROJECT_OVERVIEW_REPORT.md
**Lines:** 1296 | **Size:** 30.67 KB | **Modified:** 2025-05-11

```md
# Project Summary

## Project Overview

- **Total Files:** 89
- **Total Lines:** 27,758
- **Total Size:** 0.86 MB

```

### PROJECT_STRUCTURE_REPORT.md
**Lines:** 1296 | **Size:** 30.67 KB | **Modified:** 2025-05-11

```md
# Project Summary

## Project Overview

- **Total Files:** 89
- **Total Lines:** 27,758
- **Total Size:** 0.86 MB

```

## Model Files

### model\Announcement.js
**Lines:** 42 | **Size:** 0.68 KB | **Modified:** 2025-05-11

```js
import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    maxlength: 120
  },
```

### model\Comment.js
**Lines:** 41 | **Size:** 0.83 KB | **Modified:** 2025-05-07

```js
// model/Comment.js
import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
```

### model\EmailLog.js
**Lines:** 45 | **Size:** 0.80 KB | **Modified:** 2025-05-11

```js
// models/EmailLog.js
import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true
  },
```

### model\EmailTemplate.js
**Lines:** 35 | **Size:** 0.66 KB | **Modified:** 2025-05-07

```js
// models/EmailTemplate.js
import mongoose from 'mongoose';

const emailTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
```

### model\Event.js
**Lines:** 60 | **Size:** 0.99 KB | **Modified:** 2025-05-07

```js
// models/Event.js - Updated
import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    maxlength: 150
```

### model\Reflection.js
**Lines:** 60 | **Size:** 1.11 KB | **Modified:** 2025-05-11

```js
// models/Reflection.js - Updated
import mongoose from 'mongoose';

const reflectionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    maxlength: 200
```

### model\Testimonial.js
**Lines:** 50 | **Size:** 0.84 KB | **Modified:** 2025-05-11

```js
// model/Testimonial.js
import mongoose from 'mongoose';

const testimonialSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
```

### model\User.js
**Lines:** 52 | **Size:** 1.28 KB | **Modified:** 2025-04-30

```js
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  // Basic auth
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },

  // Personal info
```

## Middleware Files

### public\CSS\announcements.css
**Lines:** 430 | **Size:** 9.25 KB | **Modified:** 2025-05-08

```css
/* ============================================= */
/* ANNOUNCEMENTS CSS */
/* ============================================= */

/* Hero Section */
.announcements-hero {
    background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%);
    color: white;
```

### public\CSS\events.css
**Lines:** 831 | **Size:** 16.77 KB | **Modified:** 2025-05-07

```css
/* ============================================= */
/* EVENTS CSS */
/* ============================================= */

/* Hero Section */
.events-hero {
    background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%);
    color: white;
```

### public\CSS\reflections.css
**Lines:** 538 | **Size:** 11.20 KB | **Modified:** 2025-05-08

```css
/* ============================================= */
/* REFLECTIONS CSS */
/* ============================================= */

/* Hero Section */
.reflection-hero {
    background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%);
    color: white;
```

### public\CSS\testimonials.css
**Lines:** 451 | **Size:** 9.19 KB | **Modified:** 2025-05-08

```css
/* ============================================= */
/* TESTIMONIALS CSS */
/* ============================================= */

/* Hero Section */
.testimonials-hero {
    background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%);
    color: white;
```

### views\announcements\index.ejs
**Lines:** 161 | **Size:** 8.69 KB | **Modified:** 2025-05-07

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/announcements.css">
</head>
<body>
    <!-- Header include -->
    <%- include('../includes/header') %>
    
    <!-- ============================================= -->
```

### views\auth\login.ejs
**Lines:** 62 | **Size:** 2.32 KB | **Modified:** 2025-05-09

```ejs
    <%- include('../includes/head') %>
    <link rel="stylesheet" href="/CSS/auth.css">
</head>
<body>

    <!-- Header include -->
    <%- include('../includes/header') %>

```

### views\auth\register.ejs
**Lines:** 97 | **Size:** 3.93 KB | **Modified:** 2025-05-09

```ejs
    <%- include('../includes/head') %>
    <link rel="stylesheet" href="/CSS/auth.css">
</head>
<body>

    <!-- Header include -->
    <%- include('../includes/header') %>

```

### views\auth\reset.ejs
**Lines:** 59 | **Size:** 1.99 KB | **Modified:** 2025-04-29

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/auth.css">
</head>
<body>

  <!-- Header include -->
  <%- include('../includes/header') %>

```

### views\events\index.ejs
**Lines:** 317 | **Size:** 16.49 KB | **Modified:** 2025-05-07

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/events.css">
</head>
<body>
    <!-- Header include -->
    <%- include('../includes/header') %>
    
    <!-- ============================================= -->
```

### views\reflections\index.ejs
**Lines:** 200 | **Size:** 9.55 KB | **Modified:** 2025-05-07

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/reflections.css">
</head>
<body>
    <!-- Header include -->
    <%- include('../includes/header') %>
    
    <!-- ============================================= -->
```

### views\testimonials\index.ejs
**Lines:** 144 | **Size:** 7.23 KB | **Modified:** 2025-05-07

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/testimonials.css">
</head>
<body>
    <!-- Header include -->
    <%- include('../includes/header') %>
    
    <!-- ============================================= -->
```

### app.js
**Lines:** 212 | **Size:** 6.45 KB | **Modified:** 2025-05-09

```js
// Core modules
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';

// Conditionally load environment variables
```

### controllers\auth_controller.js
**Lines:** 84 | **Size:** 2.51 KB | **Modified:** 2025-05-09

```js
// controllers/auth_controller.js

import AuthEngine from '../utils/AuthEngine.js';
import User from '../model/User.js';
import jwtConfig from '../utils/jwtConfig.js';
import dotenv from 'dotenv';
dotenv.config();

```

### controllers\commentController.js
**Lines:** 136 | **Size:** 4.16 KB | **Modified:** 2025-05-09

```js
// controllers/commentController.js
import Comment from '../model/Comment.js';
import User from '../model/User.js';
import UtilityEngine from '../utils/UtilityEngine.js';

export const createComment = async (req, res) => {
  try {
    const { contentType, contentId, body } = req.body;
```

### controllers\home_controller.js
**Lines:** 32 | **Size:** 1.06 KB | **Modified:** 2025-05-09

```js
import Announcement from '../model/Announcement.js';
import Reflection from '../model/Reflection.js';
import Event from '../model/Event.js';
import Testimonial from '../model/Testimonial.js';

export const home = async (req, res) => {
  try {
    const [announcements, reflections, events, testimonials] = await Promise.all([
```

### middlewares\authMiddleware.js
**Lines:** 111 | **Size:** 3.62 KB | **Modified:** 2025-05-09

```js
// middlewares/authMiddleware.js - Updated with centralized JWT config

import AuthEngine from '../utils/AuthEngine.js';
import User from '../model/User.js';
import jwt from 'jsonwebtoken';
import jwtConfig from '../utils/jwtConfig.js';

// Create a single AuthEngine instance for all middleware
```

### utils\AuthEngine.js
**Lines:** 135 | **Size:** 4.41 KB | **Modified:** 2025-05-09

```js
// utils/AuthEngine.js - Updated with centralized JWT config

import ValidationEngine from './ValidationEngine.js';
import UtilityEngine from './UtilityEngine.js';
import jwt from 'jsonwebtoken';
import jwtConfig from './jwtConfig.js';

export default class AuthEngine {
```

### utils\ValidationEngine.js
**Lines:** 334 | **Size:** 11.10 KB | **Modified:** 2025-04-29

```js
export default class ValidationEngine {
    constructor(globalConfig = {}) {
      this.globalConfig = globalConfig;
    }
  
    _mergeConfig(defaults, overrides) {
      return { ...defaults, ...(overrides || {}) };
    }
```

## View Files

### views\admin\cms.ejs
**Lines:** 843 | **Size:** 34.58 KB | **Modified:** 2025-05-11

```ejs
<!-- views/admin/email.ejs -->
<%- include('../includes/head') %>
<link rel="stylesheet" href="../CSS/cms-enhanced.css">

<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">

<link rel="stylesheet" href="https://unpkg.com/easymde/dist/easymde.min.css">
<script src="https://unpkg.com/easymde/dist/easymde.min.js"></script>
```

### views\admin\email.ejs
**Lines:** 215 | **Size:** 10.35 KB | **Modified:** 2025-05-07

```ejs
<!-- views/admin/email.ejs -->
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/cms.css">
</head>
<body>
    <!-- Navigation -->
    <nav>
        <button data-section="dashboard">Dashboard</button>
```

### views\includes\comments.ejs
**Lines:** 253 | **Size:** 7.80 KB | **Modified:** 2025-05-07

```ejs
<!-- views/includes/comments.ejs -->
<div class="comments-section">
    <h3>Comentarios (<span id="comments-count">0</span>)</h3>
    
    <% if (user) { %>
    <!-- Comment Form -->
    <div class="comment-form-container">
        <form id="comment-form">
```

### controllers\admin_controller.js
**Lines:** 804 | **Size:** 26.02 KB | **Modified:** 2025-05-08

```js
// admin_controller.js - Patched version
// This file contains the controller functions for the admin routes

import Announcement from '../model/Announcement.js';
import Comment from '../model/Comment.js';
import Event from '../model/Event.js';
import Reflection from '../model/Reflection.js';
import Testimonial from '../model/Testimonial.js';
```

### controllers\announcementsController.js
**Lines:** 177 | **Size:** 5.51 KB | **Modified:** 2025-05-10

```js
// controllers/announcementsController.js
import Announcement from '../model/Announcement.js';
import UtilityEngine from '../utils/UtilityEngine.js';
// Import marked for Markdown processing
import { marked } from 'marked'; // You'll need to install this: npm install marked

// Configure marked options for better rendering
marked.setOptions({
```

### controllers\emailController.js
**Lines:** 260 | **Size:** 7.82 KB | **Modified:** 2025-05-07

```js
// controllers/emailController.js
import EmailTemplate from '../model/EmailTemplate.js';
import EmailLog from '../model/EmailLog.js';
import User from '../model/User.js';
import sgMail from '@sendgrid/mail';
import dotenv from 'dotenv';

dotenv.config();
```

### controllers\eventsController.js
**Lines:** 179 | **Size:** 5.86 KB | **Modified:** 2025-05-10

```js
// controllers/eventsController.js
import Event from '../model/Event.js';
import UtilityEngine from '../utils/UtilityEngine.js';
import { marked } from 'marked'; // Add this import

// Configure marked options
marked.setOptions({
  breaks: true,      // Convert line breaks to <br>
```

### controllers\reflectionsController.js
**Lines:** 131 | **Size:** 3.80 KB | **Modified:** 2025-05-08

```js
// controllers/reflectionsController.js
import Reflection from '../model/Reflection.js';
import UtilityEngine from '../utils/UtilityEngine.js';
import { marked } from 'marked';

// Display all published reflections with pagination and filters
export const getReflectionsPage = async (req, res) => {
  console.log("reflexion-page");
```

### devhelper\projectSummary.js
**Lines:** 2285 | **Size:** 74.95 KB | **Modified:** 2025-05-08

```js
// projectSummaryHelper.js - Complete Project Analysis Engine
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { exec } from 'child_process';
import { promisify } from 'util';
```

### devhelper\projectSummaryHelper.js
**Lines:** 558 | **Size:** 16.62 KB | **Modified:** 2025-05-08

```js
/**
 * GlobalAwareness - Advanced Project Scanner 
 * Detects and analyzes all files in a project with detailed reporting options PROJECT_SUMMARY
 */

import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
```

## Utility Files

### views\announcements\show.ejs
**Lines:** 150 | **Size:** 6.67 KB | **Modified:** 2025-05-10

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/announcements.css">
<style>
  .markdown-content h1 { font-size: 1.8em; margin-bottom: 0.5em; }
  .markdown-content h2 { font-size: 1.5em; margin-bottom: 0.5em; }
  .markdown-content h3 { font-size: 1.3em; margin-bottom: 0.5em; }
  .markdown-content p { margin-bottom: 1em; }
  .markdown-content ul, .markdown-content ol { 
```

### views\error.ejs
**Lines:** 99 | **Size:** 2.20 KB | **Modified:** 2025-05-09

```ejs
<%- include('./includes/head') %>
<link rel="stylesheet" href="/CSS/root.css">
<style>
  .error-container {
    max-width: 800px;
    margin: 4rem auto;
    padding: 2rem;
    border-radius: 8px;
```

### views\events\show.ejs
**Lines:** 269 | **Size:** 12.20 KB | **Modified:** 2025-05-10

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/events.css">
<!-- Add CSS for Markdown styling -->
<style>
  .markdown-content h1 { font-size: 1.8em; margin-bottom: 0.5em; }
  .markdown-content h2 { font-size: 1.5em; margin-bottom: 0.5em; }
  .markdown-content h3 { font-size: 1.3em; margin-bottom: 0.5em; }
  .markdown-content p { margin-bottom: 1em; }
```

### views\home.ejs
**Lines:** 205 | **Size:** 6.88 KB | **Modified:** 2025-05-09

```ejs
<%- include('./includes/head') %>
<link rel="stylesheet" href="/css/home.css">

<style>
  .reflection-excerpt {
    min-height: 90px;
    display: block;
  }
```

### views\includes\footer.ejs
**Lines:** 42 | **Size:** 2.24 KB | **Modified:** 2025-04-29

```ejs
    <!-- ============================================= -->
    <!-- FOOTER -->
    <!-- ============================================= -->
    <footer class="footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-col">
                    <div class="footer-logo">Emas</div>
```

### views\includes\head.ejs
**Lines:** 13 | **Size:** 0.72 KB | **Modified:** 2025-05-10

```ejs
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Emas Carolina - Un espacio para caminar con Cristo y con los hermanos. Encuentro, Conversin, Comunidad.">
    <title>Emas Carolina - Comunidad Catlica</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
```

### views\includes\header.ejs
**Lines:** 56 | **Size:** 2.32 KB | **Modified:** 2025-05-10

```ejs
<!-- ============================================= -->
<!-- HEADER COMPONENT -->
<!-- ============================================= -->
<header class="header">
    <div class="header-container container">
      <a href="/" class="logo">Emas</a>
      
      <!-- Desktop Navigation -->
```

### views\reflections\show.ejs
**Lines:** 164 | **Size:** 6.93 KB | **Modified:** 2025-05-10

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/reflections.css">
<!-- Add CSS for Markdown styling -->
<style>
  .markdown-content h1 { font-size: 1.8em; margin-bottom: 0.5em; }
  .markdown-content h2 { font-size: 1.5em; margin-bottom: 0.5em; }
  .markdown-content h3 { font-size: 1.3em; margin-bottom: 0.5em; }
  .markdown-content p { margin-bottom: 1em; }
```

### views\testimonials\show.ejs
**Lines:** 187 | **Size:** 8.58 KB | **Modified:** 2025-05-10

```ejs
<%- include('../includes/head') %>
<link rel="stylesheet" href="/CSS/testimonials.css">
<!-- Add CSS for Markdown styling -->
<style>
  .markdown-content h1 { font-size: 1.8em; margin-bottom: 0.5em; }
  .markdown-content h2 { font-size: 1.5em; margin-bottom: 0.5em; }
  .markdown-content h3 { font-size: 1.3em; margin-bottom: 0.5em; }
  .markdown-content p { margin-bottom: 1em; }
```

### utils\CMSEngine.js
**Lines:** 84 | **Size:** 2.79 KB | **Modified:** 2025-04-30

```js
// CMSEngine.js
// This engine handles CREATE, UPDATE, DELETE operations for Announcements, Reflections, Events

import Announcement from '../models/Announcement.js';
import Reflection from '../models/Reflection.js';
import Event from '../models/Event.js';

import UtilityEngine from './UtilityEngine.js';
```

### utils\ContentEngine.js
**Lines:** 106 | **Size:** 2.81 KB | **Modified:** 2025-04-30

```js
// ContentEngine.js
// This engine handles READ-ONLY data fetching for announcements, reflections, events
// It is meant to serve both public pages and admin dashboards

import Announcement from '../models/Announcement.js';
import Reflection from '../models/Reflection.js';
import Event from '../models/Event.js';

```

### utils\EmailEngine.js
**Lines:** 306 | **Size:** 9.45 KB | **Modified:** 2025-05-07

```js
// utils/EmailEngine.js
import sgMail from '@sendgrid/mail';
import EmailTemplate from '../models/EmailTemplate.js';
import EmailLog from '../models/EmailLog.js';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();
```

### utils\jwtConfig.js
**Lines:** 24 | **Size:** 0.73 KB | **Modified:** 2025-05-09

```js
// Create this file: utils/jwtConfig.js
// This will be our central place for JWT configuration

import dotenv from 'dotenv';
dotenv.config();

// Ensure consistent JWT secret across the application
const JWT_SECRET = (process.env.JWT_SECRET || 'defaultsecret').trim();
```

### utils\jwtHelper.js
**Lines:** 15 | **Size:** 0.35 KB | **Modified:** 2025-04-29

```js
// // utils/jwtHelper.js
// import jwt from 'jsonwebtoken';

// export function signToken(payload, secret, expiresIn = '7d') {
//   return jwt.sign(payload, secret, { expiresIn });
// }

// export function verifyToken(token, secret) {
```

### utils\passwordHelper.js
**Lines:** 11 | **Size:** 0.29 KB | **Modified:** 2025-04-29

```js
// // utils/passwordHelper.js
// import bcrypt from 'bcrypt';

// export async function hashPassword(password) {
//   return await bcrypt.hash(password, 10);
// }

// export async function comparePasswords(password, hashed) {
```

### utils\UtilityEngine.js
**Lines:** 541 | **Size:** 16.50 KB | **Modified:** 2025-05-07

```js
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import xss from 'xss';
import { Types } from 'mongoose';
// in controllers/reflectionsController.js

export default class UtilityEngine {
```

### package-lock.json
**Lines:** 2436 | **Size:** 86.77 KB | **Modified:** 2025-05-11

```json
{
  "name": "tony",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "tony",
```

### package.json
**Lines:** 28 | **Size:** 0.55 KB | **Modified:** 2025-05-07

```json
{
  "name": "tony",
  "version": "1.0.0",
  "main": "app.js",
  "type": "module",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
```

## Style Files

### public\CSS\auth.css
**Lines:** 99 | **Size:** 2.32 KB | **Modified:** 2025-04-29

```css
/* ============================================= */
/* AUTH PAGES BASE STYLES (Login/Register) */
/* ============================================= */

/* Container for login and register pages */
.auth-container {
    max-width: 400px;
    margin: 11em auto;
```

### public\CSS\cms-enhanced.css
**Lines:** 1879 | **Size:** 40.59 KB | **Modified:** 2025-05-10

```css
/* ============================================= */
/* CMS ENHANCED STYLES - MODERNIZED MOBILE-FIRST */
/* ============================================= */

/* ----------------------------------------------
   TABLE OF CONTENTS:
   
   1. Variables & Reset
```

### public\CSS\cms.css
**Lines:** 287 | **Size:** 5.25 KB | **Modified:** 2025-04-30

```css
:root {
    --primary: #3e5aa6;
    --accent: #fcb900;
    --light: #f9f9f9;
    --dark: #1a1a1a;
    --danger: #e63946;
    --success: #2a9d8f;
    --border-radius: 8px;
```

### public\CSS\comments.css
**Lines:** 140 | **Size:** 2.55 KB | **Modified:** 2025-05-07

```css
/* public/CSS/comments.css */
.comments-section {
    margin-top: 3rem;
    padding-top: 2rem;
    border-top: 1px solid rgba(0,0,0,0.1);
}

.comments-section h3 {
```

### public\CSS\footer.css
**Lines:** 88 | **Size:** 2.42 KB | **Modified:** 2025-04-29

```css
/* ============================================= */
        /* FOOTER */
        /* ============================================= */
        
        /** 
         * Footer with logo, links, and copyright
         */
         .footer {
```

### public\CSS\home.css
**Lines:** 422 | **Size:** 11.98 KB | **Modified:** 2025-04-29

```css
        /* ============================================= */
        /* ANNOUNCEMENTS SECTION */
        /* ============================================= */
        
        /** 
         * Announcements section with urgency badges and cards
         */
        .announcements {
```

### public\CSS\nav.css
**Lines:** 201 | **Size:** 5.63 KB | **Modified:** 2025-04-29

```css
/* ============================================= */
        /* HEADER COMPONENT - Sticky, Responsive */
        /* ============================================= */
        
        /** 
         * Main header styles - sticky positioning
         */
         .header {
```

### public\CSS\root.css
**Lines:** 208 | **Size:** 4.45 KB | **Modified:** 2025-04-29

```css

/* ============================================= */
/* GLOBAL STYLES & DESIGN SYSTEM */
/* ============================================= */

/** 
    * Root variables for the Emas design system
    * Colors inspired by spiritual themes - blues, whites, soft accents
```

## Client-script Files

### public\JS\cms-enhanced.js
**Lines:** 2539 | **Size:** 90.28 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT
// Designed for simplicity, usability and accessibility
// =============================================

document.addEventListener('DOMContentLoaded', () => {


```

### public\JS\cms.js
**Lines:** 752 | **Size:** 26.28 KB | **Modified:** 2025-04-30

```js
// =============================================
// GENERAL UTILITIES
// =============================================

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {boolean} isError - Whether to show as error
```

### public\JS\cms\accessibility.js
**Lines:** 52 | **Size:** 1.85 KB | **Modified:** 2025-05-07

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - ACCESSIBILITY FEATURES
// =============================================

/**
 * Initialize accessibility features
 */
function initAccessibility() {
```

### public\JS\cms\api.js
**Lines:** 67 | **Size:** 2.12 KB | **Modified:** 2025-05-07

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - API FUNCTIONS
// =============================================

/**
 * Improved API request with better error handling
 * @param {string} url - Endpoint URL
 * @param {string} method - HTTP method
```

### public\JS\cms\main.js
**Lines:** 247 | **Size:** 9.14 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - MAIN FILE
// Designed for simplicity, usability and accessibility
// =============================================

// Flag for unsaved changes
let hasUnsavedChanges = false;

```

### public\JS\cms\sections\announcements.js
**Lines:** 269 | **Size:** 9.79 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - ANNOUNCEMENTS SECTION
// =============================================

/**
 * Handle announcement form submission
 * @param {Event} e - Form submit event
 */
```

### public\JS\cms\sections\comments.js
**Lines:** 327 | **Size:** 11.71 KB | **Modified:** 2025-05-09

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - COMMENTS SECTION
// =============================================

/**
 * Load pending comments
 */
async function loadPendingComments() {
```

### public\JS\cms\sections\dashboard.js
**Lines:** 44 | **Size:** 1.84 KB | **Modified:** 2025-05-07

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - DASHBOARD SECTION
// =============================================

/**
 * Update dashboard statistics
 */
async function updateDashboardStats() {
```

### public\JS\cms\sections\emails.js
**Lines:** 449 | **Size:** 16.79 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - EMAILS SECTION
// =============================================

/**
 * Load and display email templates
 */
async function loadTemplates() {
```

### public\JS\cms\sections\events.js
**Lines:** 306 | **Size:** 12.23 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - EVENTS SECTION
// =============================================

/**
 * Handle event form submission
 * @param {Event} e - Form submit event
 */
```

### public\JS\cms\sections\reflections.js
**Lines:** 269 | **Size:** 10.42 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - REFLECTIONS SECTION
// =============================================

/**
 * Handle reflection form submission
 * @param {Event} e - Form submit event
 */
```

### public\JS\cms\sections\testimonials.js
**Lines:** 259 | **Size:** 10.33 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - TESTIMONIALS SECTION
// =============================================

/**
 * Load and display testimonials
 * @param {string} searchTerm - Optional search term to filter testimonials
 */
```

### public\JS\cms\sections\users.js
**Lines:** 265 | **Size:** 9.88 KB | **Modified:** 2025-05-11

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - USERS SECTION
// =============================================

/**
 * Load users for user management or select fields
 * @param {string} selectId - Optional ID of select to populate
 */
```

### public\JS\cms\utils.js
**Lines:** 127 | **Size:** 3.94 KB | **Modified:** 2025-05-07

```js
// =============================================
// CMS ENHANCED JAVASCRIPT - UTILITY FUNCTIONS
// =============================================

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {boolean} isError - Whether to show as error
```

### public\JS\email.js
**Lines:** 398 | **Size:** 16.68 KB | **Modified:** 2025-05-07

```js
// public/JS/email.js
document.addEventListener('DOMContentLoaded', () => {
    // Tab functionality
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
```

### public\JS\nav.js
**Lines:** 42 | **Size:** 1.17 KB | **Modified:** 2025-04-29

```js
console.log("nav.js loaded");

// Mobile navigation toggle
const mobileToggle = document.querySelector('.nav-mobile-toggle');
const mobileNav = document.querySelector('.nav-mobile');

mobileToggle.addEventListener('click', () => {
    mobileNav.classList.toggle('active');
```

