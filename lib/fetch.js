// Fetching things other than GitHub and Last.fm: JSON from public APIs, and
// feeds from addresses a visitor supplies, which need more care.
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { CardError } from "./cache.js";

const UA = "kofuda";

/** GET or POST JSON with a timeout. Returns {status, json}; json is {} if unreadable. */
export async function getJson(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { "User-Agent": UA, Accept: "application/json", ...init.headers }, signal: AbortSignal.timeout(7000) });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

const internal = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.168.0.0", 16]]) {
  internal.addSubnet(net, bits, "ipv4");
}
for (const [net, bits] of [["::", 127], ["fc00::", 7], ["fe80::", 10]]) internal.addSubnet(net, bits, "ipv6");

// A public https address: a real host name that does not resolve to this
// machine or a private network.
async function assertPublic(url) {
  const bad = () => new CardError("that address can't be fetched", { cache: 3600 });
  if (url.protocol !== "https:" || url.port || url.username || url.password) throw bad();
  const host = url.hostname;
  if (isIP(host.replace(/^\[|\]$/g, "")) || !host.includes(".") || /\.(local|localhost|internal|lan)$/i.test(host)) throw bad();
  const addresses = await lookup(host, { all: true }).catch(() => []);
  if (!addresses.length || addresses.some((a) => internal.check(a.address, a.family === 6 ? "ipv6" : "ipv4"))) throw bad();
}

/**
 * Fetches text from an address a visitor supplied. https only, public hosts
 * only (checked again on every redirect), and at most `maxBytes` are read.
 */
export async function fetchPublicText(address, { maxBytes = 1_000_000 } = {}) {
  let url = new URL(address);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublic(url);
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": UA, Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*" }, signal: AbortSignal.timeout(6000) });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location"), url);
      continue;
    }
    if (!res.ok || !res.body) throw new CardError("that feed didn't answer", { cache: 300 });

    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      chunks.push(chunk);
      if (size >= maxBytes) break;
    }
    return Buffer.concat(chunks).subarray(0, maxBytes).toString("utf8");
  }
  throw new CardError("that feed redirects too many times", { cache: 3600 });
}
