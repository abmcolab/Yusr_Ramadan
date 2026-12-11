import {
  boolean,
  doublePrecision,
  pgTable,
  serial,
  text,
} from "drizzle-orm/pg-core";

export const listingsTable = pgTable("listings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** 'official_bazaar' | 'subsidized' | 'commercial' | 'community_iftar' */
  type: text("type").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  city: text("city").notNull(),
  hours: text("hours"),
  eventTime: text("event_time"),
  sponsored: boolean("sponsored").notNull().default(false),
});

export type Listing = typeof listingsTable.$inferSelect;
export type NewListing = typeof listingsTable.$inferInsert;
