// @ts-expect-error bun:test types are provided by the Bun runtime
import { describe, expect, it } from "bun:test";
import { isHirayaClientBooking, validateMeetingSlot } from "./meetingRules";

const now = new Date("2026-10-09T00:00:00Z"); // Fri 8:00 AM Manila

describe("validateMeetingSlot", () => {
  it("accepts a weekday 10:00 AM Manila slot", () => {
    expect(validateMeetingSlot("2026-10-12T10:00", now).ok).toBe(true);
  });
  it("rejects weekends", () => {
    expect(validateMeetingSlot("2026-10-10T10:00", now).ok).toBe(false);
  });
  it("rejects slots ending after 6:00 PM", () => {
    expect(validateMeetingSlot("2026-10-12T17:45", now).ok).toBe(false);
  });
  it("rejects slots before 9:00 AM", () => {
    expect(validateMeetingSlot("2026-10-12T08:30", now).ok).toBe(false);
  });
  it("rejects slots under 1 hour away", () => {
    expect(validateMeetingSlot("2026-10-09T08:30", now).ok).toBe(false);
  });
});

describe("isHirayaClientBooking", () => {
  it("includes app-created bookings with a client attendee", () => {
    expect(isHirayaClientBooking({
      summary: "Hiraya specialist meeting: Instagram reach",
      description: "Booked from Hiraya Marketing by client@example.com.\n\nDiscuss reels",
      attendees: [{ email: "client@example.com", self: false }],
    })).toBe(true);
  });

  it("excludes personal events even when their title resembles a booking", () => {
    expect(isHirayaClientBooking({
      summary: "Hiraya specialist meeting: personal reminder",
      description: "Private calendar note",
      attendees: [{ email: "owner@example.com", self: true }],
    })).toBe(false);
  });

  it("excludes events without a client attendee", () => {
    expect(isHirayaClientBooking({
      summary: "Hiraya specialist meeting: team planning",
      description: "Booked from Hiraya Marketing by owner@example.com.",
      attendees: [{ email: "owner@example.com", self: true }],
    })).toBe(false);
  });
});
