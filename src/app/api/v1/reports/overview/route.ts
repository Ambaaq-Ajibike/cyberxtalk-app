import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireVerifiedPrincipal } from "@/application/identity/get-principal";
import { withApiLogging } from "@/lib/api-response";

export async function GET(request: Request): Promise<Response> {
  return withApiLogging(request, "get-reporter-overview", async () => {
    const principal = await requireVerifiedPrincipal();
    const overview = await container.reports.overview(principal);
    return NextResponse.json(overview);
  });
}
