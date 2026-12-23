// import 'dotenv/config';
// import postgres from '@prisma/orm-postgres/runtime';
// import { contractFromJson } from '@prisma/orm-postgres/static';
// import type { Contract } from './contract.d.js';
// import contractJson from './contract.json' with { type: 'json' };

// export const contract = contractFromJson<Contract>(contractJson);

// export const db = postgres({
//   contract,
//   url: process.env['DATABASE_URL']!,
// });

import "dotenv/config";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./contract.d.js";
import contractJson from "./contract.json" with { type: "json" };

export const contract = contractFromJson<Contract>(contractJson);

const isIntegrationTest =
  process.env.APP_DATABASE_MODE === "integration-test";

const databaseUrl = isIntegrationTest
  ? process.env.TEST_DATABASE_URL
  : process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Database connection URL is not configured.");
}

export const db = postgres({
  contract,
  url: databaseUrl,
});