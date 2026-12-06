import "server-only";
import { NextResponse } from "next/server";
import { ConfigError } from "@/lib/env.server";

/* One place where an unexpected throw becomes an answer.

   Two failures look identical to a visitor — a blank 500 — but they are not
   the same thing. A missing environment variable means the site is not
   finished; a real error means something broke. Saying which costs nothing
   and saves an hour of guessing, and neither message leaks what went wrong
   internally. */
export function guard(handler: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof ConfigError) {
        console.error("request refused: missing", e.varName);
        return NextResponse.json(
          { error: "this site is not finished being set up yet. please try again later." },
          { status: 503 },
        );
      }
      console.error("unhandled route error", e);
      return NextResponse.json(
        { error: "something went wrong. nothing was lost — please try again." },
        { status: 500 },
      );
    }
  };
}
