export const APP_NAME_PATTERN = /^[a-zA-Z0-9][\w-]*$/;

export function titleFromName(name: string): string {
  const words = name.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function starterApp(name: string): string {
  const title = titleFromName(name);
  return `title: ${title}
description: A live plan the agent updates as it works, with a decision gate.
sources:
  steps:
    push:
      - { title: Understand the task, status: done }
      - { title: Make the change, status: active }
      - { title: Verify and report, status: todo }
  branch:
    cmd: git branch --show-current
    every: 10s
    parse: text
layout:
  - heading: { text: ${title} }
  - callout:
      tone: info
      text: "Update the steps with: tuicraft push steps '[{\\"title\\":\\"Make the change\\",\\"status\\":\\"done\\"}]'"
  - columns:
      - card:
          title: Plan
          children:
            - steps: { bind: steps }
      - card:
          title: Branch
          children:
            - text: { bind: branch }
  - approve:
      prompt: Ready to continue?
      send: Approved, continue
      reject: Hold on, do not continue yet
      approveLabel: Continue
      rejectLabel: Hold
`;
}
