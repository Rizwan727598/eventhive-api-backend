import { z } from "zod";

// each field's rule lives here once, create and update both use them
const title = z
  .string({ error: "Title is required" })
  .trim()
  .min(1, "Title is required");

const description = z
  .string({ error: "Description is required" })
  .trim()
  .min(1, "Description is required");

const category = z
  .string({ error: "Category is required" })
  .trim()
  .min(1, "Category is required");

const location = z
  .string({ error: "Location is required" })
  .trim()
  .min(1, "Location is required");

// past dates are allowed on purpose
const date = z.iso.datetime({
  offset: true,
  error: "Date must be a valid ISO datetime",
});

const total_seats = z
  .number({ error: "Total seats must be a number" })
  .int("Total seats must be a whole number")
  .positive("Total seats must be greater than 0")
  .max(2147483647, "Total seats is too large");

// 19.99 * 100 is 1998.9999999999998 in JS, so "x * 100 is a whole number" wrongly fails 19.99.
// toFixed(2) rounds to 2 decimals: if that is still the same number, it had at most 2 decimals.
const price = z
  .number({ error: "Price must be a number" })
  .min(0, "Price cannot be negative")
  .max(99999999.99, "Price is too large")
  .refine((value) => Number(value.toFixed(2)) === value, {
    message: "Price can have at most 2 decimal places",
  });

// body for POST /api/v1/events (unknown keys are dropped)
export const createEventSchema = z.object({
  title,
  description,
  category,
  date,
  location,
  total_seats,
  price,
});

// body for PATCH /api/v1/events/:id
// strict: unknown keys like available_seats or organizer_id -> 400
// empty body -> 400 "At least one field is required"
export const updateEventSchema = z
  .strictObject(
    {
      title: title.optional(),
      description: description.optional(),
      category: category.optional(),
      date: date.optional(),
      location: location.optional(),
      total_seats: total_seats.optional(),
      price: price.optional(),
    },
    {
      error: (issue) =>
        issue.code === "unrecognized_keys"
          ? `Unknown field: ${issue.keys.join(", ")}`
          : undefined,
    },
  )
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
  });

export type TCreateEventPayload = z.infer<typeof createEventSchema>;
export type TUpdateEventPayload = z.infer<typeof updateEventSchema>;
