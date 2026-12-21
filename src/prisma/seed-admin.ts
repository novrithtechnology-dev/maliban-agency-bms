import "dotenv/config";
import { db } from "./db";
import { hashPassword } from "@/modules/auth/auth.utils";

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required.");
  }

  const normalizedEmail = email.toLowerCase().trim();

  if (password.length < 8) {
    throw new Error("Admin password must contain at least 8 characters.");
  }

  // Check existing username or email
  const [existingEmail, existingUsername] = await Promise.all([
    db.orm.public.User.where({ email: normalizedEmail }).first(),
    db.orm.public.User.where({ username: "admin" }).first(),
  ]);

  if (existingEmail || existingUsername) {
    throw new Error(
      "Admin username or email already exists. Check the existing user."
    );
  }

  // Find or create ADMIN role
  let adminRole = await db.orm.public.Role
    .where({ name: "ADMIN" })
    .first();

  if (!adminRole) {
    adminRole = await db.orm.public.Role.create({
      name: "ADMIN",
      description: "System Administrator",
    });
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create admin user
  await db.orm.public.User.create({
    username: "admin",
    email: normalizedEmail,
    passwordHash,
    fullName: "System Administrator",
    isActive: true,
    roleId: adminRole.id,
  });

  console.log("Admin account created successfully.");
  console.log(`Email: ${normalizedEmail}`);
}

main().catch((error) => {
  console.error("Admin creation failed:", error);
  process.exit(1);
});