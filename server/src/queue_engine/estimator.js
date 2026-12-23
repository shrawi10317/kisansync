// Pure functions: no database access, so the rules are easy to read and test.

export const REFERENCE_QUANTITY = 20; // quintal: the "standard load" the base time refers to
const QUEUE_STATES = ['booked', 'arrived', 'waiting', 'processing', 'paused'];

const toQuintal = (qty, unit) => (unit === 'kg' ? qty / 100 : unit === 'tonne' ? qty * 10 : qty);

// Bigger loads take longer, clamped so one huge or tiny load cannot distort the queue
export function quantityFactor(qty, unit) {
  const q = toQuintal(Number(qty) || REFERENCE_QUANTITY, unit);
  return Math.min(Math.max(q / REFERENCE_QUANTITY, 0.5), 3);
}

export const serviceMinutes = (baseMinutes, qty, unit) => baseMinutes * quantityFactor(qty, unit);

// How many farmers can be served at the same time
export function effectiveServers({ operationalMachines, availableStaff }) {
  if (availableStaff === null || availableStaff === undefined) return operationalMachines;
  return Math.min(operationalMachines, availableStaff);
}

// entries: one day's queue, sorted by sequence.
// Each: { id, status, quantity, unit, startedAt }
// Returns Map(id -> minutes until that farmer can start).
// Formula: wait = (work ahead) / servers. With N identical farmers of A minutes and
// M servers this is the simple T = (N x A) / M.
export function computeEstimates({ entries, baseMinutes, servers, now = new Date() }) {
  if (!(servers >= 1)) throw new Error('computeEstimates needs at least one server');
  const result = new Map();
  let workAhead = 0;
  for (const e of entries) {
    if (!QUEUE_STATES.includes(e.status)) continue; // completed, cancelled and missed do not count
    const service = serviceMinutes(baseMinutes, e.quantity, e.unit);
    if (e.status === 'processing' || e.status === 'paused') {
      const elapsed = e.startedAt ? (now - new Date(e.startedAt)) / 60000 : 0;
      result.set(e.id, 0);
      workAhead += Math.max(service - elapsed, 1); // only the remaining time counts
    } else {
      result.set(e.id, Math.ceil(workAhead / servers));
      workAhead += service;
    }
  }
  return result;
}