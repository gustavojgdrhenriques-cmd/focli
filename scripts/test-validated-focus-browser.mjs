import { chromium } from "playwright-core";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.env.FOCLI_E2E_BASE_URL || "http://127.0.0.1:4174";
const supabaseUrl = process.env.FOCLI_E2E_SUPABASE_URL || "http://127.0.0.1:54321";
for (const url of [base, supabaseUrl]) {
  if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname))
    throw Error("E2E refuses non-local URL");
}
const out = process.env.TEST_OUT || join(process.cwd(), "authenticated-evidence");
mkdirSync(out, { recursive: true });
const runId = randomBytes(5).toString("hex");
const password = `FocliLocal!${randomBytes(12).toString("hex")}`;
const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
});
const report = { runId, accounts: [], scenarios: [], auth: [], rpc: [], warnings: [], errors: [] };
const authHeaders = new Map();

function observe(page, label) {
  page.on("response", (response) => {
    if (!response.url().includes("/auth/v1/")) return;
    const entry = {
      label,
      type: "auth-http",
      status: response.status(),
      path: new URL(response.url()).pathname,
    };
    (response.ok() ? report.auth : report.errors).push(entry);
  });
  page.on("request", (request) => {
    if (request.url().includes("/rest/v1/rpc/manage_validated_focus"))
      authHeaders.set(label, request.headers());
  });
  page.on("response", async (response) => {
    if (!response.url().includes("/rest/v1/rpc/manage_validated_focus")) return;
    try {
      const payload = JSON.parse(response.request().postData() || "{}");
      const result = await response.json();
      report.rpc.push({
        label,
        action: payload.p_action,
        status: response.status(),
        attemptId: result?.attempt?.id,
        statusValue: result?.attempt?.status,
        created: result?.created,
        eventXp: result?.event?.competitive_xp,
        errorCode: result?.code,
      });
    } catch (e) {
      report.errors.push({ label, type: "rpc-capture", message: String(e).slice(0, 120) });
    }
  });
  page.on("pageerror", (e) => {
    if (/hydrat/i.test(e.message)) report.warnings.push({ label, type: "hydration" });
    else report.errors.push({ label, type: "pageerror", message: e.message.slice(0, 250) });
  });
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    const value = message.text();
    if (/hydrat/i.test(value)) report.warnings.push({ label, type: "hydration-console" });
    else if (/AdSense head tag/i.test(value)) report.warnings.push({ label, type: "adsense-head" });
    else if (/WebSocket connection.*realtime/i.test(value))
      report.warnings.push({ label, type: "local-realtime-excluded" });
    else if (label === "b" && /Failed to load resource.*403/i.test(value))
      report.warnings.push({ label, type: "expected-isolation-403" });
    else if (label === "a" && /Failed to load resource.*ERR_FAILED/i.test(value))
      report.warnings.push({ label, type: "injected-network-failure" });
    else if (message.type() === "error")
      report.errors.push({
        label,
        type: "console-error",
        detail: value
          .replace(/https?:\/\/\S+/g, "[local-url]")
          .replace(/[A-Za-z0-9_-]{40,}/g, "[redacted]")
          .slice(0, 160),
      });
    else report.warnings.push({ label, type: "console-warning" });
  });
}
async function account(label) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 740 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  observe(page, label);
  const email = `focli-arena-${label}-${runId}@example.test`;
  let signupRequested = false;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/auth/v1/signup") signupRequested = true;
  });
  await page.goto(`${base}/cadastro`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3500);
  const submit = async () => {
    await page.getByLabel("Como podemos chamar você?").fill(`Teste ${label}`);
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: /Criar minha conta/i }).click();
  };
  await submit();
  try {
    await page.waitForURL(/\/hoje/, { timeout: 12000 });
  } catch (e) {
    if (signupRequested) throw e;
    report.warnings.push({ label, type: "signup-hydration-retry" });
    await page.waitForTimeout(1500);
    await submit();
    await page.waitForURL(/\/hoje/, { timeout: 20000 });
  }
  report.accounts.push({ label, email, signup: "browser local Auth" });
  return { context, page, email };
}
async function foco(page) {
  await page.goto(`${base}/foco`, { waitUntil: "domcontentloaded" });
  await page
    .getByRole("button", { name: /Iniciar foco|Continuar|Pausar/i })
    .waitFor({ timeout: 25000 });
}
async function action(page, name) {
  await page.getByRole("button", { name }).click();
  await page.waitForTimeout(500);
}
function last(label, action) {
  return [...report.rpc].reverse().find((x) => x.label === label && x.action === action);
}

try {
  const A = await account("a");
  await foco(A.page);
  await action(A.page, /^5 min$/i);
  await action(A.page, /Iniciar foco/i);
  const a1 = last("a", "start");
  if (a1?.status !== 200 || !a1.created || !a1.attemptId) throw Error("A start failed");
  await A.page.screenshot({ path: join(out, "auth-a-running.png"), fullPage: true });
  await A.page.waitForTimeout(3500);
  await action(A.page, /^Pausar$/i);
  if (last("a", "pause")?.statusValue !== "paused") throw Error("A pause failed");
  await A.page.screenshot({ path: join(out, "auth-a-paused.png"), fullPage: true });
  await action(A.page, /Continuar/i);
  if (last("a", "resume")?.statusValue !== "running") throw Error("A resume failed");
  await A.page.waitForTimeout(64000);
  await action(A.page, /Concluir sessão/i);
  const a1complete = last("a", "complete");
  if (a1complete?.statusValue !== "completed" || a1complete.eventXp !== 1)
    throw Error(`A completion unexpected: ${JSON.stringify(a1complete)}`);
  await A.page.getByRole("dialog", { name: /Você voltou para você/i }).waitFor();
  await A.page.screenshot({ path: join(out, "auth-a-completed.png"), fullPage: true });
  report.scenarios.push({
    id: 1,
    result: "PASS",
    attemptId: a1.attemptId,
    competitiveXp: a1complete.eventXp,
    generalXpDialog: true,
  });
  await action(A.page, /Fazer outra sessão/i);

  await action(A.page, /Iniciar foco/i);
  const a2 = last("a", "start");
  if (a2?.status !== 200 || !a2.created) throw Error("A second attempt failed");
  const tab2 = await A.context.newPage();
  observe(tab2, "a-tab2");
  await foco(tab2);
  await tab2.getByText(/recuperada do servidor/i).waitFor({ timeout: 10000 });
  await action(A.page, /Concluir sessão/i);
  const a2complete = last("a", "complete");
  if (a2complete?.statusValue !== "completed") throw Error("A tab1 completion failed");
  await action(tab2, /Sincronizar sessão/i);
  await tab2.getByText(/XP competitivo confirmados/i).waitFor();
  await tab2.screenshot({ path: join(out, "auth-two-tabs-synced.png"), fullPage: true });
  report.scenarios.push({
    id: 2,
    result: "PASS",
    attemptId: a2.attemptId,
    tab2AttemptId: last("a-tab2", "get")?.attemptId,
    tab2CompletedWithoutSavingGeneralXp: true,
  });
  await tab2.close();
  await action(A.page, /Fazer outra sessão/i);

  await action(A.page, /Iniciar foco/i);
  const a3 = last("a", "start");
  if (a3?.status !== 200 || !a3.created) throw Error("A third attempt failed");
  const B = await account("b");
  await foco(B.page);
  await action(B.page, /^5 min$/i);
  await action(B.page, /Iniciar foco/i);
  const b1 = last("b", "start");
  if (b1?.status !== 200 || !b1.created || b1.attemptId === a3.attemptId)
    throw Error("B attempt not isolated");
  // Use the last real browser RPC request headers; never log or persist the local JWT.
  const headers = authHeaders.get("b");
  if (!headers) throw Error("B request capture unavailable");
  const forbidden = await B.page.evaluate(
    async ({ url, headers, id }) => {
      const invoke = async (body) => {
        const response = await fetch(url, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        return { status: response.status, body: await response.json() };
      };
      const read = await invoke({ p_action: "get", p_attempt_id: id });
      const transition = await invoke({ p_action: "pause", p_attempt_id: id, p_revision: 0 });
      return {
        readStatus: read.status,
        readEmpty: read.body?.attempt === null && read.body?.event === null,
        transitionStatus: transition.status,
        transitionCode: transition.body?.code || null,
      };
    },
    { url: `${supabaseUrl}/rest/v1/rpc/manage_validated_focus`, headers, id: a3.attemptId },
  );
  if (!forbidden.readEmpty || forbidden.transitionStatus < 400)
    throw Error("Cross-account attempt was exposed or transitioned");
  report.scenarios.push({
    id: 3,
    result: "PASS",
    aAttemptId: a3.attemptId,
    bAttemptId: b1.attemptId,
    crossAccount: forbidden,
  });

  await action(B.page, /Concluir sessão/i);
  const bComplete = last("b", "complete");
  if (bComplete?.statusValue !== "completed" || bComplete.eventXp !== 0)
    throw Error("Immediate completion gave fictitious XP");
  report.scenarios.push({ id: 4, result: "PASS", competitiveXp: 0, attemptId: b1.attemptId });

  await A.page.route("**/rest/v1/rpc/manage_validated_focus", (route) => route.abort("failed"));
  await action(A.page, /^Pausar$/i);
  await A.page.getByText(/Não foi possível confirmar a pausa/i).waitFor();
  await A.page.unroute("**/rest/v1/rpc/manage_validated_focus");
  await action(A.page, /Sincronizar sessão/i);
  await A.page.getByText(/Sessão sincronizada com o servidor/i).waitFor();
  report.scenarios.push({
    id: 5,
    result: "PASS",
    attemptId: a3.attemptId,
    syncedStatus: last("a", "get")?.statusValue,
  });
  await A.page.screenshot({ path: join(out, "auth-reconnected.png"), fullPage: true });
  await B.context.close();
  await A.context.close();
} catch (e) {
  report.errors.push({ type: "suite", message: String(e) });
  report.scenarios.push({ id: "suite", result: "FAIL", message: String(e) });
} finally {
  await browser.close();
  writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify(
      {
        scenarios: report.scenarios,
        auth: report.auth,
        warnings: report.warnings,
        errors: report.errors,
      },
      null,
      2,
    ),
  );
  if (report.errors.length > 0) process.exitCode = 1;
}
