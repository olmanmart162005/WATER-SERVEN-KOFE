import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: fileURLToPath(new URL(".env", import.meta.url)), quiet: true });

const url = process.env.DATABASE_URL_DIRECT;
if (!url) {
  throw new Error("Falta DATABASE_URL_DIRECT en Backend/.env");
}

export default defineConfig({
  dialect: "postgresql",
  schemaFilter: ["public"],
  out: "./src/db/generated",
  dbCredentials: { url },
});
