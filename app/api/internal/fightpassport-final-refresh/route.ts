import { supabaseAdmin } from "@/app/api/_utils/authz";
import { authorizeFightPassportRefresh } from "@/lib/authorizeFightPassportRefresh";
import { launchOfficialsQueueWorker } from "@/lib/launchOfficialsQueueWorker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    if (!await authorizeFightPassportRefresh(request)) {
      return Response.json({ error: "Geen toegang." }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const matchmakingId = body?.matchmaking_id;
    const runId = body?.controle_run_id;
    if (typeof matchmakingId !== "string" || !uuid.test(matchmakingId) ||
        typeof runId !== "string" || !uuid.test(runId)) {
      return Response.json({ error: "Ongeldige eindcontrole." }, { status: 400 });
    }
    const { data: run, error } = await supabaseAdmin.from("controle_runs").select("id")
      .eq("matchmaking_id", matchmakingId).eq("id", runId).eq("run_type", "official_eindcontrole")
      .eq("status", "running").not("nvb_request_id", "is", null).maybeSingle();
    if (error) throw error;
    if (!run) return Response.json({ error: "Geen actieve NVB-eindcontrole." }, { status: 409 });

    await launchOfficialsQueueWorker();
    return Response.json({ ok: true, mode: "light" }, { status: 202 });
  } catch (error) {
    console.error("Lichte FightPassport-scraper starten mislukt.", error);
    return Response.json({ error: "De lichte FightPassport-scraper kon niet starten." }, { status: 503 });
  }
}