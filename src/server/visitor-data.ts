import "server-only";
import { db } from "@/lib/db";
import { REFERENCE_PATTERN } from "@/lib/crypto";
import { canAccessRequest } from "@/lib/access";
import { getVisitorSession } from "@/server/auth/visitor";

/** طلبات الزائر الحالي فقط: ما منحته روابط الوصول + ما يطابق بريده المُتحقق منه. */
export async function listMyRequests() {
  const session = await getVisitorSession();
  if (!session) return { session: null, requests: [] };
  const or = [
    ...(session.grantedRequestIds.length ? [{ id: { in: session.grantedRequestIds } }] : []),
    ...(session.verifiedEmail ? [{ email: session.verifiedEmail }] : []),
  ];
  if (!or.length) return { session, requests: [] };
  const requests = await db.dreamRequest.findMany({
    where: { OR: or },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      reference: true,
      title: true,
      status: true,
      createdAt: true,
      interpretationAt: true,
      service: { select: { name: true } },
    },
  });
  return { session, requests };
}

/** طلب واحد للزائر — يُرجع null في كل حالات عدم الصلاحية دون تمييز. */
export async function getMyRequest(reference: string) {
  const ref = reference.toUpperCase();
  if (!REFERENCE_PATTERN.test(ref)) return null;
  const session = await getVisitorSession();
  if (!session) return null;
  const request = await db.dreamRequest.findUnique({
    where: { reference: ref },
    include: {
      service: { select: { name: true } },
      events: { orderBy: { createdAt: "asc" }, select: { status: true, createdAt: true } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!request || !canAccessRequest(session, request)) return null;
  return request;
}
