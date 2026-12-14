import type { Request, Response } from "express";
import { bookingService } from "./booking.service.js";
import sendResponse from "../../utils/sendResponse.js";
import AppError from "../../utils/AppError.js";

const createBooking = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const result = await bookingService.createBookingIntoDB(
    req.body,
    req.user.id,
  );

  sendResponse(res, {
    statusCode: 201,
    message: "Tickets booked successfully",
    data: result,
  });
};

const getMyBookings = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const result = await bookingService.getMyBookingsFromDB(req.user.id);

  sendResponse(res, {
    statusCode: 200,
    message: "Bookings retrieved successfully",
    data: result,
  });
};

const cancelBooking = async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const result = await bookingService.cancelBookingIntoDB(
    req.params.id,
    req.user.id,
  );

  sendResponse(res, {
    statusCode: 200,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
