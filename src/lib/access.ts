/** قاعدة الصلاحية الوحيدة لعرض طلب للزائر. الرقم المرجعي وحده لا يكفي أبدًا. */
export type SessionLike = { verifiedEmail: string | null; grantedRequestIds: string[] };

export function canAccessRequest(
  session: SessionLike | null,
  request: { id: string; email: string | null },
): boolean {
  if (!session) return false;
  if (session.grantedRequestIds.includes(request.id)) return true;
  if (session.verifiedEmail && request.email && session.verifiedEmail === request.email.toLowerCase())
    return true;
  return false;
}
