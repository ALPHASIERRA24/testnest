import type { NextFunction, Request, Response } from 'express';
import { exploreIdeasQuerySchema, type IdeaUpsertInput } from '@testnest/shared';
import { AppError } from '../../middleware/errorHandler.js';
import * as ideasService from './service.js';

export async function createIdeaController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const idea = await ideasService.createIdea(req.authUser!.id, req.body as IdeaUpsertInput);
    res.status(201).json({ idea });
  } catch (err) {
    next(err);
  }
}

export async function updateIdeaController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const idea = await ideasService.updateIdea(
      String(req.params.id ?? ''),
      req.authUser!.id,
      req.body as IdeaUpsertInput,
    );
    res.status(200).json({ idea });
  } catch (err) {
    next(err);
  }
}

export async function publishIdeaController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const idea = await ideasService.publishIdea(String(req.params.id ?? ''), req.authUser!.id);
    res.status(200).json({ idea });
  } catch (err) {
    next(err);
  }
}

export async function closeIdeaController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const idea = await ideasService.closeIdea(String(req.params.id ?? ''), req.authUser!.id);
    res.status(200).json({ idea });
  } catch (err) {
    next(err);
  }
}

export async function listMyIdeasController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const items = await ideasService.listMyIdeas(req.authUser!.id);
    res.status(200).json({ items });
  } catch (err) {
    next(err);
  }
}

export async function exploreIdeasController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = exploreIdeasQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Invalid query filters', parsed.error.flatten()));
      return;
    }
    const result = await ideasService.exploreIdeas(parsed.data);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getIdeaDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await ideasService.getIdeaDetail(String(req.params.id ?? ''), req.authUser);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function acceptTermsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await ideasService.acceptConfidentialityTerms(
      String(req.params.id ?? ''),
      req.authUser!.id,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getIdeaViewersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const viewers = await ideasService.getIdeaViewers(String(req.params.id ?? ''), req.authUser!);
    res.status(200).json({ viewers });
  } catch (err) {
    next(err);
  }
}

export async function deleteIdeaController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await ideasService.deleteIdea(String(req.params.id ?? ''), req.authUser!);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
