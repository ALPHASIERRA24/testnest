import type { NextFunction, Request, Response } from 'express';
import type { OnboardingInput, UpdateProfileInput } from '@testnest/shared';
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../../middleware/auth.js';
import * as usersService from './service.js';

export async function checkUsernameController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const username = typeof req.query.username === 'string' ? req.query.username : '';
    const result = await usersService.checkUsernameAvailability(username, req.authUser?.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function completeOnboardingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await usersService.completeOnboarding(
      req.authUser!.id,
      req.body as OnboardingInput,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMyProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await usersService.getMyProfile(req.authUser!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateMyProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await usersService.updateMyProfile(
      req.authUser!.id,
      req.body as UpdateProfileInput,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getPublicProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const username = String(req.params.username ?? '');
    const profile = await usersService.getPublicProfile(username, req.authUser?.id);
    res.status(200).json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function exportMyDataController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await usersService.exportMyData(req.authUser!.id);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function deleteMyAccountController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await usersService.deleteMyAccount(req.authUser!.id);
    res.clearCookie(ACCESS_COOKIE_NAME, { path: '/' });
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
