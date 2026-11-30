import type { en } from "./en";

/** Every key in the catalogue. English is the source, so its keys are the contract. */
export type MessageKey = keyof typeof en;
