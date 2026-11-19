import { z } from "zod";
import { nanoid } from "nanoid";
import { publicProcedure, router } from "../_core/trpc";

// ─── In-Memory Store ──────────────────────────────────────────────────────────
// Works without a database — perfect for local dev & demo.
// In production, swap for Drizzle + PostgreSQL tables.

interface TrackingToken {
  id: string;
  token: string;
  officerName: string;
  purpose: string;
  createdAt: Date;
  expiresAt: Date;
  isActive: boolean;
}

interface LocationCheckin {
  id: string;
  tokenId: string;
  officerName: string;
  purpose: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  address: string | null;
  checkedInAt: Date;
}

// In-memory stores
const trackingTokens: Map<string, TrackingToken> = new Map();
const locationCheckins: LocationCheckin[] = [];

// ─── Live tracking sessions (watchPosition streams) ───────────────────────────
interface LiveSession {
  tokenId: string;
  officerName: string;
  purpose: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  lastUpdate: Date;
  isActive: boolean;
}

const liveSessions: Map<string, LiveSession> = new Map();

// ─── Router ───────────────────────────────────────────────────────────────────
export const trackingRouter = router({
  // ── Create a tracking link ───────────────────────────────────────────────
  createToken: publicProcedure
    .input(
      z.object({
        officerName: z.string().min(1).max(200),
        purpose: z.string().min(1).max(500),
        expiryHours: z.number().min(1).max(72).default(24),
      })
    )
    .mutation(async ({ input }) => {
      const token = nanoid(12); // short, URL-safe
      const id = nanoid();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + input.expiryHours * 60 * 60 * 1000);

      const entry: TrackingToken = {
        id,
        token,
        officerName: input.officerName,
        purpose: input.purpose,
        createdAt: now,
        expiresAt,
        isActive: true,
      };

      trackingTokens.set(token, entry);

      return {
        token,
        trackingUrl: `/track/${token}`,
        expiresAt,
        officerName: input.officerName,
        purpose: input.purpose,
      };
    }),

  // ── List all tokens (active & expired) ───────────────────────────────────
  listTokens: publicProcedure.query(async () => {
    const now = new Date();
    return Array.from(trackingTokens.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((t) => ({
        ...t,
        isExpired: t.expiresAt < now,
        hasCheckins: locationCheckins.some((c) => c.tokenId === t.id),
        checkinCount: locationCheckins.filter((c) => c.tokenId === t.id).length,
      }));
  }),

  // ── List all check-ins ───────────────────────────────────────────────────
  listCheckins: publicProcedure
    .input(
      z
        .object({
          tokenId: z.string().optional(),
          limit: z.number().min(1).max(200).default(50),
        })
        .optional()
    )
    .query(async ({ input }) => {
      let results = [...locationCheckins];
      if (input?.tokenId) {
        results = results.filter((c) => c.tokenId === input.tokenId);
      }
      return results
        .sort((a, b) => b.checkedInAt.getTime() - a.checkedInAt.getTime())
        .slice(0, input?.limit ?? 50);
    }),

  // ── Get live sessions (officers currently being tracked) ─────────────────
  liveSessions: publicProcedure.query(async () => {
    const now = new Date();
    // Consider "live" if updated within last 2 minutes
    const twoMinAgo = new Date(now.getTime() - 2 * 60 * 1000);
    return Array.from(liveSessions.values())
      .filter((s) => s.isActive && s.lastUpdate >= twoMinAgo)
      .map((s) => ({
        ...s,
        secondsAgo: Math.floor((now.getTime() - s.lastUpdate.getTime()) / 1000),
      }));
  }),

  // ── Clear checkin history & live sessions ────────────────────────────────
  clearHistory: publicProcedure.mutation(async () => {
    locationCheckins.length = 0;
    liveSessions.clear();
    return { success: true };
  }),

  // ── Deactivate a token ───────────────────────────────────────────────────
  deactivateToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input }) => {
      const entry = trackingTokens.get(input.token);
      if (entry) {
        entry.isActive = false;
        // Also kill any live session for this token
        liveSessions.delete(entry.id);
      }
      return { success: true };
    }),

  // ── Public: Get token info (for the check-in page) ────────────────────────
  getTokenInfo: publicProcedure
    .input(z.object({ token: z.string().min(1) }))
    .query(async ({ input }) => {
      const entry = trackingTokens.get(input.token);
      if (!entry) {
        return { valid: false as const, reason: "Token not found" };
      }
      if (!entry.isActive) {
        return { valid: false as const, reason: "This link has been deactivated" };
      }
      if (entry.expiresAt < new Date()) {
        return { valid: false as const, reason: "This link has expired" };
      }
      return {
        valid: true as const,
        officerName: entry.officerName,
        purpose: entry.purpose,
        expiresAt: entry.expiresAt,
      };
    }),

  // ── Public: Submit location (one-time check-in) ───────────────────────────
  submitLocation: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        accuracy: z.number().nullable().optional(),
        speed: z.number().nullable().optional(),
        heading: z.number().nullable().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const entry = trackingTokens.get(input.token);
      if (!entry || !entry.isActive || entry.expiresAt < new Date()) {
        throw new Error("Invalid or expired tracking link");
      }

      const checkin: LocationCheckin = {
        id: nanoid(),
        tokenId: entry.id,
        officerName: entry.officerName,
        purpose: entry.purpose,
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy ?? null,
        speed: input.speed ?? null,
        heading: input.heading ?? null,
        address: null, // Will be filled by reverse geocoding on client
        checkedInAt: new Date(),
      };

      locationCheckins.push(checkin);

      // Also update / create live session
      liveSessions.set(entry.id, {
        tokenId: entry.id,
        officerName: entry.officerName,
        purpose: entry.purpose,
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy ?? null,
        speed: input.speed ?? null,
        heading: input.heading ?? null,
        lastUpdate: new Date(),
        isActive: true,
      });

      return {
        success: true,
        checkinId: checkin.id,
        message: `Location recorded for ${entry.officerName}`,
      };
    }),

  // ── Public: Update live location (continuous tracking via watchPosition) ───
  updateLiveLocation: publicProcedure
    .input(
      z.object({
        token: z.string().min(1),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        accuracy: z.number().nullable().optional(),
        speed: z.number().nullable().optional(),
        heading: z.number().nullable().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const entry = trackingTokens.get(input.token);
      if (!entry || !entry.isActive || entry.expiresAt < new Date()) {
        throw new Error("Invalid or expired tracking link");
      }

      // Update live session only (no checkin record for every GPS tick)
      liveSessions.set(entry.id, {
        tokenId: entry.id,
        officerName: entry.officerName,
        purpose: entry.purpose,
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy ?? null,
        speed: input.speed ?? null,
        heading: input.heading ?? null,
        lastUpdate: new Date(),
        isActive: true,
      });

      return { success: true };
    }),

  // ── Public: Stop live tracking ────────────────────────────────────────────
  stopTracking: publicProcedure
    .input(z.object({ token: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const entry = trackingTokens.get(input.token);
      if (entry) {
        const session = liveSessions.get(entry.id);
        if (session) {
          session.isActive = false;
        }
      }
      return { success: true };
    }),
});
