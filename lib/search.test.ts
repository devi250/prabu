import test from "node:test";
import assert from "node:assert/strict";
import { searchTickets } from "./search.ts";

const sampleTickets = [
  {
    id: 101,
    title: "WiFi not working in Library",
    description: "WiFi issue",
    status: "Open" as const,
    priority: "High" as const,
  },
  {
    id: 102,
    title: "Projector broken in Lab 3",
    description: "Projector issue",
    status: "In progress" as const,
    priority: "Medium" as const,
  },
  {
    id: 104,
    title: "Student portal login error",
    description: "Login issue",
    status: "Open" as const,
    priority: "Medium" as const,
  },
];

test("searching 'lab' finds only the ticket with 'Lab' in its title", () => {
  const results = searchTickets(sampleTickets, "lab");

  assert.equal(results.length, 1);
  assert.equal(results[0].id, 102);
  assert.equal(results[0].title, "Projector broken in Lab 3");
});
