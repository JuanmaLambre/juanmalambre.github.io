import { formatMoney } from "./money.js";

// Splits an amount without losing cents, each id taking as many parts as
// `sharesOf` says: the leftover cents go to the first ones, so $100 between 3
// is 33,34 / 33,33 / 33,33.
export function splitByShares(amount, ids, sharesOf = () => 1) {
  const totalShares = ids.reduce((sum, id) => sum + sharesOf(id), 0);
  if (totalShares === 0) return new Map();
  const parts = ids.map((id) => Math.floor((amount * sharesOf(id)) / totalShares));
  let leftover = amount - parts.reduce((sum, part) => sum + part, 0);
  return new Map(ids.map((id, i) => [id, parts[i] + (leftover-- > 0 ? 1 : 0)]));
}

// Somebody can stand for several people who are not in the list (their family,
// say): they take that many parts of whatever they share.
export const countOf = (participant) => participant.count ?? 1;

// A group expense whose participants were all removed falls back to everyone:
// its amount is still part of the total and somebody has to pay for it.
const sharersOf = (extra, ids) => {
  const sharers = ids.filter((id) => extra.participantIds.includes(id));
  return sharers.length > 0 ? sharers : ids;
};

// Every amount in `payments` and `extras` is in cents. The total of the bill
// is what was paid between everybody. What is not a group expense is the common
// part, split between everybody by how many people each one counts for. Returns null when there is nothing to
// split yet.
export function computeBill({ participants, payments, extras }) {
  const ids = participants.map((participant) => participant.id);
  const counts = new Map(participants.map((participant) => [participant.id, countOf(participant)]));
  const sharesOf = (id) => counts.get(id);
  const total = ids.reduce((sum, id) => sum + (payments[id] ?? 0), 0);
  if (total === 0) return null;

  const extrasTotal = extras.reduce((sum, extra) => sum + extra.amount, 0);
  if (extrasTotal > total) return { error: "Los gastos grupales suman más que lo que se pagó." };

  const common = total - extrasTotal;
  const owes = splitByShares(common, ids, sharesOf);
  const breakdown = new Map(ids.map((id) => [id, [{ name: "Parte común", amount: owes.get(id) }]]));

  for (const extra of extras) {
    for (const [id, amount] of splitByShares(extra.amount, sharersOf(extra, ids), sharesOf)) {
      owes.set(id, owes.get(id) + amount);
      breakdown.get(id).push({ name: extra.name, amount });
    }
  }

  const people = participants.map((participant) => ({
    participant,
    owes: owes.get(participant.id),
    paid: payments[participant.id] ?? 0,
    breakdown: breakdown.get(participant.id).filter((part) => part.amount > 0),
  }));

  return {
    total,
    common,
    people,
    balances: people.map((person) => ({ participant: person.participant, balance: person.paid - person.owes })),
  };
}

// Greedy settlement: the biggest debtor pays the biggest creditor, repeat. It
// is not always the theoretical minimum number of transfers, but it never
// needs more than one per person.
export function settleDebts(balances) {
  const byAmount = (a, b) => b.amount - a.amount;
  const creditors = balances
    .filter((entry) => entry.balance > 0)
    .map((entry) => ({ participant: entry.participant, amount: entry.balance }))
    .sort(byAmount);
  const debtors = balances
    .filter((entry) => entry.balance < 0)
    .map((entry) => ({ participant: entry.participant, amount: -entry.balance }))
    .sort(byAmount);

  const transfers = [];
  let debtor = 0;
  let creditor = 0;
  while (debtor < debtors.length && creditor < creditors.length) {
    const amount = Math.min(debtors[debtor].amount, creditors[creditor].amount);
    transfers.push({ from: debtors[debtor].participant, to: creditors[creditor].participant, amount });
    debtors[debtor].amount -= amount;
    creditors[creditor].amount -= amount;
    if (debtors[debtor].amount === 0) debtor++;
    if (creditors[creditor].amount === 0) creditor++;
  }
  return transfers;
}

// The transfers as plain text, one per line, to paste in a chat.
export const transfersText = (transfers) =>
  transfers.map((transfer) => `${transfer.from.name} → ${transfer.to.name}: ${formatMoney(transfer.amount)}`).join("\n");
