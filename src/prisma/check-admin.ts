import "dotenv/config";
import { db } from "./db";
import { verifyPassword } from "@/modules/auth/auth.utils";

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("Admin credentials missing from .env");
  }

  const user = await db.orm.public.User
    .where({ email: email.toLowerCase().trim() })
    .first();

  if (!user) {
    console.log("USER NOT FOUND");
    return;
  }

  console.log("User found:", user.email);
  console.log("Active:", user.isActive);

  const passwordValid = await verifyPassword(
    password,
    user.passwordHash
  );

  console.log("Password valid:", passwordValid);
}

main().catch(console.error);