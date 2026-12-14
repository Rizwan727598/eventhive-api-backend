import { Router } from "express";
import { bookingController } from "./booking.controller.js";
import auth from "../../middleware/auth.middleware.js";
import validateRequest from "../../middleware/validateRequest.js";
import { USER_ROLE } from "../../types/index.js";
import { createBookingSchema } from "./booking.validation.js";

const router = Router();
router.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(createBookingSchema),
  bookingController.createBooking,
);
router.get(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.getMyBookings,
);
export const bookingRoute = router;
