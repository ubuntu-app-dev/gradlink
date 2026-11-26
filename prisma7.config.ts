import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Next.js keeps secrets in .env.local, but the Prisma CLI only reads .env, so load both.
config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Migrations and the CLI use DIRECT_URL when it is set (Supabase needs a direct connection for them).
  // With a local PostgreSQL there is only one URL, so they fall back to DATABASE_URL. The app itself uses DATABASE_URL (see lib/prisma.ts).
  datasource: { url: process.env.DIRECT_URL ?? env("DATABASE_URL") },
});

// import "dotenv/config";
// import { defineConfig, env } from "prisma/config";

// export default defineConfig({
//   schema: "prisma/schema.prisma",

//   migrations: {
//     path: "prisma/migrations",
//   },

//   datasource: {
//     url: env("DATABASE_URL"),
//   },
// });
