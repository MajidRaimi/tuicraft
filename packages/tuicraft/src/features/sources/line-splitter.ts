export interface LineSplitter {
  push(chunk: Buffer | string): void;
  end(): void;
}

export function splitLines(onLine: (line: string) => void): LineSplitter {
  let pending = "";
  const emit = (line: string) => onLine(line.endsWith("\r") ? line.slice(0, -1) : line);
  return {
    push(chunk) {
      pending += chunk.toString();
      let index = pending.indexOf("\n");
      while (index >= 0) {
        emit(pending.slice(0, index));
        pending = pending.slice(index + 1);
        index = pending.indexOf("\n");
      }
    },
    end() {
      if (pending) emit(pending);
      pending = "";
    },
  };
}
