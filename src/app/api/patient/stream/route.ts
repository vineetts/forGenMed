import { NextRequest } from "next/server";
import { z } from "zod";
import { db, transcriptTurns } from "@/lib/db";
import { resolveUser } from "@/lib/auth";
import { getAttemptWithCase, getTranscript, nextTurnNo } from "@/server/attempts";
import { isExpired } from "@/server/phase";
import { streamPatientResponse } from "@/ai/patient";

export const runtime = "nodejs";
export const maxDuration = 60;

const PostBody = z.object({
  attemptId: z.string().uuid(),
  message: z.string().min(1).max(2000),
});

/**
 * One history turn: persist the student's utterance as its own numbered row,
 * stream the Haiku patient reply, persist the reply row with usage.
 * Each write is a single INSERT guarded by UNIQUE(attempt_id, turn_no) —
 * the INFR-ATOM-01 strategy (the neon-http driver has no transactions).
 */
export async function POST(req: NextRequest) {
  let body: z.infer<typeof PostBody>;
  try {
    body = PostBody.parse(await req.json());
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const auth = await resolveUser();
  if (auth.status !== "ok") return Response.json({ error: "Unauthorized" }, { status: 401 });

  const data = await getAttemptWithCase(body.attemptId, auth.user.id);
  if (!data) return Response.json({ error: "Attempt not found" }, { status: 404 });
  if (data.attempt.status !== "active" || data.attempt.endedAt) {
    return Response.json({ error: "Attempt is no longer active" }, { status: 409 });
  }
  if (isExpired(data.attempt.startedAt, data.case.timeLimitMin)) {
    return Response.json({ error: "Station time has expired" }, { status: 409 });
  }
  // Patient conversation is the Hx interaction only (BD-1 / DESIGN 4) — the UI
  // enforces this, but the API must too or a crafted POST could chat with the
  // patient mid-CR/Mx and pollute the phase-stamped transcript.
  if (data.attempt.currentPhase !== "Hx") {
    return Response.json(
      { error: "The patient interview is only available during the history phase" },
      { status: 409 },
    );
  }
  // Nullable (CR6): a well-formed case never reaches here without a patient
  // (Hx implies one), but the type is nullable end-to-end — narrow explicitly
  // rather than assert.
  const patient = data.case.patientScript;
  if (!patient) {
    return Response.json({ error: "This station has no patient interview" }, { status: 409 });
  }

  const phase = data.attempt.currentPhase;
  const history = (await getTranscript(body.attemptId)).map((t) => ({
    role: t.role,
    content: t.content,
  }));

  // Student turn — single-statement insert; unique index defeats double-sends.
  const studentTurnNo = await nextTurnNo(body.attemptId);
  try {
    await db.insert(transcriptTurns).values({
      attemptId: body.attemptId,
      phase,
      turnNo: studentTurnNo,
      role: "student",
      content: body.message,
    });
  } catch {
    return Response.json({ error: "Duplicate turn — resend" }, { status: 409 });
  }

  const handle = await streamPatientResponse({
    caseInput: {
      patient,
      setting: data.case.setting,
      currentPhase: phase,
    },
    history,
    studentMessage: body.message,
    userId: auth.user.id,
  });

  const encoder = new TextEncoder();
  const responseStream = new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        for await (const event of handle.stream) {
          if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
            const text = event.delta.text ?? "";
            buffer += text;
            controller.enqueue(encoder.encode(text));
          }
        }
        if (buffer.trim().length > 0) {
          // Compute the reply's turn number at INSERT time, with a collision
          // retry: fixing it up-front (studentTurnNo+1) let any concurrent
          // write claim the slot and permanently lose a fully-streamed reply.
          for (let tries = 0; tries < 3; tries++) {
            try {
              await db.insert(transcriptTurns).values({
                attemptId: body.attemptId,
                phase,
                turnNo: await nextTurnNo(body.attemptId),
                role: "patient",
                content: buffer,
                usage: handle.usage(),
              });
              break;
            } catch (persistErr) {
              if (tries === 2) console.error("Patient reply persist failed:", persistErr);
            }
          }
        }
        controller.close();
      } catch (err) {
        // The STREAM itself failed (persist failures are handled above and
        // never shown as a fake patient line). Student turn is already saved;
        // the reply can simply be re-asked (INFR-RETRY-02).
        console.error("Patient stream error:", err);
        controller.enqueue(encoder.encode("\n\n[Connection dropped — please ask again]"));
        controller.close();
      }
    },
  });

  return new Response(responseStream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" },
  });
}
