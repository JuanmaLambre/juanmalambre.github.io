import { useState, useRef } from "react";
import { MinusIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { countOf } from "./bill";
import { BUTTON, ICON_BUTTON, INPUT } from "./ui";

const STEP_BUTTON = `${ICON_BUTTON} disabled:pointer-events-none disabled:opacity-30`;

function Count({ participant, onChange }) {
  const count = countOf(participant);
  return (
    <span className="flex shrink-0 items-center">
      <button
        className={STEP_BUTTON}
        aria-label={`${participant.name} cuenta por una persona menos`}
        disabled={count === 1}
        onClick={() => onChange(count - 1)}
      >
        <MinusIcon className="size-4" />
      </button>
      <span
        className={`w-7 text-center text-sm tabular-nums ${count === 1 ? "text-muted" : "font-medium text-primary"}`}
        aria-label={`${participant.name} cuenta por ${count}`}
      >
        ×{count}
      </span>
      <button
        className={STEP_BUTTON}
        aria-label={`${participant.name} cuenta por una persona más`}
        onClick={() => onChange(count + 1)}
      >
        <PlusIcon className="size-4" />
      </button>
    </span>
  );
}

export function Participants({ participants, onAdd, onChange, onRemove }) {
  const nameInputRef = useRef();
  const [name, setName] = useState("");

  const add = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setName("");
    nameInputRef.current?.focus();
  };

  return (
    <>
      {participants.length > 0 && (
        <ul className="mb-4 divide-y divide-border rounded-xl border border-border bg-surface">
          {participants.map((participant) => (
            <li key={participant.id} className="flex items-center gap-2 px-3 py-2">
              <input
                className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-1 text-sm outline-none focus:bg-background"
                aria-label={`Nombre de ${participant.name}`}
                value={participant.name}
                onChange={(event) => onChange(participant.id, { name: event.target.value })}
              />
              <Count participant={participant} onChange={(count) => onChange(participant.id, { count })} />
              <button
                className={`${ICON_BUTTON} hover:text-rose-400`}
                aria-label={`Borrar a ${participant.name}`}
                title="Borrar"
                onClick={() => onRemove(participant.id)}
              >
                <TrashIcon className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="flex gap-3">
        <input
          ref={nameInputRef}
          className={INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nombre"
          aria-label="Nombre del nuevo participante"
          autoFocus={participants.length === 0}
        />
        <button type="submit" className={`${BUTTON} shrink-0`}>
          Agregar
        </button>
      </form>
    </>
  );
}
