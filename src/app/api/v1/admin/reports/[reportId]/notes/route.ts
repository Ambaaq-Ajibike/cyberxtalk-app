import { NextResponse } from "next/server";
import { requireAdministrator } from "@/application/identity/get-principal";
import { container } from "@/composition/container";
import { withApiLogging } from "@/lib/api-response";
import { internalNoteSchema } from "@/validation/reports";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "add-internal-note", async (correlationId) => {
    const principal = await requireAdministrator();
    const { reportId } = await context.params;
    const input = internalNoteSchema.parse(await request.json());
    await container.reports.addInternalNote(principal, {
      reportId,
      content: input.content,
      correlationId,
    });
    return NextResponse.json({ success: true }, { status: 201 });
  });
}
