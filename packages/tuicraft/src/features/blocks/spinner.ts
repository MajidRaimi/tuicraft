export const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

export const spin = (tick: number) => SPINNER[tick % SPINNER.length] ?? "⠋";
