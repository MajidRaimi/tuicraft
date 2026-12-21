import { stripVTControlCharacters } from "node:util";

const CONTROL_CHARACTERS = /\p{Cc}/gu;
const BIDI_CONTROLS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
const WHITESPACE_RUNS = /\s+/g;

export function agentText(text: string): string {
  return stripVTControlCharacters(text)
    .replace(CONTROL_CHARACTERS, " ")
    .replace(BIDI_CONTROLS, "")
    .replace(WHITESPACE_RUNS, " ")
    .trim();
}
