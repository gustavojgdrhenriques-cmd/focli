import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes, randomUUID, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import postgres from "postgres";
import { z } from "zod";
import schema from "./schema.sql?raw";
import accountMigration from "./account-migration.sql?raw";
import { accountMailer, type SendAccountMail } from "./mail";
import { QUESTIONS } from "../../src/lib/enem/catalog";

const derive = promisify(scrypt);
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const credentials = z
  .object({
    email: z
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
    password: z.string().min(12).max(128),
  })
  .strict();
const submission = z
  .object({
    requestId: z.uuid(),
    questionId: z.string().min(1).max(100),
    selected: z.number().int().min(0).max(4),
  })
  .strict();
class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function fail(status: number, message: string): never {
  throw new HttpError(status, message);
}

export function connect(url: string) {
  const parsed = new URL(url);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)) {
    throw new Error("Esta etapa aceita somente PostgreSQL local.");
  }
  if (!/^\/focli_enem_(test|restore|local)$/.test(parsed.pathname)) {
    throw new Error(
      "Use um banco separado focli_enem_test, focli_enem_restore ou focli_enem_local.",
    );
  }
  return postgres(url, {
    max: 4,
    connect_timeout: 5,
    idle_timeout: 20,
    connection: { statement_timeout: 10000, idle_in_transaction_session_timeout: 10000 },
    onnotice: () => {},
  });
}
export async function initialize(db: ReturnType<typeof postgres>) {
  // DDL and catalog are committed together. An existing schema aborts safely.
  await db.begin(async (sql) => {
    await sql.unsafe(schema);
    await seed(sql);
    await migrateAccountSchema(sql);
  });
}
async function migrateAccountSchema(sql: postgres.TransactionSql) {
  await sql`select pg_advisory_xact_lock(740291)`;
  await sql.unsafe(accountMigration);
}
export async function upgradeAccounts(db: ReturnType<typeof postgres>) {
  await db.begin(async (sql) => {
    await migrateAccountSchema(sql);
  });
}
async function seed(sql: postgres.TransactionSql) {
  for (const question of QUESTIONS) {
    const { answer, ...content } = question;
    await sql`insert into enem.questions (id, content, answer)
      values (${question.id}, ${sql.json(content)}, ${answer})
      on conflict (id) do update set content=excluded.content, answer=excluded.answer`;
  }
}
async function passwordHash(password: string, salt = randomBytes(16).toString("hex")) {
  const key = (await derive(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}
async function checkPassword(password: string, stored: string) {
  const salt = stored.split(":")[0]!;
  const candidate = await passwordHash(password, salt);
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(stored));
}
async function body(request: IncomingMessage) {
  if (!request.headers["content-type"]?.startsWith("application/json")) {
    fail(415, "Envie JSON.");
  }
  let size = 0;
  const parts: Buffer[] = [];
  for await (const part of request) {
    size += part.length;
    if (size > 4096) fail(413, "Requisição muito grande.");
    parts.push(part);
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch {
    return fail(400, "JSON inválido.");
  }
}
function cookieToken(request: IncomingMessage) {
  return (
    request.headers.cookie
      ?.split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("focli_enem_session="))
      ?.slice(19) ?? ""
  );
}
function publicAttempt(row: Record<string, unknown>) {
  return {
    requestId: row["request_id"],
    questionId: row["question_id"],
    selected: row["selected"],
    correct: row["correct"],
    at: (row["at"] as Date).toISOString(),
  };
}

export function makeServer(
  db: ReturnType<typeof postgres>,
  origin: string,
  sendMail: SendAccountMail,
) {
  const publicOrigin = new URL(origin);
  if (
    publicOrigin.protocol !== "http:" ||
    !["127.0.0.1", "localhost"].includes(publicOrigin.hostname)
  ) {
    throw new Error("A API de teste aceita somente origem HTTP local.");
  }
  // Bound and expiring throttle for this single-process local prototype.
  const limits = new Map<string, { count: number; reset: number }>();
  async function accountLink(email: string, purpose: "verify" | "reset") {
    const started = Date.now();
    const token = randomBytes(32).toString("hex");
    const recipient = await db.begin(async (sql) => {
      await sql`set local role focli_enem_api`;
      const [account] =
        await sql`select id,email,email_verified_at from enem.accounts where email=${email} for update`;
      if (
        !account ||
        (purpose === "reset" && !account["email_verified_at"]) ||
        (purpose === "verify" && account["email_verified_at"])
      )
        return null;
      await sql`delete from enem.account_tokens where account_id=${account["id"]} and purpose=${purpose}`;
      await sql`insert into enem.account_tokens(token_hash,account_id,purpose,expires_at)
        values(${hashToken(token)},${account["id"]},${purpose},now() + ${purpose === "verify" ? "24 hours" : "30 minutes"}::interval)`;
      return account["email"] as string;
    });
    if (recipient) {
      const link = new URL(
        purpose === "verify" ? "/entrar?conta=confirmar" : "/redefinir-senha",
        publicOrigin,
      );
      link.hash = "token=" + token;
      try {
        void sendMail({
          to: recipient,
          subject:
            purpose === "verify" ? "Confirme sua conta no Focli" : "Redefina sua senha do Focli",
          text:
            (purpose === "verify"
              ? "Confirme seu e-mail. O link vale por 24 horas."
              : "Crie uma nova senha. O link vale por 30 minutos.") +
            "\n\n" +
            link.href,
        }).catch(() => console.error("Falha na entrega de e-mail de conta. Solicite novo envio."));
      } catch {
        console.error("Falha na entrega de e-mail de conta. Solicite novo envio.");
      }
    }
    // SMTP latency must not reveal whether a requested address exists.
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 200 - (Date.now() - started))));
  }
  return createServer(async (request, response) => {
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    try {
      if (request.headers.origin && request.headers.origin !== publicOrigin.origin)
        fail(403, "Origem inválida.");
      if (request.method === "POST" && request.headers.origin !== publicOrigin.origin)
        fail(403, "Origem inválida.");
      const path = new URL(request.url ?? "/", publicOrigin).pathname;
      const method = request.method;
      if (method === "GET" && path === "/health") {
        await db`select 1`;
        return send(response, 200, { ok: true });
      }
      if (
        method === "POST" &&
        [
          "/register",
          "/login",
          "/resend-verification",
          "/forgot-password",
          "/verify-email",
          "/reset-password",
        ].includes(path)
      ) {
        const ip = (request.socket.remoteAddress ?? "local") + ":" + path;
        const now = Date.now();
        for (const [key, value] of limits) if (value.reset <= now) limits.delete(key);
        const limit = limits.get(ip) ?? { count: 0, reset: now + 60000 };
        limits.set(ip, limit);
        if (++limit.count > 20) fail(429, "Aguarde antes de tentar novamente.");
        if (["/resend-verification", "/forgot-password"].includes(path)) {
          const parsed = credentials
            .pick({ email: true })
            .strict()
            .safeParse(await body(request));
          if (!parsed.success) fail(400, "Informe um e-mail válido.");
          await accountLink(parsed.data.email, path === "/forgot-password" ? "reset" : "verify");
          return send(response, 202, {
            message:
              "Se o endereço estiver cadastrado e elegível, você receberá um link por e-mail.",
          });
        }
        if (["/verify-email", "/reset-password"].includes(path)) {
          const tokenSchema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });
          const parsed = (
            path === "/reset-password"
              ? tokenSchema.extend({ password: credentials.shape.password })
              : tokenSchema
          )
            .strict()
            .safeParse(await body(request));
          if (!parsed.success) fail(400, "Confira o link e os dados informados.");
          const purpose = path === "/verify-email" ? "verify" : "reset";
          const encoded =
            "password" in parsed.data ? await passwordHash(parsed.data.password as string) : null;
          await db.begin(async (sql) => {
            await sql`set local role focli_enem_api`;
            const tokenHash = hashToken(parsed.data.token);
            const [account] = await sql`select a.id from enem.accounts a
              join enem.account_tokens t on t.account_id=a.id
              where t.token_hash=${tokenHash} and t.purpose=${purpose} for update of a`;
            if (!account) fail(400, "Link inválido ou expirado. Solicite um novo link.");
            const [token] = await sql`select token_hash from enem.account_tokens
              where token_hash=${tokenHash} and purpose=${purpose} and used_at is null and expires_at > now() for update`;
            if (!token) fail(400, "Link inválido ou expirado. Solicite um novo link.");
            await sql`update enem.account_tokens set used_at=now() where token_hash=${tokenHash}`;
            if (purpose === "verify") {
              await sql`update enem.accounts set email_verified_at=coalesce(email_verified_at,now()) where id=${account["id"]}`;
            } else {
              await sql`update enem.accounts set password_hash=${encoded!} where id=${account["id"]}`;
              await sql`delete from enem.sessions where account_id=${account["id"]}`;
              await sql`delete from enem.account_tokens where account_id=${account["id"]} and token_hash<>${tokenHash}`;
            }
          });
          return send(response, 200, {
            message:
              purpose === "verify"
                ? "E-mail confirmado. Entre na sua conta."
                : "Senha atualizada. Entre com a nova senha.",
          });
        }
        const parsed = credentials.safeParse(await body(request));
        if (!parsed.success) fail(400, "Informe e-mail válido e senha de 12 a 128 caracteres.");
        const { email, password } = parsed.data;
        // A dummy hash also makes absent-account login perform the password work.
        const encoded = await passwordHash(password);
        const token = randomBytes(32).toString("hex");
        await db.begin(async (sql) => {
          await sql`set local role focli_enem_api`;
          let account;
          if (path === "/register") {
            [account] = await sql`insert into enem.accounts (id,email,password_hash)
              values (${randomUUID()},${email},${encoded})
              on conflict (email) do nothing returning id`;
            return;
          } else {
            [account] =
              await sql`select id,password_hash,email_verified_at from enem.accounts where email=${email} for update`;
            if (
              !(await checkPassword(password, account?.["password_hash"] ?? encoded)) ||
              !account
            ) {
              fail(401, "E-mail ou senha inválidos.");
            }
            if (!account["email_verified_at"]) fail(403, "Confirme seu e-mail antes de entrar.");
          }
          await sql`insert into enem.sessions (token_hash,account_id,expires_at)
            values (${hashToken(token)},${account["id"]},now() + interval '7 days')`;
        });
        if (path === "/register") {
          await accountLink(email, "verify");
          return send(response, 202, { message: "Confira seu e-mail para confirmar a conta." });
        }
        response.setHeader(
          "Set-Cookie",
          `focli_enem_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800`,
        );
        return send(response, path === "/register" ? 201 : 200, { ok: true });
      }
      const value = await db.begin(async (sql) => {
        await sql`set local role focli_enem_api`;
        const [account] =
          await sql`select a.id,a.email_verified_at,a.plus_until > now() as plus from enem.accounts a
          join enem.sessions s on s.account_id=a.id
          where s.token_hash=${hashToken(cookieToken(request))} and s.expires_at > now()
          for update of a`;
        if (!account || !account["email_verified_at"])
          fail(401, "Entre na sua conta e confirme seu e-mail.");
        const owner = account["id"] as string;
        if (request.headers["x-focli-account"] && request.headers["x-focli-account"] !== owner) {
          fail(409, "Sua conta mudou em outra aba. Confira a sessão e tente novamente.");
        }
        await sql`select set_config('enem.account_id',${owner},true)`;
        if (method === "POST" && path === "/logout") {
          await sql`delete from enem.sessions where token_hash=${hashToken(cookieToken(request))}`;
          response.setHeader(
            "Set-Cookie",
            "focli_enem_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
          );
          return { ok: true };
        }
        if (method === "GET" && path === "/questions") {
          const rows = await sql`select content from enem.questions order by id`;
          // Explanations are returned by the correction endpoint.
          return rows.map((row) => {
            const { explanation: _explanation, ...question } = row["content"];
            return question;
          });
        }
        if (method === "GET" && path === "/state") {
          const attempts = (await sql`select * from enem.attempts order by at,sequence`).map(
            publicAttempt,
          );
          return { id: owner, hasPlus: account["plus"] === true, attempts };
        }
        if (method === "GET" && path === "/me")
          return { id: owner, hasPlus: account["plus"] === true };
        if (method === "GET" && path === "/attempts") {
          return (await sql`select * from enem.attempts order by at,sequence`).map(publicAttempt);
        }
        if (method === "GET" && path === "/errors") {
          if (!account["plus"]) fail(403, "O Caderno de Erros exige Plus.");
          const rows = await sql`select a.* from enem.attempts a
            where exists (select 1 from enem.attempts w
              where w.question_id=a.question_id and not w.correct) order by at,sequence`;
          return rows.map(publicAttempt);
        }
        if (method === "POST" && path === "/attempts") {
          const parsed = submission.safeParse(await body(request));
          if (!parsed.success) fail(400, "Tentativa inválida.");
          const input = parsed.data;
          const [previous] =
            await sql`select * from enem.attempts where request_id=${input.requestId}`;
          const [question] = await sql`select * from enem.questions where id=${input.questionId}`;
          if (!question) fail(404, "Questão não encontrada.");
          if (
            previous &&
            (previous["question_id"] !== input.questionId ||
              previous["selected"] !== input.selected)
          ) {
            fail(409, "O identificador já foi usado em outra tentativa.");
          }
          if (!previous && !account["plus"]) {
            const today = await sql`select distinct question_id from enem.attempts
              where at >= (date_trunc('day',now() at time zone 'America/Fortaleza') at time zone 'America/Fortaleza')`;
            if (today.some((row) => row["question_id"] === input.questionId))
              fail(403, "Refazer questões exige Plus.");
            if (today.length >= 5) fail(403, "Limite diário de cinco questões atingido.");
          }
          const [saved] = previous
            ? [previous]
            : await sql`insert into enem.attempts
            (account_id,request_id,question_id,selected,correct)
            values (${owner},${input.requestId},${input.questionId},${input.selected},${input.selected === question["answer"]})
            returning *`;
          return {
            ...publicAttempt(saved!),
            answer: question["answer"],
            explanation: question["content"].explanation,
          };
        }
        fail(404, "Rota não encontrada.");
      });
      send(response, 200, value);
    } catch (error) {
      send(response, error instanceof HttpError ? error.status : 503, {
        error: error instanceof HttpError ? error.message : "Serviço temporariamente indisponível.",
      });
    }
  });
}
function send(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status);
  response.end(JSON.stringify(data));
}

async function main() {
  const url = process.env["FOCLI_ENEM_DATABASE_URL"];
  if (!url) throw new Error("Configure FOCLI_ENEM_DATABASE_URL no servidor.");
  const db = connect(url);
  if (process.argv[2] === "init") {
    try {
      await initialize(db);
      console.log("ENEM_DATABASE_READY");
    } finally {
      await db.end();
    }
    return;
  }
  if (process.argv[2] === "upgrade-accounts") {
    try {
      await upgradeAccounts(db);
      console.log("ENEM_ACCOUNT_SCHEMA_READY");
    } finally {
      await db.end();
    }
    return;
  }
  if (process.argv[2] !== "serve") {
    await db.end();
    throw new Error("Use init ou serve.");
  }
  const port = Number(process.env["FOCLI_ENEM_PORT"] ?? "55442");
  const origin = process.env["FOCLI_ENEM_ORIGIN"] ?? `http://127.0.0.1:${port}`;
  const server = makeServer(db, origin, accountMailer(origin));
  server.listen(port, "127.0.0.1", () =>
    console.log(`Focli ENEM local em http://127.0.0.1:${port}`),
  );
  const stop = () => {
    server.close(() => {
      void db.end();
    });
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error("Falha ao iniciar o banco próprio. Confira a configuração local.");
    process.exitCode = 1;
  });
}
