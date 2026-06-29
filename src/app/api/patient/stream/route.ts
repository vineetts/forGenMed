import { NextRequest } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db, attempts, type TranscriptTurn } from "@/lib/db";
import { getAttemptWithCase } from "@/server/attempts";
import { getStationById } from "@/server/cases";
import { streamPatientResponse } from "@/ai/patient";
import { resolveModels } from "@/lib/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

const PostBody = z.object({
  attemptId: z.string().uuid(),
  message: z.string().min(1).max(2000),
  msSinceStart: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  let body: z.infer<typeof PostBody>;
  try {
    body = PostBody.parse(await req.json());
  } catch (err) {
    return new Response(JSON.stringify({ error: "Invalid request body" }), { status: 400 });
  }

  const user = await requireUser();
  const data = await getAttemptWithCase(body.attemptId, user.id);
  if (!data) return new Response(JSON.stringify({ error: "Attempt not found" }), { status: 404 });
  if (data.attempt.completed) {
    return new Response(JSON.stringify({ error: "Attempt already completed" }), { status: 400 });
  }

  const stationData = await getStationById(data.station.id);
  if (!stationData) return new Response(JSON.stringify({ error: "Station not found" }), { status: 404 });

  const transcript = (data.attempt.transcript ?? []) as TranscriptTurn[];
  const models = resolveModels({ planTier: user.planTier, modelConfig: user.modelConfig });
  const byo = user.modelConfig?.byoApiKeyEncrypted ?? null;

  // Optimistically write the student turn before calling the model
  const studentTurn: TranscriptTurn = {
    role: "student",
    content: body.message,
    ts: new Date().toISOString(),
    msSinceStart: body.msSinceStart,
  };

  const { stream, promptHash } = await streamPatientResponse({
    caseInput: {
      patient: data.case.patientProfile,
      clinical: data.case.clinicalFacts,
      australian: data.case.australianContext,
      hiddenAgenda: data.case.hiddenAgenda,
      redFlags: data.case.redFlags ?? undefined,
    },
    transcript,
    studentMessage: body.message,
    model: models.patient,
    byoApiKey: byo,
  });

  const encoder = new TextEncoder();
  const responseStream = new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
            const text = event.delta.text ?? "";
            buffer += text;
            controller.enqueue(encoder.encode(text));
          }
        }
        // Persist both turns + model metadata
        const patientTurn: TranscriptTurn = {
          role: "patient",
          content: buffer,
          ts: new Date().toISOString(),
          msSinceStart: body.msSinceStart + 1, // rough — refined client-side
        };
        const updated = [...transcript, studentTurn, patientTurn];
        await db
          .update(attempts)
          .set({
            transcript: updated,
            patientModel: models.patient,
            patientSystemPromptHash: promptHash,
          })
          .where(eq(attempts.id, body.attemptId));
        controller.close();
      } catch (err) {
        console.error("Patient stream error:", err);
        controller.enqueue(encoder.encode("\n\n[Connection error — please try again]"));
        controller.close();
      }
    },
  });

  return new Response(responseStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
