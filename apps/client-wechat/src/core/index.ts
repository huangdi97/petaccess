/**
 * Single public API of the PetAccess static WeChat consumer.
 *
 * Pages require the compiled shared/core.js and talk ONLY to this module:
 * boot with the generated dataset, read state, call actions. No page imports
 * a package directly, touches wx storage, or sees a network call.
 */
import { nowIso, type RuleAction } from "@petaccess/domain-core";
import type { SearchReason } from "@petaccess/static-data";
import {
  DEFAULT_PREFERENCES,
  type ContributionDraft,
  type PersonalObservation,
  type PetProfile,
  type UserPreferences,
} from "@petaccess/storage-adapters";
import {
  animalFromPet,
  createStaticRuntime,
  evaluatePlace,
  type EvaluatedPlace,
  type PlaceBundle,
  type StaticRuntime,
} from "./runtime.ts";
import { FIXTURE_BANNER, datasetWarnings, type BundledDataset } from "./dataset.ts";
import { randomId } from "./format.ts";

export * from "./runtime.ts";
export * from "./dataset.ts";
export * from "./format.ts";
export * from "./state.ts";
