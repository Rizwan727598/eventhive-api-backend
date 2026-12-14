import type { Request, Response } from "express";
import { eventService } from "./event.service.js";
import sendResponse from "../../utils/sendResponse.js";
import AppError from "../../utils/AppError.js";
import parseId from "../../utils/parseId.js";

const createEvent = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const result = await eventService.createEventIntoDB(req.body, req.user.id);

  sendResponse(res, {
    statusCode: 201,
    message: "Event created successfully",
    data: result,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";

  const result = await eventService.getAllEventsFromDB(search);

  sendResponse(res, {
    statusCode: 200,
    message: "Events retrieved successfully",
    data: result,
  });
};

const getSingleEvent = async (req: Request<{ id: string }>, res: Response) => {
  const id = parseId(req.params.id);

  const result = await eventService.getSingleEventFromDB(id);

  sendResponse(res, {
    statusCode: 200,
    message: "Event retrieved successfully",
    data: result,
  });
};

const updateEvent = async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  const result = await eventService.updateEventIntoDB(
    req.params.id,
    req.body,
    req.user.id,
  );

  sendResponse(res, {
    statusCode: 200,
    message: "Event updated successfully",
    data: result,
  });
};

const deleteEvent = async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized access");
  }

  await eventService.deleteEventFromDB(req.params.id, req.user.id);

  sendResponse(res, {
    statusCode: 200,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
