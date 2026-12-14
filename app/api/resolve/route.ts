import { Digits, valid } from "../../../packages/sdk";
export async function GET(req: Request) {
  const identifier = new URL(req.url).searchParams.get("identifier") || "";
  if (!valid(identifier))
    return Response.json(
      { error: "Invalid identifier or checksum" },
      { status: 400 },
    );
  try {
    let record = await new Digits().resolve({ identifier });
    return Response.json(
      { identifier, network: "stellar-testnet", record },
      {
        status: record ? 200 : 404,
        headers: {
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  } catch {
    return Response.json({ error: "Stellar RPC unavailable" }, { status: 503 });
  }
}
