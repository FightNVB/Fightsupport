import crypto from "node:crypto";
import { supabaseAdmin } from "@/app/api/_utils/authz";

export async function authorizeFightPassportRefresh(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const { data, error } = await supabaseAdmin.schema("nvb_platform").from("service_api_tokens")
    .select("id,permissions").eq("token_hash", hash).eq("active", true).maybeSingle();
  if (error) throw new Error("Service-token kon niet worden gecontroleerd.");
  if (!data || !Array.isArray(data.permissions)) return null;
  // Bestaande writer-token blijft bruikbaar tijdens de overgang; nieuwe tokens kunnen
  // beperkt worden tot alleen refresh.
  if (!data.permissions.includes("fightpassport:refresh") && !data.permissions.includes("fightpassport:writer")) return null;
  await supabaseAdmin.schema("nvb_platform").from("service_api_tokens")
    .update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return data;
}