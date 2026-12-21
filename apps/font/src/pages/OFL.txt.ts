import type { APIRoute } from "astro";
import { licenceBytes } from "../lib/specimen";

/** The licence of the fonts: the file `@forgeron/font` ships, the notices of every family and the OFL. */
export const GET: APIRoute = () =>
  new Response(licenceBytes(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
