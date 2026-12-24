import type { NextFunction, Request, Response } from 'express';
import {
  commentsQuerySchema,
  type CreateCommentInput,
  type UpdateCommentInput,
} from '@testnest/shared';
import { AppError } from '../../middleware/errorHandler.js';
import * as commentsService from './service.js';

export async function listCommentsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = commentsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Invalid comment sort', parsed.error.flatten()));
      return;
    }
    const result = await commentsService.listIdeaComments(
      String(req.params.id ?? ''),
      parsed.data.sort,
      req.authUser,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await commentsService.createComment(
      String(req.params.id ?? ''),
      req.authUser!,
      req.body as CreateCommentInput,
    );
    res.status(201).json({ comment: result });
  } catch (err) {
    next(err);
  }
}

export async function updateCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { body } = req.body as UpdateCommentInput;
    const result = await commentsService.updateComment(
      String(req.params.id ?? ''),
      req.authUser!,
      body,
    );
    res.status(200).json({ comment: result });
  } catch (err) {
    next(err);
  }
}

export async function deleteCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await commentsService.deleteComment(String(req.params.id ?? ''), req.authUser!);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function upvoteCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await commentsService.voteComment(
      String(req.params.id ?? ''),
      req.authUser!,
      true,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function removeUpvoteCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await commentsService.voteComment(
      String(req.params.id ?? ''),
      req.authUser!,
      false,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
