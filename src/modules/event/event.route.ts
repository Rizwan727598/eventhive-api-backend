import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.middleware.js";
import validateRequest from "../../middleware/validateRequest.js";
import { USER_ROLE } from "../../types/index.js";
import { createEventSchema, updateEventSchema } from "./event.validation.js";

const router = Router();
router.post(
  "/",
  auth(USER_ROLE.organizer),
  validateRequest(createEventSchema),
  eventController.createEvent,
);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch(
  "/:id",
  auth(USER_ROLE.organizer),
  validateRequest(updateEventSchema),
  eventController.updateEvent,
);
router.delete(
  "/:id",
  auth(USER_ROLE.organizer),
  eventController.deleteEvent,
);
export const eventRoute = router;
