import type { NextFunction, Request, Response } from 'express';
import type { SubmitCheckInInput } from '@testnest/shared';
import * as checkinsService from './service.js';

export async function joinPrototypeTestController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const ideaId = String((req.params as { id?: string }).id ?? '');
    const result = await checkinsService.joinPrototypeTest(ideaId, req.authUser!);
    res.status(result.alreadyJoined ? 200 : 201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getMyTestsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await checkinsService.getMyTests(req.authUser!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function submitCheckInController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const checkInId = String((req.params as { id?: string }).id ?? '');
    const result = await checkinsService.submitCheckIn(
      checkInId,
      req.authUser!,
      req.body as SubmitCheckInInput,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
