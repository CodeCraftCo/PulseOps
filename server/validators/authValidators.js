const { body } = require('express-validator');

const passwordRule = body('password')
  .isString().withMessage('Password is required')
  .isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
  .matches(/\d/).withMessage('Password must contain a number');

const registerRules = [
  body('name').isString().withMessage('Name is required').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('email').isString().withMessage('Email is required').trim().toLowerCase().isEmail().withMessage('Email is invalid'),
  passwordRule,
];

const loginRules = [
  body('email').isString().withMessage('Email is required').trim().toLowerCase().isEmail().withMessage('Email is invalid'),
  body('password').isString().withMessage('Password is required').notEmpty().withMessage('Password is required'),
];

module.exports = { registerRules, loginRules, passwordRule };
