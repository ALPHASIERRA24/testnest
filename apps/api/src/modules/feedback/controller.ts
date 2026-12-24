import type { NextFunction, Request, Response } from 'express';
import type { CreateReviewInput, RateReviewHelpfulInput, ReactionInput } from '@testnest/shared';
import * as feedbackService from './service.js';

export async function getIdeaFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await feedbackService.getIdeaFeedback(String(req.params.id ?? ''), req.authUser);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function upsertReactionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as ReactionInput;
    const result = await feedbackService.upsertReaction(
      String(req.params.id ?? ''),
      req.authUser!,
      body.value,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function recordPrototypeClickController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await feedbackService.recordPrototypeClick(
      String(req.params.id ?? ''),
      req.authUser!,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await feedbackService.createReview(
      String(req.params.id ?? ''),
      req.authUser!,
      req.body as CreateReviewInput,
    );
    res.status(201).json({ review: result });
  } catch (err) {
    next(err);
  }
}

export async function rateReviewHelpfulController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await feedbackService.rateReviewHelpful(
      String(req.params.id ?? ''),
      req.authUser!,
      req.body as RateReviewHelpfulInput,
    );
    res.status(200).json({ review: result });
  } catch (err) {
    next(err);
  }
}
