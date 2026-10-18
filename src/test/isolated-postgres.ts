import os from "node:os";
import path from "node:path";
import type postgres from "postgres";

const socket = process.env["FOCLI_ISOLATED_PG_SOCKET"];
const validSocket = socket?.startsWith("/tmp/focli-premium-tests.") && !socket.includes("/../");
const directory = process.env["FOCLI_ISOLATED_PG_DIR"];
const port = Number(process.env["FOCLI_ISOLATED_PG_PORT"]);
const validDirectory =
  directory &&
  path.dirname(path.resolve(directory)) === path.resolve(os.tmpdir()) &&
  /^focli-premium-tests\.[a-z0-9-]+$/i.test(path.basename(directory));
const windows =
  process.platform === "win32" &&
  validDirectory &&
  Number.isInteger(port) &&
  port > 1024 &&
  port < 65536;
export const isolatedPgEnabled = !!validSocket || !!windows;
export const isolatedPgOptions = {
  host: validSocket ? socket : "127.0.0.1",
  port: validSocket ? 55439 : port,
  database: "focli_premium_test",
  username: "postgres",
  max: 1,
  prepare: false,
};

export async function assertIsolatedPostgres(db: postgres.Sql) {
  const row = (
    await db`select current_database() as name, host(inet_server_addr()) as address, current_setting('data_directory') as directory`
  )[0];
  const unix = socket?.startsWith("/tmp/focli-premium-tests.") && row?.["address"] === null;
  const native =
    windows &&
    row?.["address"] === "127.0.0.1" &&
    typeof row?.["directory"] === "string" &&
    path.resolve(row["directory"]) === path.resolve(directory!, "data");
  if (row?.["name"] !== "focli_premium_test" || (!unix && !native))
    throw new Error("Refusing non-isolated test database");
}
