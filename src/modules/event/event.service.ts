import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import parseId from "../../utils/parseId.js";
import type {
  TCreateEventPayload,
  TUpdateEventPayload,
} from "./event.validation.js";

type TEvent = {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
};

type TOrganizer = {
  id: number;
  name: string;
  email: string;
};

const createEventIntoDB = async (
  payload: TCreateEventPayload,
  organizerId: number,
): Promise<TEvent> => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query<TEvent>(
    `
    INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId,
    ],
  );

  return result.rows[0] as TEvent;
};

const getAllEventsFromDB = async (search?: string): Promise<TEvent[]> => {
  if (search) {
    const result = await pool.query<TEvent>(
      `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC
      `,
      [`%${search}%`],
    );
    return result.rows;
  }

  const result = await pool.query<TEvent>(
    `
    SELECT * FROM events
    ORDER BY created_at DESC
    `,
  );
  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const eventResult = await pool.query<TEvent>(
    `
    SELECT * FROM events WHERE id = $1
    `,
    [id],
  );

  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  const organizerResult = await pool.query<TOrganizer>(
    `
    SELECT id, name, email FROM users WHERE id = $1
    `,
    [event.organizer_id],
  );

  const organizer = organizerResult.rows[0] ?? null;

  const { created_at, updated_at, ...rest } = event;
  return { ...rest, organizer, created_at, updated_at };
};

// only these columns can be changed by PATCH
const updatableFields = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

const updateEventIntoDB = async (
  eventId: string | undefined,
  payload: TUpdateEventPayload,
  organizerId: number,
): Promise<TEvent> => {
  // id "abc", "0", "-1" -> 400 "Invalid id"
  const id = parseId(eventId);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Check whether the event exists (and lock it until we finish)
    const eventResult = await client.query<TEvent>(
      `
      SELECT * FROM events WHERE id = $1 FOR UPDATE
      `,
      [id],
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2. Only the organizer who created the event can update it
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not the owner of this event");
    }

    // 3. Build the SET part only from the fields that were sent
    const fields: string[] = [];
    const values: unknown[] = [];

    for (const key of updatableFields) {
      if (payload[key] !== undefined) {
        values.push(payload[key]);
        fields.push(`${key} = $${values.length}`);
      }
    }

    // 4. If total_seats changed, available_seats = new total - sold tickets
    if (payload.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `
        SELECT COALESCE(SUM(tickets_booked), 0) AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        `,
        [id],
      );

      // pg gives SUM back as a string ("30"), so turn it into a number
      const sold = Number(soldResult.rows[0]?.sold ?? 0);
      const availableSeats = payload.total_seats - sold;

      if (availableSeats < 0) {
        throw new AppError(
          400,
          "total_seats cannot be less than tickets already sold",
        );
      }

      values.push(availableSeats);
      fields.push(`available_seats = $${values.length}`);
    }

    // 5. Update the event
    values.push(id);
    const result = await client.query<TEvent>(
      `
      UPDATE events
      SET ${fields.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
      `,
      values,
    );

    await client.query("COMMIT");
    return result.rows[0] as TEvent;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const deleteEventFromDB = async (
  eventId: string | undefined,
  organizerId: number,
): Promise<void> => {
  // id "abc", "0", "-1" -> 400 "Invalid id"
  const id = parseId(eventId);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Check whether the event exists (and lock it until we finish)
    const eventResult = await client.query<TEvent>(
      `
      SELECT * FROM events WHERE id = $1 FOR UPDATE
      `,
      [id],
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2. Only the organizer who created the event can delete it
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not the owner of this event");
    }

    // 3. Can't delete an event that still has confirmed bookings
    const bookingResult = await client.query<{ count: string }>(
      `
      SELECT COUNT(*) AS count
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      `,
      [id],
    );

    // pg gives COUNT back as a string ("2"), so turn it into a number
    const confirmedBookings = Number(bookingResult.rows[0]?.count ?? 0);

    if (confirmedBookings > 0) {
      throw new AppError(400, "Cannot delete event with confirmed bookings");
    }

    // 4. Delete the event (cancelled bookings go with it by ON DELETE CASCADE)
    await client.query(
      `
      DELETE FROM events WHERE id = $1
      `,
      [id],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
