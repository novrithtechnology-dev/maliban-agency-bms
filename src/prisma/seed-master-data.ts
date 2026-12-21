import "dotenv/config";
import { db } from "./db";

async function main() {
  console.log("Starting master data seeding...");

  // Category
  const existingCategory = await db.orm.public.Category
    .where({ categoryName: "Biscuit" })
    .first();

  if (!existingCategory) {
    await db.orm.public.Category.create({
      categoryName: "Biscuit",
      description: "Biscuit products",
      isActive: true,
    });

    console.log("Category created: Biscuit");
  } else {
    console.log("Category already exists: Biscuit");
  }

  // Unit
  const existingUnit = await db.orm.public.Unit
    .where({ unitCode: "PACKET" })
    .first();

  if (!existingUnit) {
    await db.orm.public.Unit.create({
      unitName: "Packet",
      unitCode: "PACKET",
      isActive: true,
    });

    console.log("Unit created: Packet");
  } else {
    console.log("Unit already exists: Packet");
  }

  // Case
  const existingCase = await db.orm.public.Case
    .where({ caseName: "Box" })
    .first();

  if (!existingCase) {
    await db.orm.public.Case.create({
      caseName: "Box",
      caseCode: "BOX",
      isActive: true,
    });

    console.log("Case created: Box");
  } else {
    console.log("Case already exists: Box");
  }

  console.log("Master data seeding completed.");
}

main()
  .catch((error) => {
    console.error("Master data seeding failed:", error);
    process.exit(1);
  });