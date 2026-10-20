// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { expect, it } from "vitest";

it("PAY-R1 migration is discovered by Drizzle in the same ordered set as the isolated bootstrap", () => {
  const directory = "drizzle/migrations";
  const files = readdirSync(directory)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const discovered = readMigrationFiles({ migrationsFolder: directory });
  // Exercise the consumer used by Drizzle, without connecting to any database.
  // A glob-only bootstrap passed even when 0006 was absent from the journal.
  expect(discovered.map((migration) => migration.hash)).toEqual(
    files.map((name) =>
      createHash("sha256")
        .update(readFileSync(`${directory}/${name}`))
        .digest("hex"),
    ),
  );
  expect(files).toContain("0006_checkout_provider_intent.sql");
  expect(discovered.at(-1)?.sql.join("")).toContain("begin_customer");
});
