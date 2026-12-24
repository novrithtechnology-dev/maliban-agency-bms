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

    // Supplier - Maliban Biscuit Manufactories
  const existingSupplier = await db.orm.public.Supplier
    .where({ supplierCode: "SUP-MAL-001" })
    .first();

  if (!existingSupplier) {
    await db.orm.public.Supplier.create({
      supplierName: "Maliban Biscuit Manufactories (Pvt) Ltd.",
      supplierCode: "SUP-MAL-001",
      contactPerson: null,
      telephone: "+94 11 5555000",
      email: "cic@malibangroup.lk",
      address: "P.O. Box 389, Galle Road, Ratmalana, Sri Lanka",
      description: "Biscuit and confectionery manufacturer and supplier.",
      isActive: true,
    });

    console.log("Supplier created: Maliban Biscuit Manufactories");
  } else {
    console.log("Supplier already exists: Maliban Biscuit Manufactories");
  }

    // Purchase Number Sequence
  const existingPurchaseSequence = await db.orm.public.NumberSequence

    .where({ documentType: "PURCHASE" })
    .first();

  if (!existingPurchaseSequence) {
    await db.orm.public.NumberSequence.create({
      documentType: "PURCHASE",
      prefix: "PUR",
      currentNumber: BigInt(0),
      numberLength: 5,
    });

    console.log("Purchase number sequence created: PUR-00001");
  } else {
    console.log("Purchase number sequence already exists.");
  }

  console.log("Master data seeding completed.");
}

main()
  .catch((error) => {
    console.error("Master data seeding failed:", error);
    process.exit(1);
  });