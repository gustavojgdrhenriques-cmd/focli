// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { assertIsolatedPostgres, isolatedPgEnabled, isolatedPgOptions } from "./isolated-postgres";

type Attempt = { id: string; questionId: string; selected: number; correct: boolean; at: string };
type Submission = Attempt & { answerIndex: number; explanation: string[] | null; hasPlus: boolean };
type Snapshot = { userId: string; hasPlus: boolean; attempts: Attempt[] };

describe.skipIf(!isolatedPgEnabled)(
  "isolated PostgreSQL: ENEM server correction and append-only history",
  () => {
    const db = postgres(isolatedPgOptions);
    const users: string[] = [];
    let isolatedVerified = false;
    const q = (index: number) => "isolated-enem-question-" + index;
    const asUser = <T>(
      userId: string,
      action: (sql: postgres.TransactionSql) => Promise<T>,
      connection: postgres.Sql = db,
    ): Promise<T> =>
      connection.begin(async (sql) => {
        await sql`select set_config('request.jwt.claim.sub',${userId},true)`;
        await sql`set local role authenticated`;
        return action(sql);
      }) as Promise<T>;
    const newUser = async (plus = false) => {
      const id = randomUUID();
      users.push(id);
      await db`insert into auth.users(id,email) values (${id},${"enem-" + id + "@example.invalid"})`;
      if (plus) {
        await db`insert into public.subscriptions(user_id,stripe_subscription_id,stripe_customer_id,product_id,price_id,status,current_period_end,environment)
        values (${id},${"isolated_enem_" + id},'isolated_enem_customer','isolated_enem_product','premium_monthly','active',now()+interval '1 day','sandbox')`;
      }
      return id;
    };
    const submitWith = async (
      sql: postgres.TransactionSql,
      request: string,
      question: string,
      selected = 0,
    ) =>
      (
        await sql<
          { result: Submission }[]
        >`select public.enem_submit_attempt(${request}::uuid,${question},${selected}) as result`
      )[0]!.result;
    const submit = (
      user: string,
      question: string,
      selected = 0,
      request: string = randomUUID(),
      connection = db,
    ) => asUser(user, (sql) => submitWith(sql, request, question, selected), connection);
    const snapshot = (user: string) =>
      asUser(
        user,
        async (sql) =>
          (await sql<{ result: Snapshot }[]>`select public.enem_study_snapshot() as result`)[0]!
            .result,
      );

    beforeAll(async () => {
      await assertIsolatedPostgres(db);
      isolatedVerified = true;
      await db`insert into public.premium_access_config(environment) values ('sandbox')
      on conflict (id) do update set environment='sandbox'`;
      for (let index = 0; index < 25; index++) {
        await db`insert into enem_internal.question_catalog(id,answer_index,explanation)
        values (${q(index)},${index % 5},${db.json(["Synthetic explanation " + index])})`;
      }
    });
    afterAll(async () => {
      if (isolatedVerified && users.length) {
        await db`delete from public.subscriptions where user_id in ${db(users)}`;
        await db`delete from auth.users where id in ${db(users)}`;
      }
      if (isolatedVerified)
        await db`delete from enem_internal.question_catalog where id like 'isolated-enem-question-%'`;
      await db.end();
    });

    it("grades each 2025 application against its own answer key and excludes annulled items", async () => {
      const user = await newUser();
      const national = await submit(user, "2025-regular-d1-cd1-1-en", 3);
      const regional = await submit(user, "2025-belem-d1-cd1-1-en", 1);
      const repeat = await submit(user, "2025-reaplicacao-d1-cd1-1-en", 0);
      expect(
        [national, regional, repeat].map(({ correct, answerIndex }) => [correct, answerIndex]),
      ).toEqual([
        [true, 3],
        [true, 1],
        [true, 0],
      ]);
      await expect(submit(user, "2025-regular-d2-cd5-115")).rejects.toMatchObject({
        message: "unknown_question",
      });
    });

    it("uses an unprivileged NOLOGIN function owner and grants clients only their read API", async () => {
      const role = (
        await db`select rolcanlogin,rolsuper,rolbypassrls,rolcreatedb,rolcreaterole,
      pg_has_role('authenticated','focli_enem_executor','MEMBER') as client_member
      from pg_roles where rolname='focli_enem_executor'`
      )[0];
      expect(role).toMatchObject({
        rolcanlogin: false,
        rolsuper: false,
        rolbypassrls: false,
        rolcreatedb: false,
        rolcreaterole: false,
        client_member: false,
      });
      const functions = await db`select n.nspname,p.proname,p.prosecdef,p.proconfig,r.rolname
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      join pg_roles r on r.oid=p.proowner
      where (n.nspname='enem_internal' and p.proname in ('study_snapshot','submit_attempt','study_solution'))
        or (n.nspname='public' and p.proname in ('enem_study_snapshot','enem_submit_attempt','enem_study_solution'))`;
      expect(functions).toHaveLength(6);
      for (const fn of functions) {
        expect(fn["prosecdef"]).toBe(fn["nspname"] === "enem_internal");
        expect(fn["proconfig"]).toEqual(["search_path=pg_catalog"]);
        if (fn["prosecdef"]) expect(fn["rolname"]).toBe("focli_enem_executor");
      }
      const privileges = (
        await db`select
      has_table_privilege('authenticated','public.enem_attempts','SELECT') as readable,
      has_table_privilege('authenticated','public.enem_attempts','INSERT,UPDATE,DELETE,TRUNCATE') as writable,
      has_table_privilege('authenticated','enem_internal.question_catalog','SELECT') as catalog,
      has_schema_privilege('focli_enem_executor','enem_internal','CREATE') as schema_create`
      )[0];
      expect(privileges).toMatchObject({
        readable: true,
        writable: false,
        catalog: false,
        schema_create: false,
      });
    });

    it("delegates only request identity without granting the executor access to the auth schema", async () => {
      const [privileges] = await db`select
        has_schema_privilege('focli_enem_executor','auth','USAGE') as auth_usage,
        exists (
          select 1 from pg_proc p
          cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
          where p.oid='auth.uid()'::regprocedure
            and a.grantee='focli_enem_executor'::regrole
            and a.privilege_type='EXECUTE'
        ) as explicit_auth_uid,
        has_function_privilege('anon','enem_internal.current_user_id()','EXECUTE') as anon_execute,
        has_function_privilege('authenticated','enem_internal.current_user_id()','EXECUTE') as client_execute,
        has_function_privilege('service_role','enem_internal.current_user_id()','EXECUTE') as service_execute,
        has_function_privilege('focli_enem_executor','enem_internal.current_user_id()','EXECUTE') as executor_execute`;
      expect(privileges).toMatchObject({
        auth_usage: false,
        explicit_auth_uid: false,
        anon_execute: false,
        client_execute: false,
        service_execute: false,
        executor_execute: true,
      });
      const [helper] = await db`select p.pronargs,p.prosecdef,p.provolatile,p.proconfig,p.prosrc,
        r.rolname,l.lanname from pg_proc p
        join pg_roles r on r.oid=p.proowner
        join pg_language l on l.oid=p.prolang
        where p.oid='enem_internal.current_user_id()'::regprocedure`;
      expect(helper).toMatchObject({
        pronargs: 0,
        prosecdef: true,
        provolatile: "s",
        proconfig: ["search_path=pg_catalog"],
        rolname: "postgres",
        lanname: "sql",
      });
      expect(String(helper!["prosrc"]).trim().replace(/\s+/g, " ")).toBe("SELECT auth.uid()");
      const user = await newUser();
      const result = await submit(user, q(3), 3);
      expect(result).toMatchObject({ questionId: q(3), correct: true, hasPlus: false });
      const state = await snapshot(user);
      expect(state.userId).toBe(user);
      expect(state.attempts).toHaveLength(1);
      expect(state.attempts[0]?.id).toBe(result.id);
    });

    it("rejects an absent identity and anonymous RPC calls", async () => {
      await expect(
        asUser("", async (sql) => {
          await sql`select public.enem_study_snapshot()`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(asUser("", (sql) => submitWith(sql, randomUUID(), q(0)))).rejects.toMatchObject({
        code: "42501",
      });
      await expect(
        db.begin(async (sql) => {
          await sql`set local role anon`;
          await sql`select public.enem_study_snapshot()`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
    });

    it("records server correction and a server timestamp while hiding Free explanations", async () => {
      const user = await newUser();
      const before = Date.now();
      const result = await submit(user, q(1), 1);
      expect(result).toMatchObject({
        questionId: q(1),
        selected: 1,
        correct: true,
        answerIndex: 1,
        explanation: null,
        hasPlus: false,
      });
      expect(Date.parse(result.at)).toBeGreaterThanOrEqual(before - 1000);
      expect(Date.parse(result.at)).toBeLessThanOrEqual(Date.now() + 1000);
      expect((await snapshot(user)).attempts).toEqual([
        {
          id: result.id,
          questionId: q(1),
          selected: 1,
          correct: true,
          at: result.at,
        },
      ]);
    });

    it("returns Plus explanations after an answer and allows retries", async () => {
      const user = await newUser(true);
      const wrong = await submit(user, q(2), 0);
      expect(wrong).toMatchObject({
        correct: false,
        answerIndex: 2,
        hasPlus: true,
        explanation: ["Synthetic explanation 2"],
      });
      const corrected = await submit(user, q(2), 2);
      expect(corrected.correct).toBe(true);
      expect(corrected.id).not.toBe(wrong.id);
      expect((await snapshot(user)).attempts).toHaveLength(2);
    });

    it("isolates snapshots and direct history reads between authenticated identities", async () => {
      const alice = await newUser();
      const bob = await newUser(true);
      await submit(alice, q(0));
      await submit(bob, q(1), 1);
      await asUser(alice, async (sql) => {
        expect(await sql`select * from public.enem_attempts where user_id=${bob}`).toHaveLength(0);
        expect(await sql`select * from public.enem_attempts`).toHaveLength(1);
      });
      const state = await snapshot(alice);
      expect(state).toMatchObject({ userId: alice, hasPlus: false });
      expect(state.attempts.map((attempt) => attempt.questionId)).toEqual([q(0)]);
    });

    it("denies direct inserts, updates, deletes and reads of the private answer catalog", async () => {
      const user = await newUser();
      const attempt = await submit(user, q(0));
      await expect(
        asUser(user, async (sql) => {
          await sql`insert into public.enem_attempts(user_id,request_id,question_id,selected,answer_index,answered_at)
        values (${user},${randomUUID()},${q(1)},1,1,now())`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        asUser(user, async (sql) => {
          await sql`update public.enem_attempts set selected=1 where request_id=${attempt.id}`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        asUser(user, async (sql) => {
          await sql`delete from public.enem_attempts where request_id=${attempt.id}`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        asUser(user, async (sql) => {
          await sql`select * from enem_internal.question_catalog`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
    });

    it("applies owner RLS even inside the restricted function-owner role", async () => {
      const alice = await newUser();
      const bob = await newUser();
      await submit(bob, q(0));
      await db.begin(async (sql) => {
        await sql`select set_config('request.jwt.claim.sub',${alice},true)`;
        await sql`set local role focli_enem_executor`;
        expect(await sql`select * from public.enem_attempts where user_id=${bob}`).toHaveLength(0);
      });
      await expect(
        db.begin(async (sql) => {
          await sql`select set_config('request.jwt.claim.sub',${alice},true)`;
          await sql`set local role focli_enem_executor`;
          await sql`insert into public.enem_attempts(user_id,request_id,question_id,selected,answer_index,answered_at)
        values (${bob},${randomUUID()},${q(0)},0,0,now())`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
    });

    it("rejects malformed and unknown questions without inserting history", async () => {
      const user = await newUser();
      for (const [question, selected] of [
        [q(0), -1],
        [q(0), 5],
        ["", 0],
        ["unknown-isolated-question", 0],
      ] as const) {
        await expect(submit(user, question, selected)).rejects.toMatchObject({ code: "22023" });
      }
      await expect(
        asUser(user, async (sql) => {
          await sql`select public.enem_submit_attempt(null,${q(0)},0)`;
        }),
      ).rejects.toMatchObject({ code: "22023" });
      await expect(
        asUser(user, async (sql) => {
          await sql`select public.enem_submit_attempt(${randomUUID()},${q(0)},null)`;
        }),
      ).rejects.toMatchObject({ code: "22023" });
      expect((await snapshot(user)).attempts).toHaveLength(0);
    });

    it("reuses a request UUID without creating duplicate history and rejects conflicting payloads", async () => {
      const user = await newUser();
      const request = randomUUID();
      const original = await submit(user, q(0), 0, request);
      expect(await submit(user, q(0), 0, request)).toEqual(original);
      await expect(submit(user, q(1), 0, request)).rejects.toMatchObject({
        code: "23505",
        message: "idempotency_conflict",
      });
      await expect(submit(user, q(0), 1, request)).rejects.toMatchObject({
        code: "23505",
        message: "idempotency_conflict",
      });
      expect((await snapshot(user)).attempts).toHaveLength(1);
    });

    it("caps Free at five daily attempts while preserving a successful idempotency retry", async () => {
      const user = await newUser();
      const first = await submit(user, q(0));
      for (let index = 1; index < 5; index++) await submit(user, q(index));
      await expect(submit(user, q(5))).rejects.toMatchObject({
        code: "P0001",
        message: "daily_limit_reached",
      });
      expect(await submit(user, q(0), 0, first.id)).toEqual(first);
      expect((await snapshot(user)).attempts).toHaveLength(5);
    });

    it("requires Plus to retry a question even when the first attempt was on a previous day", async () => {
      const user = await newUser();
      await db`insert into public.enem_attempts(user_id,request_id,question_id,selected,answer_index,answered_at)
      values (${user},${randomUUID()},${q(0)},1,0,now()-interval '2 days')`;
      await expect(submit(user, q(0))).rejects.toMatchObject({
        code: "P0001",
        message: "plus_required_to_retry",
      });
      expect((await snapshot(user)).attempts).toHaveLength(1);
    });

    it("excludes the previous Fortaleza day from the daily quota", async () => {
      const user = await newUser();
      for (let index = 0; index < 5; index++) {
        await db`insert into public.enem_attempts(user_id,request_id,question_id,selected,answer_index,answered_at)
        values (${user},${randomUUID()},${q(index)},0,${index % 5},
          (date_trunc('day',clock_timestamp() at time zone 'America/Fortaleza') at time zone 'America/Fortaleza')-interval '1 second')`;
      }
      for (let index = 5; index < 10; index++) await submit(user, q(index));
      await expect(submit(user, q(10))).rejects.toMatchObject({ message: "daily_limit_reached" });
      expect((await snapshot(user)).attempts).toHaveLength(10);
    });

    it("does not cap Plus at five and recalculates entitlement on the next request", async () => {
      const user = await newUser(true);
      for (let index = 0; index < 7; index++) await submit(user, q(index));
      const last = await submit(user, q(0));
      await db`update public.subscriptions set status='unpaid' where user_id=${user}`;
      const replay = await submit(user, q(0), 0, last.id);
      expect(replay).toMatchObject({ id: last.id, at: last.at, hasPlus: false, explanation: null });
      expect((await snapshot(user)).hasPlus).toBe(false);
      await expect(submit(user, q(8))).rejects.toMatchObject({ message: "daily_limit_reached" });
    });

    it("ignores editable metadata and forged Premium claims", async () => {
      const user = await newUser();
      await db`update auth.users set raw_user_meta_data='{"hasPlus":true,"premium":true}'::jsonb where id=${user}`;
      const result = await asUser(user, async (sql) => {
        await sql`select set_config('request.jwt.claims','{"hasPlus":true,"user_metadata":{"premium":true}}',true)`;
        return submitWith(sql, randomUUID(), q(0));
      });
      expect(result).toMatchObject({ hasPlus: false, explanation: null });
    });

    it("serializes concurrent Free requests so six submissions create at most five rows", async () => {
      const user = await newUser();
      const pool = postgres({ ...isolatedPgOptions, max: 6 });
      try {
        const results = await Promise.allSettled(
          Array.from({ length: 6 }, (_, index) => submit(user, q(index), 0, randomUUID(), pool)),
        );
        expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(5);
        const failures = results.filter((result) => result.status === "rejected");
        expect(failures).toHaveLength(1);
        expect(failures[0]).toMatchObject({
          reason: { code: "P0001", message: "daily_limit_reached" },
        });
        expect((await snapshot(user)).attempts).toHaveLength(5);
      } finally {
        await pool.end();
      }
    });

    it("serializes duplicate concurrent requests into the same immutable attempt", async () => {
      const user = await newUser();
      const pool = postgres({ ...isolatedPgOptions, max: 4 });
      const request = randomUUID();
      try {
        const results = await Promise.all(
          Array.from({ length: 4 }, () => submit(user, q(3), 0, request, pool)),
        );
        expect(
          results.every((result) => JSON.stringify(result) === JSON.stringify(results[0])),
        ).toBe(true);
        expect((await snapshot(user)).attempts).toHaveLength(1);
      } finally {
        await pool.end();
      }
    });

    it("serves Plus error explanations without appending a retry and denies Free explanations", async () => {
      const plus = await newUser(true);
      const free = await newUser();
      await submit(plus, q(2), 0);
      await submit(free, q(2), 0);
      const solution = await asUser(
        plus,
        async (sql) =>
          (await sql`select public.enem_study_solution(${q(2)}) as result`)[0]!["result"],
      );
      expect(solution).toEqual({
        questionId: q(2),
        answerIndex: 2,
        explanation: ["Synthetic explanation 2"],
      });
      expect((await snapshot(plus)).attempts).toHaveLength(1);
      await expect(
        asUser(free, async (sql) => {
          await sql`select public.enem_study_solution(${q(2)})`;
        }),
      ).rejects.toMatchObject({ code: "42501", message: "plus_required" });
      expect((await snapshot(free)).attempts).toHaveLength(1);
    });

    it("requires an owned incorrect attempt before exposing a solution", async () => {
      const alice = await newUser(true);
      const bob = await newUser(true);
      await submit(alice, q(1), 1);
      await submit(bob, q(2), 0);
      for (const question of [q(1), q(2), q(3), "unknown-isolated-question"]) {
        await expect(
          asUser(alice, async (sql) => {
            await sql`select public.enem_study_solution(${question})`;
          }),
        ).rejects.toMatchObject({ code: "42501", message: "solution_unavailable" });
      }
      await expect(
        asUser("", async (sql) => {
          await sql`select public.enem_study_solution(${q(2)})`;
        }),
      ).rejects.toMatchObject({ code: "42501", message: "authentication_required" });
      expect((await snapshot(alice)).attempts).toHaveLength(1);
    });

    it("removes inherited sandbox table grants without changing defaults or breaking the authenticated API", async () => {
      const suffix = randomUUID().replaceAll("-", "");
      const migrator = "enem_acl_migrator_" + suffix;
      const owner = "enem_acl_owner_" + suffix;
      const appSchema = "enem_acl_public_" + suffix;
      const privateSchema = "enem_acl_private_" + suffix;
      const user = await newUser();
      const request = randomUUID();
      const sandboxExisted =
        (await db`select 1 from pg_roles where rolname='sandbox_exec'`).length > 0;
      const migration = readFileSync(
        new URL("../../drizzle/migrations/0011_enem_study.sql", import.meta.url),
        "utf8",
      )
        .replaceAll("focli_enem_executor", owner)
        .replaceAll("enem_internal", privateSchema)
        .replaceAll("public.enem_", appSchema + ".enem_")
        .replaceAll("public.has_premium_access()", appSchema + ".has_premium_access()")
        .replaceAll("SCHEMA public TO", "SCHEMA " + appSchema + " TO");
      const rollback = new Error("ENEM_DEFAULT_ACL_PROBE_ROLLBACK");
      await expect(
        db.begin(async (sql) => {
          if (!sandboxExisted)
            await sql.unsafe("CREATE ROLE sandbox_exec NOLOGIN NOSUPERUSER NOBYPASSRLS");
          await sql.unsafe('CREATE ROLE "' + migrator + '" NOLOGIN CREATEROLE');
          await sql.unsafe('GRANT CREATE ON DATABASE focli_premium_test TO "' + migrator + '"');
          await sql.unsafe('GRANT USAGE ON SCHEMA auth TO "' + migrator + '"');
          await sql.unsafe('GRANT EXECUTE ON FUNCTION auth.uid() TO "' + migrator + '"');
          await sql.unsafe('GRANT REFERENCES ON TABLE auth.users TO "' + migrator + '"');
          await sql.unsafe('CREATE SCHEMA "' + appSchema + '" AUTHORIZATION "' + migrator + '"');
          await sql.unsafe('GRANT USAGE ON SCHEMA "' + appSchema + '" TO authenticated');
          await sql.unsafe('SET LOCAL ROLE "' + migrator + '"');
          expect(
            (await sql`select rolsuper from pg_roles where rolname=current_user`)[0]!["rolsuper"],
          ).toBe(false);
          await sql.unsafe(
            'CREATE FUNCTION "' +
              appSchema +
              '".has_premium_access() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$ SELECT false $$',
          );
          await sql.unsafe(
            'ALTER DEFAULT PRIVILEGES IN SCHEMA "' +
              appSchema +
              '" GRANT SELECT, INSERT ON TABLES TO sandbox_exec',
          );
          await sql.unsafe('CREATE TABLE "' + appSchema + '".default_acl_control(id integer)');
          const [control] = await sql`select
          has_table_privilege('sandbox_exec',${appSchema + ".default_acl_control"},'SELECT') as readable,
          has_table_privilege('sandbox_exec',${appSchema + ".default_acl_control"},'INSERT') as writable`;
          expect(control).toMatchObject({ readable: true, writable: true });
          await sql.unsafe(migration);
          const [grants] = await sql`select exists (
          select 1 from pg_class c
          cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
          where c.oid=to_regclass(${appSchema + ".enem_attempts"})
            and a.grantee='sandbox_exec'::regrole
        ) as sandbox_direct_grants,
          has_table_privilege('sandbox_exec',${appSchema + ".default_acl_control"},'SELECT') as control_readable,
          has_table_privilege('sandbox_exec',${appSchema + ".default_acl_control"},'INSERT') as control_writable`;
          expect(grants).toMatchObject({
            sandbox_direct_grants: false,
            control_readable: true,
            control_writable: true,
          });
          await sql.unsafe('CREATE TABLE "' + appSchema + '".default_acl_after(id integer)');
          expect(
            (
              await sql`select
          has_table_privilege('sandbox_exec',${appSchema + ".default_acl_after"},'SELECT') as readable,
          has_table_privilege('sandbox_exec',${appSchema + ".default_acl_after"},'INSERT') as writable`
            )[0],
          ).toMatchObject({ readable: true, writable: true });
          await sql.unsafe("RESET ROLE");
          await sql.unsafe(
            'INSERT INTO "' +
              privateSchema +
              "\".question_catalog(id,answer_index,explanation) VALUES ('acl-probe-question',2,'[]'::jsonb)",
          );
          await sql`select set_config('request.jwt.claim.sub',${user},true)`;
          await sql.unsafe("SET LOCAL ROLE authenticated");
          const submitted = (
            await sql.unsafe(
              'SELECT "' + appSchema + '".enem_submit_attempt($1::uuid,$2,$3) as result',
              [request, "acl-probe-question", 2],
            )
          )[0]!["result"] as Submission;
          expect(submitted).toMatchObject({
            id: request,
            questionId: "acl-probe-question",
            correct: true,
            hasPlus: false,
          });
          const state = (
            await sql.unsafe('SELECT "' + appSchema + '".enem_study_snapshot() as result')
          )[0]!["result"] as Snapshot;
          expect(state.userId).toBe(user);
          expect(state.attempts).toHaveLength(1);
          expect(state.attempts[0]?.id).toBe(request);
          throw rollback;
        }),
      ).rejects.toBe(rollback);
      expect(
        await db`select rolname from pg_roles where rolname in (${migrator},${owner})`,
      ).toHaveLength(0);
      expect(
        (
          await db`select to_regnamespace(${appSchema}) as app,to_regnamespace(${privateSchema}) as private`
        )[0],
      ).toMatchObject({ app: null, private: null });
      if (!sandboxExisted)
        expect(await db`select 1 from pg_roles where rolname='sandbox_exec'`).toHaveLength(0);
    });

    it("runs migration role grants and owner transfer as a non-superuser administrator", async () => {
      const suffix = randomUUID().replaceAll("-", "");
      const migrator = "enem_migrator_" + suffix;
      const owner = "enem_owner_" + suffix;
      const schema = "enem_probe_" + suffix;
      // Exercise the real migration prefix, so adding ADMIN OPTION regresses
      // here instead of being masked by the test cluster's superuser bootstrap.
      const roleSetup = readFileSync(
        new URL("../../drizzle/migrations/0011_enem_study.sql", import.meta.url),
        "utf8",
      )
        .split("--> statement-breakpoint")[0]!
        .replaceAll("focli_enem_executor", owner);
      const rollback = new Error("ENEM_ROLE_PROBE_ROLLBACK");
      await expect(
        db.begin(async (sql) => {
          await sql.unsafe('CREATE ROLE "' + migrator + '" NOLOGIN CREATEROLE');
          await sql.unsafe('CREATE SCHEMA "' + schema + '" AUTHORIZATION "' + migrator + '"');
          await sql.unsafe('SET LOCAL ROLE "' + migrator + '"');
          expect(
            (await sql`select rolsuper from pg_roles where rolname=current_user`)[0]!["rolsuper"],
          ).toBe(false);
          await sql.unsafe(roleSetup);
          await sql.unsafe('GRANT USAGE, CREATE ON SCHEMA "' + schema + '" TO "' + owner + '"');
          await sql.unsafe(
            'CREATE FUNCTION "' +
              schema +
              '".owner_probe() RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$ SELECT 42 $$',
          );
          await sql.unsafe(
            'ALTER FUNCTION "' + schema + '".owner_probe() OWNER TO "' + owner + '"',
          );
          await sql.unsafe(
            'REVOKE ALL ON FUNCTION "' +
              schema +
              '".owner_probe() FROM PUBLIC, anon, authenticated, service_role',
          );
          await sql.unsafe(
            'GRANT EXECUTE ON FUNCTION "' + schema + '".owner_probe() TO authenticated',
          );
          await sql.unsafe('REVOKE CREATE ON SCHEMA "' + schema + '" FROM "' + owner + '"');
          const [state] = await sql`select
          pg_has_role(${migrator},${owner},'USAGE') as inherited_owner,
          has_function_privilege('authenticated',${schema + ".owner_probe()"},'EXECUTE') as client_execute,
          has_function_privilege('anon',${schema + ".owner_probe()"},'EXECUTE') as anon_execute`;
          expect(state).toMatchObject({
            inherited_owner: true,
            client_execute: true,
            anon_execute: false,
          });
          throw rollback;
        }),
      ).rejects.toBe(rollback);
      expect(
        await db`select rolname from pg_roles where rolname in (${migrator},${owner})`,
      ).toHaveLength(0);
      expect(
        (await db`select to_regnamespace(${schema}) as namespace`)[0]!["namespace"],
      ).toBeNull();
    });
  },
);
