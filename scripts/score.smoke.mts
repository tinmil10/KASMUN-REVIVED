/* The scoring path with the provider stubbed: what happens to whatever a model
   hands back, and the promise that nothing is ever auto-rejected. */
import { scoreApplication } from "../src/lib/ai";
import type { AiSettings } from "../src/lib/types";

const S: AiSettings = {
  enabled: true, model: "stub", threshold: 80, autoAcceptRoles: ["delegate"],
  firstTimerFairness: true, showRationaleToApplicant: false,
  weights: { motivation: 25, committeeReasoning: 20, situational: 25, skills: 20, experience: 10 },
};

let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`${c ? "  ok  " : "FAIL  "}${n}${x ? `  — ${x}` : ""}`); if (!c) failed++; };

function stub(content: string, status = 200) {
  globalThis.fetch = (async () => new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status, headers: { "content-type": "application/json" } },
  )) as typeof fetch;
}
const ANSWERS = { motivation: "I want to learn to argue well.", experience: "" };

const run = () => scoreApplication("delegate", ANSWERS, S);

console.log("\nparsing what the provider returns");
stub('{"motivation":25,"committeeReasoning":20,"situational":25,"skills":20,"experience":10,"rationale":"Strong.","flags":[]}');
let r = await run();
ok("a perfect card scores 100", r?.score === 100, String(r?.score));
ok("and is accepted", r?.verdict === "accept");

stub('```json\n{"motivation":12,"committeeReasoning":10,"situational":12,"skills":10,"experience":5,"rationale":"Thin.","flags":["vague"]}\n```');
r = await run();
ok("a fenced reply still parses", r?.score === 49, String(r?.score));
ok("below the threshold goes to the board, not rejected", r?.verdict === "review");
ok("flags come through", r?.flags[0] === "vague");

stub('Here you go: {"motivation":25,"committeeReasoning":20,"situational":25,"skills":20,"experience":10,"rationale":"x","flags":[]} hope that helps');
ok("prose around the JSON still parses", (await run())?.score === 100);

console.log("\nrefusing to trust the numbers");
stub('{"motivation":999,"committeeReasoning":-5,"situational":"ten","skills":null,"experience":10,"rationale":"x","flags":[]}');
r = await run();
ok("over-max is clamped to the weight", r?.breakdown.motivation === 25, String(r?.breakdown.motivation));
ok("negative becomes 0", r?.breakdown.committeeReasoning === 0);
ok("a string becomes 0", r?.breakdown.situational === 0);
ok("null becomes 0", r?.breakdown.skills === 0);
ok("the total is still a sane percentage", r?.score === 35, String(r?.score));

console.log("\nwhen things go wrong");
stub('{"motivation":25}');
r = await run();
ok("missing dimensions do not throw", r?.score === 25, String(r?.score));
stub("I am not going to answer that.");
ok("a non-JSON reply throws so the caller can queue the application",
  await run().then(() => false, () => true));
stub("{}", 500);
ok("a provider error throws", await run().then(() => false, () => true));
stub('{"motivation":25,"committeeReasoning":20,"situational":25,"skills":20,"experience":10,"rationale":"x","flags":[]}');
ok("scoring off returns null", (await scoreApplication("delegate", ANSWERS, { ...S, enabled: false })) === null);

console.log("\nthe guarantee");
let everRejected = false;
for (const score of [0, 1, 40, 79, 80, 100]) {
  const n = Math.round(score / 4);
  stub(`{"motivation":${n},"committeeReasoning":${n},"situational":${n},"skills":${n},"experience":${n},"rationale":"x","flags":[]}`);
  const v = (await run())?.verdict;
  if (v !== "accept" && v !== "review") everRejected = true;
}
ok("no input produces anything but accept or review", !everRejected);

console.log(failed === 0 ? "\nall checks passed\n" : `\n${failed} CHECK(S) FAILED\n`);
process.exit(failed === 0 ? 0 : 1);
