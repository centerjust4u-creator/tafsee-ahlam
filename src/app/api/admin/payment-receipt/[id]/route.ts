import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { db } from "@/lib/db";
import { requireAdmin } from "@/server/auth/admin";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();

  const { id } = await params;

  if (!/^[a-z0-9]{10,40}$/.test(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const payment = await db.payment.findUnique({
    where: { id },
    select: { receiptUrl: true },
  });

  if (!payment?.receiptUrl) {
    return new NextResponse("Receipt not found", { status: 404 });
  }

  const blob = await get(payment.receiptUrl, {
    access: "private",
  });

  if (!blob?.stream) {
    return new NextResponse("Receipt not found", { status: 404 });
  }

  return new NextResponse(blob.stream, {
    headers: {
      "Content-Type": blob.blob.contentType || "application/octet-stream",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
