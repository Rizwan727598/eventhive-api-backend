import type { Response } from "express";

type TResponse<T> = {
  statusCode: number;
  message: string;
  data?: T;
};

// sends the same json format every time
const sendResponse = <T>(res: Response, payload: TResponse<T>) => {
  return res.status(payload.statusCode).json({
    success: true,
    message: payload.message,
    data: payload.data ?? null,
  });
};

export default sendResponse;
