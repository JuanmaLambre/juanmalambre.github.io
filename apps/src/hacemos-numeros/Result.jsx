import { useState } from "react";
import { ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import { formatMoney } from "./money";
import { countOf, settleDebts, transfersText } from "./bill";
import { CARD } from "./ui";

const HEADING = "text-sm uppercase tracking-wide text-muted";

function Person({ person, showBreakdown }) {
  return (
    <li className="px-4 py-3">
      <div className="flex items-baseline justify-between gap-4">
        <span>
          {person.participant.name}
          {countOf(person.participant) > 1 && (
            <span className="ml-2 text-xs text-muted">×{countOf(person.participant)}</span>
          )}
        </span>
        <span className="font-medium">{formatMoney(person.owes)}</span>
      </div>
      {showBreakdown && person.breakdown.length > 0 && (
        <p className="mt-1 text-xs text-muted">
          {person.breakdown.map((part) => `${part.name} ${formatMoney(part.amount)}`).join(" + ")}
        </p>
      )}
    </li>
  );
}

// The clipboard is refused outside https and when the page is not focused.
function CopyButton({ text }) {
  const [status, setStatus] = useState(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copiado");
    } catch {
      setStatus("No se pudo copiar");
    }
    setTimeout(() => setStatus(null), 2000);
  };

  return (
    <button className="flex items-center gap-1 text-sm text-muted hover:text-foreground" onClick={copy}>
      <ClipboardDocumentIcon className="size-4" />
      <span aria-live="polite">{status ?? "Copiar"}</span>
    </button>
  );
}

function Transfers({ transfers }) {
  if (transfers.length === 0)
    return <p className="text-sm text-muted">Cada uno pagó lo suyo: nadie le debe a nadie.</p>;

  return (
    <ul className="space-y-3">
      {transfers.map((transfer, i) => (
        <li key={i} className={`${CARD} flex items-baseline justify-between gap-4`}>
          <span>
            <strong className="font-medium">{transfer.from.name}</strong>
            <span className="mx-2 text-muted">→</span>
            <strong className="font-medium">{transfer.to.name}</strong>
          </span>
          <span className="shrink-0 font-medium text-primary">{formatMoney(transfer.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Result({ bill, hasExtras }) {
  const transfers = settleDebts(bill.balances);

  return (
    <div className="space-y-8">
      <section>
        <h2 className={`${HEADING} mb-3`}>Totales individuales</h2>
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {bill.people.map((person) => (
            <Person key={person.participant.id} person={person} showBreakdown={hasExtras} />
          ))}
        </ul>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className={HEADING}>Para quedar a mano</h2>
          {transfers.length > 0 && <CopyButton text={transfersText(transfers)} />}
        </div>
        <Transfers transfers={transfers} />
      </section>
    </div>
  );
}
