import { Router } from 'express';
import {
  registerController,
  loginController,
  getMeController,
  refreshTokenController,
  logoutController,
  logoutAllController,
  verifyEmailController,
} from '../controllers/auth.controller.js';

export const router = Router();

/**
 * POST /api/auth/register
 */
router.post('/register', registerController);

/**
 * POST /api/auth/register
 */
router.post('/login', loginController);

/**
 * GET /api/auth/get-me
 */
router.get('/get-me', getMeController);

/**
 * GET /api/auth/refresh-token
 */
router.get('/refresh-token', refreshTokenController);

/**
 * GET /api/auth/logout
 */
router.get('/logout', logoutController);

/**
 * GET /api/auth/logout-all
 */
router.get('/logout-all', logoutAllController);

/**
 * GET /api/auth/verify-email
 */
router.get('/verify-email', verifyEmailController);
