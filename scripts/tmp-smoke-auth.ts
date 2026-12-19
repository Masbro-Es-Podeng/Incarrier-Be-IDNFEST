import app from "../src/app.js";
import { closeDb } from "../src/db/client.js";

async function main() {
  const email = `smoke-${Date.now()}@example.com`;
  const signUp = await app.request("/api/auth/sign-up/email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Password123!", name: "Smoke User" })
  });
  console.log("signup", signUp.status, await signUp.text());
  const token = signUp.headers.get("set-auth-token");
  console.log("signup token?", Boolean(token));

  const signIn = await app.request("/api/auth/sign-in/email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Password123!" })
  });
  console.log("signin", signIn.status, await signIn.text());
  const signInToken = signIn.headers.get("set-auth-token");
  const setCookie = signIn.headers.get("set-cookie");
  console.log("signin token?", Boolean(signInToken), "cookie?", Boolean(setCookie));

  const tokenToUse = signInToken ?? token;
  if (tokenToUse) {
    const me = await app.request("/api/v1/me", {
      headers: { Authorization: `Bearer ${tokenToUse}` }
    });
    console.log("me bearer", me.status, await me.text());
  }
  if (setCookie) {
    const cookieHeader = setCookie.split(";")[0];
    const meCookie = await app.request("/api/v1/me", {
      headers: { Cookie: cookieHeader ?? "" }
    });
    console.log("me cookie", meCookie.status, await meCookie.text());
  }
  const meNone = await app.request("/api/v1/me");
  console.log("me none", meNone.status, await meNone.text());
  const ready = await app.request("/health/ready");
  console.log("ready", ready.status, await ready.text());
  await closeDb();
}

main().catch(async (error) => {
  console.error(error);
  await closeDb();
  process.exit(1);
});
