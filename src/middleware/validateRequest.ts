import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

const validateRequest = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    // bad body -> ZodError -> global error handler sends 400
    if (!result.success) {
      return next(result.error);
    }

    req.body = result.data;
    next();
  };
};

export default validateRequest;
