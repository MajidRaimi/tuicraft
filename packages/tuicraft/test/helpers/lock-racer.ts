import { acquireLock } from "../../src/shared/lock-file.ts";

const HOLD_MS = 600;
const [path, startAt] = process.argv.slice(2);
if (!path || !startAt) throw new Error("usage: lock-racer <path> <start-at-ms>");
while (Date.now() < Number(startAt)) await Bun.sleep(1);
process.stdout.write(String(acquireLock(path)));
await Bun.sleep(HOLD_MS);
