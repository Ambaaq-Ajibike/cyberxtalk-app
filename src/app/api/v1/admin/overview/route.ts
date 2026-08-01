import { NextResponse } from "next/server";
import { requireAdministrator } from "@/application/identity/get-principal";
import { container } from "@/composition/container";
import { withApiLogging } from "@/lib/api-response";

export async function GET(request: Request): Promise<Response> {
  return withApiLogging(request, "get-admin-overview", async () => {
    const principal = await requireAdministrator();
    return NextResponse.json(await container.reports.adminOverview(principal));
  });
}
