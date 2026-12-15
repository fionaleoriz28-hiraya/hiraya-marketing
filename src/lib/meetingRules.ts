export const MEETING_MINUTES = 30;
export const MEETING_OPEN_HOUR = 9;
export const MEETING_CLOSE_HOUR = 18;
export const MEETING_MAX_DAYS_AHEAD = 60;

const HIRAYA_MEETING_SUMMARY_PREFIX = "Hiraya specialist meeting: ";
const HIRAYA_MEETING_DESCRIPTION_PREFIX = "Booked from Hiraya Marketing by ";

export type SlotResult = { ok: true; start: Date; end: Date } | { ok: false; reason: string };

/** Recognizes app-created client bookings without exposing ordinary calendar events. */
export function isHirayaClientBooking(event: Record<string, unknown>): boolean {
  const summary = event["summary"];
  const description = event["description"];
  const attendees = event["attendees"];
  if (
    typeof summary !== "string" ||
    !summary.startsWith(HIRAYA_MEETING_SUMMARY_PREFIX) ||
    typeof description !== "string" ||
    !description.startsWith(HIRAYA_MEETING_DESCRIPTION_PREFIX) ||
    !Array.isArray(attendees)
  ) {
    return false;
  }

  return attendees.some((candidate: unknown) => {
    if (typeof candidate !== "object" || candidate === null) return false;
    const attendee = candidate as Record<string, unknown>;
    return attendee["self"] !== true && typeof attendee["email"] === "string" && attendee["email"].length > 0;
  });
}

/** localDateTime is "YYYY-MM-DDTHH:mm" in Manila time (UTC+8). */
export function validateMeetingSlot(localDateTime: string, now: Date): SlotResult {
  const start = new Date(`${localDateTime}:00+08:00`);
  if (Number.isNaN(start.getTime())) return { ok: false, reason: "Please pick a valid date and time." };
  const manila = new Date(start.getTime() + 8 * 3600_000);
  const day = manila.getUTCDay();
  const minutes = manila.getUTCHours() * 60 + manila.getUTCMinutes();
  if (start.getTime() < now.getTime() + 3600_000) return { ok: false, reason: "Please pick a time at least 1 hour from now." };
  if (start.getTime() > now.getTime() + MEETING_MAX_DAYS_AHEAD * 86400_000) return { ok: false, reason: "Please pick a time within the next 60 days." };
  if (day === 0 || day === 6) return { ok: false, reason: "Meetings are available Monday to Friday." };
  if (minutes < MEETING_OPEN_HOUR * 60 || minutes + MEETING_MINUTES > MEETING_CLOSE_HOUR * 60) {
    return { ok: false, reason: "Meetings are available 9:00 AM to 6:00 PM Manila time." };
  }
  return { ok: true, start, end: new Date(start.getTime() + MEETING_MINUTES * 60_000) };
}
