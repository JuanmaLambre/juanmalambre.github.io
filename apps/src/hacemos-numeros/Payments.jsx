import { AmountInput } from "./AmountInput";
import { formatMoney, parseMoney } from "./money";

const AMOUNT_INPUT =
  "w-32 rounded-lg border bg-background px-2 py-1 text-right text-sm outline-none focus:border-primary";

// `total` is null while nobody has a valid payment yet.
export function Payments({ participants, payments, total, onChange }) {
  return (
    <>
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {participants.map((participant) => {
          const value = payments[participant.id] ?? "";
          const invalid = value.trim() !== "" && parseMoney(value) === null;
          return (
            <li key={participant.id} className="flex items-center gap-3 px-3 py-2">
              <label htmlFor={`paid-${participant.id}`} className="min-w-0 flex-1 truncate text-sm">
                {participant.name}
              </label>
              <AmountInput
                id={`paid-${participant.id}`}
                className={`${AMOUNT_INPUT} ${invalid ? "border-rose-400" : "border-border"}`}
                value={value}
                onChange={(amount) => onChange(participant.id, amount)}
              />
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">
        {total === null
          ? "Poné cuánto pagó cada uno: la suma es el total de la cuenta."
          : `Total de la cuenta: ${formatMoney(total)}`}
      </p>
    </>
  );
}
