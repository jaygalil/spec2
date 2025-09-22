const rateLimit = require('express-rate-limit');
const Joi = require('joi');

// Rate limiting configurations
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: 'Too many requests',
      message,
      retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Store in memory for now, should use Redis in production
    skip: (req) => {
      // Skip rate limiting for development/testing
      return process.env.NODE_ENV === 'test';
    }
  });
};

// General API rate limiting
const generalRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  100, // max 100 requests per windowMs
  'Too many requests from this IP, please try again later.'
);

// Authentication rate limiting (more restrictive)
const authRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes  
  10, // max 10 attempts per windowMs
  'Too many authentication attempts, please try again later.'
);

// Strict rate limiting for sensitive operations
const strictRateLimit = createRateLimit(
  5 * 60 * 1000, // 5 minutes
  5, // max 5 requests per windowMs
  'Too many requests for this operation, please try again later.'
);

// Input validation schemas
const schemas = {
  // Authentication schemas
  login: Joi.object({
    employee_id: Joi.string().alphanum().min(3).max(50).required(),
    password: Joi.string().min(6).max(100).required()
  }),

  // Employee management schemas
  createEmployee: Joi.object({
    employee_id: Joi.string().alphanum().min(3).max(50).required(),
    first_name: Joi.string().pattern(/^[a-zA-Z]+$/).min(2).max(50).required(),
    last_name: Joi.string().pattern(/^[a-zA-Z]+$/).min(2).max(50).required(),
    email: Joi.string().email().max(255).required(),
    password: Joi.string().min(8).max(100).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\\$%\\^&\\*])')).required(),
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional(),
    department: Joi.string().max(100).optional(),
    role: Joi.string().valid('admin', 'employee').default('employee')
  }),

  updateEmployee: Joi.object({
    first_name: Joi.string().pattern(/^[a-zA-Z]+$/).min(2).max(50).optional(),
    last_name: Joi.string().pattern(/^[a-zA-Z]+$/).min(2).max(50).optional(),
    email: Joi.string().email().max(255).optional(),
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional(),
    department: Joi.string().max(100).optional(),
    status: Joi.string().valid('active', 'inactive', 'terminated').optional()
  }),

  // Checkpoint management schemas
  createCheckpoint: Joi.object({
    name: Joi.string().min(3).max(255).required(),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    proximity_range: Joi.number().integer().min(10).max(1000).default(100),
    active: Joi.boolean().default(true)
  }),

  updateCheckpoint: Joi.object({
    name: Joi.string().min(3).max(255).optional(),
    latitude: Joi.number().min(-90).max(90).optional(),
    longitude: Joi.number().min(-180).max(180).optional(),
    proximity_range: Joi.number().integer().min(10).max(1000).optional(),
    active: Joi.boolean().optional()
  }),

  // Time logging schemas
  createTimeLog: Joi.object({
    checkpoint_id: Joi.number().integer().positive().required(),
    log_type: Joi.string().valid('time_in', 'time_out').required(),
    timestamp: Joi.date().iso().required(),
    latitude: Joi.number().min(-90).max(90).optional(),
    longitude: Joi.number().min(-180).max(180).optional(),
    is_manual: Joi.boolean().default(false),
    notes: Joi.string().max(500).optional()
  }),

  // Report generation schemas
  generateReport: Joi.object({
    employee_id: Joi.number().integer().positive().optional(),
    start_date: Joi.date().iso().required(),
    end_date: Joi.date().iso().min(Joi.ref('start_date')).required(),
    format: Joi.string().valid('pdf', 'excel', 'json').default('pdf')
  }),

  // Manual entry approval schema
  approveManualEntry: Joi.object({
    status: Joi.string().valid('approved', 'rejected').required(),
    admin_notes: Joi.string().max(500).optional()
  })
};

// Security middleware
const validateInput = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        error: 'Validation error',
        details: errorDetails
      });
    }

    req.body = value;
    next();
  };
};

const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  
  if (process.env.NODE_ENV === 'production' && req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  next();
};

module.exports = {
  generalRateLimit,
  authRateLimit,
  strictRateLimit,
  validateInput,
  schemas,
  securityHeaders
};