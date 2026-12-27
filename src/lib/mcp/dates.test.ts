import { describe, expect, it } from "vitest";
import { currentStreak, eventOccursOn, habitScheduledOn, monthRange, todayISO } from "./dates";

const daily = { days: [0, 1, 2, 3, 4, 5, 6], schedule_type: "weekly", interval_days: 2, anchor_date: null };

describe("MCP date rules", () => {
  it("uses the Brazilian day, not the UTC day", () => {
    expect(todayISO(new Date("2026-12-27T01:30:00Z"))).toBe("2026-12-26");
  });

  it("schedules interval habits every N days from the anchor", () => {
    const h = { days: [], schedule_type: "interval", interval_days: 2, anchor_date: "2026-12-20" };
    expect(habitScheduledOn(h, "2026-12-22")).toBe(true);
    expect(habitScheduledOn(h, "2026-12-23")).toBe(false);
    expect(habitScheduledOn(h, "2026-12-19")).toBe(false);
  });

  it("counts the streak over scheduled days only and stops at a miss", () => {
    const weekdays = { ...daily, days: [1, 2, 3, 4, 5] };
    // Fri 18, Mon 21, Tue 22 done; weekend is not scheduled.
    const done = new Set(["2026-12-17", "2026-12-18", "2026-12-21", "2026-12-22"]);
    expect(currentStreak(weekdays, done, "2026-12-22")).toBe(4);
    expect(currentStreak(daily, done, "2026-12-22")).toBe(2);
    expect(currentStreak(daily, done, "2026-12-23")).toBe(0);
  });

  it("expands recurring events and month ranges", () => {
    expect(eventOccursOn({ date: "2026-12-01", repeat: "weekly" }, "2026-12-15")).toBe(true);
    expect(eventOccursOn({ date: "2026-12-01", repeat: "none" }, "2026-12-15")).toBe(false);
    expect(monthRange("2027-02")).toEqual({ from: "2027-02-01", to: "2027-02-28" });
  });
});
