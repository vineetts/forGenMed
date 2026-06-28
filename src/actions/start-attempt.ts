"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../lib/auth";
import { db, attempts } from "../lib/db";
import { getStationById } from "../server/cases";

export async function startAttemptAction(stationId: string) {
  const user = await requireUser();
  const stationData = await getStationById(stationId);
  if (!stationData) throw new Error("Station not found");

  const inserted = await db
    .insert(attempts)
    .values({
      userId: user.id,
      stationId: stationData.station.id,
      transcript: [],
    })
    .returning({ id: attempts.id });

  redirect(`/stations/${stationData.station.id}/run/${inserted[0].id}`);
}
