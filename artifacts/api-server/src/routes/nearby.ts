import { Router, type IRouter } from "express";
import { db, listingsTable } from "@workspace/db";

const router: IRouter = Router();

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isOfficialOrSubsidized(type: string): boolean {
  return type === "official_bazaar" || type === "subsidized";
}

router.get("/nearby", async (req, res) => {
  try {
    const rawCategory = String(req.query.category ?? "bazaars");
    const category =
      rawCategory === "iftars" || rawCategory === "bazaars" ? rawCategory : "bazaars";
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

    const rows = await db.select().from(listingsTable);

    const filtered = rows.filter((row) => {
      if (category === "iftars") {
        return row.type === "community_iftar";
      }
      return (
        row.type === "official_bazaar" ||
        row.type === "subsidized" ||
        row.type === "commercial"
      );
    });

    const enriched = filtered.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      lat: row.lat,
      lng: row.lng,
      city: row.city,
      hours: row.hours,
      eventTime: row.eventTime,
      // Official and subsidized listings are always free to appear and never labeled sponsored
      sponsored: isOfficialOrSubsidized(row.type) ? false : Boolean(row.sponsored),
      distanceKm: hasCoords
        ? Math.round(haversineKm(lat, lng, row.lat, row.lng) * 10) / 10
        : null,
    }));

    // Strict ranking invariant:
    // 1. Official & subsidized listings ALWAYS rank above sponsored/commercial listings.
    // 2. Within each tier, sort by distance ascending (or name if no coordinates).
    enriched.sort((a, b) => {
      if (category === "bazaars") {
        const tierA = isOfficialOrSubsidized(a.type) ? 0 : 1;
        const tierB = isOfficialOrSubsidized(b.type) ? 0 : 1;
        if (tierA !== tierB) return tierA - tierB;
      }
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return a.name.localeCompare(b.name);
    });

    res.json({ items: enriched });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch nearby listings");
    res.status(500).json({ error: "Could not load nearby listings." });
  }
});

export default router;
