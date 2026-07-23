/**
 * Run the dev server in forced LOCAL mode (JSON file data, no Firebase, no
 * outbound email). Cross-platform, so it works on Windows where inline
 * `VAR= npm run dev` env prefixes are not supported.
 *
 * Used while Firestore is unreachable, and generally for offline development.
 */
import { spawn } from "node:child_process";

const env = { ...process.env };

// Blanking these makes `dataBackend`/`authMode` resolve to "local" and turns
// the email service into a logged no-op (see src/lib/firebase/config.ts).
env.FIREBASE_SERVICE_ACCOUNT = "";
env.FIREBASE_SERVICE_ACCOUNT_PATH = "";
env.FIREBASE_CLIENT_EMAIL = "";
env.FIREBASE_PRIVATE_KEY = "";
env.RESEND_API_KEY = "";

const child = spawn("npx", ["next", "dev", ...process.argv.slice(2)], {
  env,
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code) => process.exit(code ?? 0));
