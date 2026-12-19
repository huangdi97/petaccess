/**
 * Single public API of the PetAccess static WeChat consumer.
 *
 * Pages require the compiled shared/core.js and talk ONLY to this module: boot
 * with the generated dataset, read state, call actions. No page imports a
 * package directly, touches wx storage, or makes a network call.
 *
 * The implementation lives in state.ts (application state machine), runtime.ts
 * (repositories + evaluation), dataset.ts (bundled bundle) and format.ts
 * (labels + ids); this file is the stable surface the pages compile against.
 */
export * from "./runtime.ts";
export * from "./dataset.ts";
export * from "./format.ts";
export * from "./state.ts";
export * from "./coords.ts";
export {
  visitKinds,
  periods,
  seenAnimals,
  origins,
  issue,
  newVisit,
  fact,
  draftFor,
  packageVisit,
  outcome,
  readReceipt,
  leads,
  labelOfKind,
  privateOnly,
} from "@petaccess/storage-adapters";
