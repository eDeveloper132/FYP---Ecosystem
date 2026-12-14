import type { Request, Response } from 'express';

export const userAccess = (_req: Request, res: Response): void => {
  res.status(200).json({ message: 'Hello, authenticated user!' });
};

export const adminAccess = (_req: Request, res: Response): void => {
  res.status(200).json({ message: 'Admin access granted.' });
};

export const managerAccess = (_req: Request, res: Response): void => {
  res.status(200).json({ message: 'Manager access granted.' });
};
