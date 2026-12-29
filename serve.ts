// Local static server for play-testing game/ in a desktop browser.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = join(import.meta.dirname, "game");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg" };
createServer(async (req, res) => {
  const path = normalize(join(root, (req.url || "/").split("?")[0] === "/" ? "index.html" : (req.url || "/").split("?")[0]));
  try {
    const body = await readFile(path);
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("not found");
  }
}).listen(8080, () => console.log("PUSH THE GIANT OUT! at http://localhost:8080"));
