import React from "react";
import { render } from "ink";
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/ink/schema";
import { standardComponentDefinitions, standardActionDefinitions } from "@json-render/ink/catalog";
import { defineRegistry, createRenderer, createStateStore } from "@json-render/ink";
import { stepsAt, sessionRows, onEvery } from "../shared/demo.ts";

const catalog = defineCatalog(schema, {
  components: { ...standardComponentDefinitions },
  actions: standardActionDefinitions,
});
const { registry } = defineRegistry(catalog, { components: {} });
const JsonApp = createRenderer(catalog, registry);

const spec = {
  root: "page",
  elements: {
    page: {
      type: "Box",
      props: { flexDirection: "column", padding: 1, gap: 1 },
      children: ["title", "callout", "row", "confirm", "answer"],
    },
    title: { type: "Heading", props: { text: "A · json-render + Ink", level: "h1", color: "#A98BFF" }, children: [] },
    callout: {
      type: "Callout",
      props: { type: "info", title: "Auth rollout", content: "Steps advance every 3s (agent push). The table is live from rex." },
      children: [],
    },
    row: { type: "Box", props: { flexDirection: "row", gap: 2 }, children: ["plan", "sessions"] },
    plan: { type: "Card", props: { title: "Plan" }, children: ["timeline"] },
    timeline: { type: "Timeline", props: { items: { $state: "/steps" } }, children: [] },
    sessions: { type: "Card", props: { title: "Rex sessions" }, children: ["table"] },
    table: {
      type: "Table",
      props: {
        columns: [
          { key: "project", header: "Project" },
          { key: "tabs", header: "Tabs" },
        ],
        rows: { $state: "/rows" },
      },
      children: [],
    },
    confirm: {
      type: "ConfirmInput",
      props: { message: "Ship phase 2?", yesLabel: "Ship", noLabel: "Hold" },
      on: {
        confirm: { action: "setState", params: { statePath: "/answer", value: "Sent to agent: Approved phase 2" } },
        deny: { action: "setState", params: { statePath: "/answer", value: "Sent to agent: Hold phase 2" } },
      },
      children: [],
    },
    answer: { type: "StatusLine", props: { text: { $state: "/answer" }, status: "success" }, children: [] },
  },
};

const toTimeline = (progress: number) =>
  stepsAt(progress).map((s) => ({
    title: s.title,
    description: null,
    date: null,
    status: s.status === "done" ? "completed" : s.status === "active" ? "current" : "upcoming",
  }));

const store = createStateStore({ steps: toTimeline(0), rows: [], answer: "Press Y or N" });
let progress = 0;
onEvery(3000, () => store.set("/steps", toTimeline(progress++)));
onEvery(4000, () => {
  sessionRows().then((rows) => store.set("/rows", rows), () => undefined);
});

render(<JsonApp spec={spec} store={store} />);
