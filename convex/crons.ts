import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Check for devices that haven't synced within the configured reminder window (default 5 days).
crons.interval("check stale devices", { hours: 6 }, internal.alerts.checkStaleDevices);

export default crons;
