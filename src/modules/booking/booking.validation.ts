import { z } from "zod";

// body for POST /api/v1/bookings (unknown keys are dropped)
export const createBookingSchema = z.object({
  event_id: z
    .number({ error: "Event id must be a number" })
    .int("Event id must be a whole number")
    .positive("Event id must be greater than 0")
    .max(2147483647, "Event id is too large"),
  tickets_booked: z
    .number({ error: "Tickets booked must be a number" })
    .int("Tickets booked must be a whole number")
    .min(1, "Tickets booked must be at least 1")
    .max(2147483647, "Tickets booked is too large"),
});

export type TCreateBookingPayload = z.infer<typeof createBookingSchema>;
