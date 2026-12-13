export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;

export type Role = "attendee" | "organizer";
