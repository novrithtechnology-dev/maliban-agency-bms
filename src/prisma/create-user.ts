
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { db } from "./db";
import { hashPassword } from "@/modules/auth/auth.utils";

async function main() {
  const rl = createInterface({ input, output });

  try {
    const username = (
      await rl.question("Username: ")
    ).trim().toLowerCase();

    const email = (
      await rl.question("Email: ")
    ).trim().toLowerCase();

    const fullName = (
      await rl.question("Full Name: ")
    ).trim();

    const roleName = (
      await rl.question("Role (ADMIN/MANAGER/STAFF): ")
    ).trim().toUpperCase();

    const password = await rl.question("Password: ");

    if (!username || !email || !fullName || !roleName || !password) {
      throw new Error("All fields are required.");
    }

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    const [existingEmail, existingUsername] = await Promise.all([
      db.orm.public.User.where({ email }).first(),
      db.orm.public.User.where({ username }).first(),
    ]);

    if (existingEmail) {
      throw new Error("Email already exists.");
    }

    if (existingUsername) {
      throw new Error("Username already exists.");
    }

    const role = await db.orm.public.Role
      .where({ name: roleName })
      .first();

    if (!role) {
      throw new Error(`Role "${roleName}" does not exist.`);
    }

    const passwordHash = await hashPassword(password);

    await db.orm.public.User.create({
      username,
      email,
      fullName,
      passwordHash,
      isActive: true,
      roleId: role.id,
    });

    console.log("\nUser created successfully.");
    console.log(`Username: ${username}`);
    console.log(`Email: ${email}`);
    console.log(`Role: ${roleName}`);
  } finally {
    rl.close();
  }
}

main()
  .catch((error) => {
    console.error("\nUser creation failed:", error.message);
    process.exitCode = 1;
  });
