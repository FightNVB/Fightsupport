import { POST } from "../route";
import { authorizeFightPassportRefresh } from "@/lib/authorizeFightPassportRefresh";
import { launchOfficialsQueueWorker } from "@/lib/launchOfficialsQueueWorker";
import { supabaseAdmin } from "@/app/api/_utils/authz";

jest.mock("@/lib/authorizeFightPassportRefresh", () => ({ authorizeFightPassportRefresh: jest.fn() }));
jest.mock("@/lib/launchOfficialsQueueWorker", () => ({ launchOfficialsQueueWorker: jest.fn() }));
jest.mock("@/app/api/_utils/authz", () => ({ supabaseAdmin: { from: jest.fn() } }));

const matchmaking = "10000000-0000-4000-8000-000000000001";
const run = "10000000-0000-4000-8000-000000000002";
const request = () => new Request("https://fightsupport.invalid/api/internal/fightpassport-final-refresh", {
  method: "POST",
  body: JSON.stringify({ matchmaking_id: matchmaking, controle_run_id: run }),
});

test("alleen een actieve NVB-eindcontrole kan de afzonderlijke lichte worker starten", async () => {
  const authorize = jest.mocked(authorizeFightPassportRefresh);
  const launch = jest.mocked(launchOfficialsQueueWorker);
  authorize.mockResolvedValueOnce(null);
  expect((await POST(request())).status).toBe(403);
  expect(launch).not.toHaveBeenCalled();

  const filters = new Map<string, unknown>();
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn(function (this: unknown, key: string, value: unknown) {
      filters.set(key,value);
      return this;
    }),
    not: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn().mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: { id: run }, error: null }),
  };
  jest.mocked(supabaseAdmin.from).mockImplementation((table: string) => {
    expect(table).toBe("controle_runs");
    return query as unknown as ReturnType<typeof supabaseAdmin.from>;
  });
  authorize.mockResolvedValue({ id: "fixture", permissions: ["fightpassport:refresh"] });
  expect((await POST(request())).status).toBe(409);
  expect(launch).not.toHaveBeenCalled();

  const response = await POST(request());
  expect(response.status).toBe(202);
  expect(await response.json()).toEqual({ ok: true, mode: "light" });
  expect(query.not).toHaveBeenCalledWith("nvb_request_id", "is", null);
  expect(Object.fromEntries(filters)).toEqual({
    matchmaking_id: matchmaking, id: run, run_type: "official_eindcontrole", status: "running",
  });
  expect(launch).toHaveBeenCalledTimes(1);
});