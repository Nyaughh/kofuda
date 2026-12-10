// Local dev server: serves public/ and runs the api/ handlers the way Vercel
// does. Reads .env.local; with no GITHUB_TOKEN it borrows the GitHub CLI login.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
if (existsSync(join(root, ".env.local"))) process.loadEnvFile(join(root, ".env.local"));
if (!process.env.GITHUB_TOKEN) {
  try {
    process.env.GITHUB_TOKEN = execSync("gh auth token", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    console.log("No GITHUB_TOKEN set, using the GitHub CLI login.");
  } catch {
    console.warn("No GITHUB_TOKEN and no GitHub CLI login: GitHub cards will show an error.");
  }
}

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
const port = Number(process.env.PORT) || 4321;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  try {
    const api = url.pathname.match(/^\/api\/([\w-]+)\/?$/);
    if (api) {
      const file = join(root, "api", `${api[1]}.js`);
      if (!existsSync(file)) return res.writeHead(404).end("not found");
      const { GET } = await import(pathToFileURL(file).href);
      const out = await GET(new Request(url));
      // Vercel's CDN consumes the caching directives; locally nothing should cache.
      res.writeHead(out.status, { ...Object.fromEntries(out.headers), "cache-control": "no-store" });
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const path = normalize(url.pathname === "/" ? "/index.html" : url.pathname);
    const file = join(root, "public", path);
    if (!file.startsWith(join(root, "public")) || !existsSync(file)) return res.writeHead(404).end("not found");
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch (err) {
    console.error(err);
    res.writeHead(500).end("error");
  }
}).listen(port, () => console.log(`kofuda dev server: http://localhost:${port}`));
