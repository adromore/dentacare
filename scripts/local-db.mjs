// Local PostgreSQL for development — no Docker required.
//   npm run db:local        start (runs in the background)
//   npm run db:local stop   stop
//
// Uses the PostgreSQL binaries shipped by the `embedded-postgres` package.
// The server is started through pg_ctl, which drops administrator rights on
// Windows (postgres.exe refuses to run as an admin user).
import EmbeddedPostgres from "embedded-postgres";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const PORT = Number(process.env.LOCAL_DB_PORT ?? 54329);
const DB_NAME = "dentacare";
// Relative path: absolute Windows paths break the bundled initdb invocation.
const dataDir = ".local-db/data";
const logFile = ".local-db/postgres.log";

const platform = process.platform === "win32" ? "windows" : process.platform;
const { pg_ctl } = await import(`@embedded-postgres/${platform}-${process.arch}`);
// stdio must not be piped for "start": the server inherits the handles and execFileSync would hang.
const ctl = (...args) => execFileSync(pg_ctl, ["-D", dataDir, ...args], { stdio: "ignore" });

if (process.argv[2] === "stop") {
  try {
    ctl("-m", "fast", "-w", "stop");
    console.log("PostgreSQL stopped.");
  } catch {
    console.log("PostgreSQL is not running.");
  }
  process.exit(0);
}

if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
  console.log("Initialising local PostgreSQL cluster…");
  mkdirSync(".local-db", { recursive: true });
  const cluster = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: true,
    // Windows defaults to the OS code page (e.g. WIN1251); Uzbek text needs UTF8.
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  await cluster.initialise();
}

let running = false;
try {
  ctl("status");
  running = true;
} catch {
  // not running
}

if (!running) {
  ctl("-o", `-p ${PORT}`, "-l", logFile, "-w", "start");
}

const client = new pg.Client({
  host: "localhost",
  port: PORT,
  user: "postgres",
  password: "postgres",
  database: "postgres",
});
await client.connect();
const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [DB_NAME]);
if (!rowCount) {
  await client.query(`CREATE DATABASE ${DB_NAME} ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`);
  console.log(`Database "${DB_NAME}" created.`);
}
await client.end();

console.log(`PostgreSQL ready: postgresql://postgres:postgres@localhost:${PORT}/${DB_NAME}`);
