import type { PaymentStatus, RequestStatus } from "@prisma/client";
import {
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_TONE,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_ORDER,
  REQUEST_STATUS_TONE,
} from "@/lib/status";
import { formatDateTime } from "@/lib/dates";

export function RequestBadge({ status }: { status: RequestStatus }) {
  return <span className={`badge ${REQUEST_STATUS_TONE[status]}`}>{REQUEST_STATUS_LABEL[status]}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge ${PAYMENT_STATUS_TONE[status]}`}>{PAYMENT_STATUS_LABEL[status]}</span>;
}

/** خط زمني للحالة: المراحل المكتملة ذهبية، والحالية متوهجة. */
export function StatusTimeline({
  status,
  events,
}: {
  status: RequestStatus;
  events: { status: RequestStatus; createdAt: Date }[];
}) {
  const currentIdx = REQUEST_STATUS_ORDER.indexOf(status);
  const when = new Map<RequestStatus, Date>();
  for (const e of events) when.set(e.status, e.createdAt);

  return (
    <ol className="relative grid gap-0">
      {REQUEST_STATUS_ORDER.map((s, i) => {
        const done = i < currentIdx;
        const current = i === currentIdx;
        const last = i === REQUEST_STATUS_ORDER.length - 1;
        return (
          <li key={s} className="relative grid grid-cols-[28px_1fr] gap-3 pb-5">
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute right-[13px] top-7 h-[calc(100%-1.25rem)] w-px ${done ? "bg-gold-400/60" : "bg-white/10"}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative mt-1 grid h-7 w-7 place-items-center rounded-full border text-xs ${
                current
                  ? "border-gold-300 bg-gold-400 text-night-900 shadow-glow"
                  : done
                    ? "border-gold-400/60 bg-gold-400/15 text-gold-300"
                    : "border-white/15 bg-night-900 text-mist-400"
              }`}
            >
              {done ? "✓" : i + 1}
            </span>
            <div className="min-w-0">
              <p className={`font-display font-semibold ${current ? "text-gold-200" : done ? "text-mist-100" : "text-mist-400"}`}>
                {REQUEST_STATUS_LABEL[s]}
                {current && <span className="sr-only"> (الحالة الحالية)</span>}
              </p>
              {when.get(s) && (done || current) ? (
                <p className="text-xs text-mist-400">{formatDateTime(when.get(s)!)}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
