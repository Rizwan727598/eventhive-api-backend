import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import parseId from "../../utils/parseId.js";
import type { TCreateBookingPayload } from "./booking.validation.js";

type TBooking = {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
};

type TBookingEvent = {
  id: number;
  date: Date;
  available_seats: number;
  price: string;
  organizer_id: number;
};

const createBookingIntoDB = async (
  payload: TCreateBookingPayload,
  userId: number,
): Promise<TBooking> => {
  const { event_id, tickets_booked } = payload;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Check whether the event exists (and lock it until we finish)
    const eventResult = await client.query<TBookingEvent>(
      `
      SELECT * FROM events WHERE id = $1 FOR UPDATE
      `,
      [event_id],
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2. An organizer can't book their own event
    if (event.organizer_id === userId) {
      throw new AppError(403, "You cannot book your own event");
    }

    // 3. Can't book an event that already happened
    if (event.date.getTime() < Date.now()) {
      throw new AppError(400, "Cannot book a past event");
    }

    // 4. Enough seats left?
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // 5. Seats go down
    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    // 6. Save the booking as confirmed
    // pg gives price as a string ("1500.00"), so turn it into a number.
    // toFixed(2) keeps 2 decimals (19.99 * 3 = 59.97000000000001 -> "59.97")
    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);

    const result = await client.query<TBooking>(
      `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING *
      `,
      [event_id, userId, tickets_booked, totalPrice],
    );

    await client.query("COMMIT");
    return result.rows[0] as TBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

type TBookingEventInfo = {
  id: number;
  title: string;
  date: Date;
  location: string;
};

const getMyBookingsFromDB = async (userId: number) => {
  // 1. Get only this user's bookings, newest first
  const bookingResult = await pool.query<TBooking>(
    `
    SELECT * FROM bookings
    WHERE attendee_id = $1
    ORDER BY created_at DESC
    `,
    [userId],
  );

  const bookings = bookingResult.rows;
  if (bookings.length === 0) {
    return [];
  }

  // 2. Get the events of these bookings in one query (no join)
  const eventIds = [...new Set(bookings.map((booking) => booking.event_id))];

  const eventResult = await pool.query<TBookingEventInfo>(
    `
    SELECT id, title, date, location FROM events
    WHERE id = ANY($1)
    `,
    [eventIds],
  );

  // 3. Put each event inside its booking (no event_id, attendee_id, updated_at)
  return bookings.map((booking) => {
    const event = eventResult.rows.find((e) => e.id === booking.event_id);

    return {
      id: booking.id,
      event: event
        ? {
            id: event.id,
            title: event.title,
            date: event.date,
            location: event.location,
          }
        : null,
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at,
    };
  });
};

const cancelBookingIntoDB = async (
  bookingId: string | undefined,
  userId: number,
): Promise<TBooking> => {
  // 1. Id must be a valid number
  const id = parseId(bookingId);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 2. Check whether the booking exists (and lock it until we finish)
    const bookingResult = await client.query<TBooking>(
      `
      SELECT * FROM bookings WHERE id = $1 FOR UPDATE
      `,
      [id],
    );

    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    // 3. Only the user who booked can cancel
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own booking");
    }

    // 4. Can't cancel twice
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking already cancelled");
    }

    // 5. Get the event (and lock it, because we change its seats)
    const eventResult = await client.query<TBookingEvent>(
      `
      SELECT * FROM events WHERE id = $1 FOR UPDATE
      `,
      [booking.event_id],
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 6. Can't cancel after the event date has passed
    if (event.date.getTime() < Date.now()) {
      throw new AppError(400, "Cannot cancel booking for a past event");
    }

    // 7. Mark the booking as cancelled (trigger refreshes updated_at)
    const result = await client.query<TBooking>(
      `
      UPDATE bookings
      SET status = 'cancelled'
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );

    // 8. Seats go back up
    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");
    return result.rows[0] as TBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingIntoDB,
  getMyBookingsFromDB,
  cancelBookingIntoDB,
};
