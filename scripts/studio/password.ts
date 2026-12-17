/*
 * npm run studio:password
 * Sets the studio's password. Asks for it twice without showing it, and writes only what scrypt
 * makes of it to .env.local, with the secret that signs the studio's passes.
 */
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { hashPassword } from "../../src/lib/studio/auth.ts";

const FILE = new URL("../../.env.local", import.meta.url);

const ask = (question: string) =>
  new Promise<string>((done) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      console.error("Run this in a terminal of your own, so the password can be typed.");
      process.exit(1);
    }
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let typed = "";
    const onKeys = (keys: string) => {
      for (const k of keys) {
        if (k === "\u0003") process.exit(1); // ctrl c
        if (k === "\r" || k === "\n") {
          stdin.off("data", onKeys);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write("\n");
          return done(typed);
        }
        if (k === "\u007f" || k === "\b") typed = typed.slice(0, -1);
        else if (k >= " ") typed += k;
      }
    };
    stdin.on("data", onKeys);
  });

const password = await ask("New studio password (12 characters or more, it won't show as you type): ");
if (password.length < 12) {
  console.error("That is under 12 characters. Nothing was changed. Four or five random words work well.");
  process.exit(1);
}
if ((await ask("The same again: ")) !== password) {
  console.error("Those two were different. Nothing was changed.");
  process.exit(1);
}

let file = "";
try {
  file = readFileSync(FILE, "utf8");
} catch {}
const set = (name: string, value: string) => {
  const line = `${name}=${value}`;
  const there = new RegExp(`^${name}=.*$`, "m");
  file = there.test(file) ? file.replace(there, line) : `${file.replace(/\n*$/, "\n")}${line}\n`;
};
set("STUDIO_PASSWORD_HASH", await hashPassword(password));
if (!/^STUDIO_SECRET=.+$/m.test(file)) set("STUDIO_SECRET", randomBytes(32).toString("base64url"));
writeFileSync(FILE, file, { mode: 0o600 });

console.log("\nDone. The studio's password is set here, at http://localhost:3000/studio");
console.log("For the live site, copy the two lines that start with STUDIO_ from .env.local into Vercel's environment variables.");
