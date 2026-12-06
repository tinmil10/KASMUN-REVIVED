/* The checker with the provider stubbed: what happens to whatever a model
   hands back, and the promise that nothing is ever auto-rejected. */
import { judgeApplication } from "../src/lib/ai";
import type { AiSettings } from "../src/lib/types";

const S: AiSettings = {
  enabled: true, model: "stub", autoAcceptRoles: ["delegate"],
  firstTimerFairness: true, showRationaleToApplicant: false,
};

let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`${c ? "  ok  " : "FAIL  "}${n}${x ? `  — ${x}` : ""}`); if (!c) failed++; };

function stub(content: string, status = 200) {
  globalThis.fetch = (async () => new Response(
    JSON.stringify({ choices: [{ message: { content } }] }),
    { status, headers: { "content-type": "application/json" } },
  )) as typeof fetch;
}
const ANSWERS = { motivation: "I want to learn to argue well.", exp: "" };

const run = () => judgeApplication("delegate", ANSWERS, S);

console.log("\nparsing what the provider returns");
stub('{"verdict":"accept","rationale":"Own words, answers the question.","flags":[]}');
let r = await run();
ok("a clear accept is an accept", r?.verdict === "accept", String(r?.verdict));
ok("the rationale comes through", r?.rationale.startsWith("Own words") === true);

stub('```json\n{"verdict":"review","rationale":"Two answers blank.","flags":["blank answers"]}\n```');
r = await run();
ok("a fenced reply still parses", r?.verdict === "review", String(r?.verdict));
ok("flags come through", r?.flags[0] === "blank answers");

stub('Here you go: {"verdict":"accept","rationale":"x","flags":[]} hope that helps');
ok("prose around the JSON still parses", (await run())?.verdict === "accept");

console.log("\nrefusing to trust the verdict");
for (const [label, body] of [
  ["a reject becomes review", '{"verdict":"reject","rationale":"x","flags":[]}'],
  ["a misspelling becomes review", '{"verdict":"Accept ","rationale":"x","flags":[]}'],
  ["a missing verdict becomes review", '{"rationale":"x","flags":[]}'],
  ["a number becomes review", '{"verdict":92,"rationale":"x","flags":[]}'],
  ["a nested object becomes review", '{"verdict":{"v":"accept"},"rationale":"x","flags":[]}'],
  ["an old-style score becomes review", '{"motivation":25,"skills":20,"rationale":"x"}'],
] as const) {
  stub(body);
  const got = (await run())?.verdict;
  ok(label, got === "review", String(got));
}

stub('{"verdict":"accept","rationale":42,"flags":"nope"}');
r = await run();
ok("a non-string rationale becomes empty", r?.rationale === "");
ok("non-array flags become empty", r?.flags.length === 0);

console.log("\nwhen things go wrong");
stub("I am not going to answer that.");
ok("a non-JSON reply throws so the caller can queue the application",
  await run().then(() => false, () => true));
stub("{}", 500);
ok("a provider error throws", await run().then(() => false, () => true));
stub('{"verdict":"accept","rationale":"x","flags":[]}');
ok("checking off returns null", (await judgeApplication("delegate", ANSWERS, { ...S, enabled: false })) === null);

console.log("\nthe guarantee");
let everRejected = false;
for (const body of [
  '{"verdict":"accept"}', '{"verdict":"review"}', '{"verdict":"reject"}',
  '{"verdict":"rejected"}', '{"verdict":""}', '{"verdict":null}', '{}',
]) {
  stub(body);
  const v = (await run())?.verdict;
  if (v !== "accept" && v !== "review") everRejected = true;
}
ok("no reply produces anything but accept or review", !everRejected);

console.log("\nthere is no grade");
stub('{"verdict":"accept","rationale":"x","flags":[]}');
const keys = Object.keys((await run()) ?? {}).sort().join(",");
ok("the judgement carries no score or breakdown", keys === "flags,model,rationale,verdict", keys);

console.log(failed === 0 ? "\nall checks passed\n" : `\n${failed} CHECK(S) FAILED\n`);
process.exit(failed === 0 ? 0 : 1);
