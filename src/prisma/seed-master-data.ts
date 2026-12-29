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

    // Sales Rep
  const salesReps = [
    "Buddika Nilanga",
  ];

  for (const repName of salesReps) {
    const existingSalesRep = await db.orm.public.SalesRep
      .where({ repName })
      .first();

    if (!existingSalesRep) {
      await db.orm.public.SalesRep.create({
        repName,
        isActive: true,
      });

      console.log(`Sales Rep created: ${repName}`);
    } else {
      console.log(`Sales Rep already exists: ${repName}`);
    }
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



    // Loading Summary Number Sequence
  const existingLoadingSummarySequence = await db.orm.public.NumberSequence
    .where({ documentType: "LOADING_SUMMARY" })
    .first();

  if (!existingLoadingSummarySequence) {
    await db.orm.public.NumberSequence.create({
      documentType: "LOADING_SUMMARY",
      prefix: "LDS",
      currentNumber: BigInt(0),
      numberLength: 5,
    });

    console.log("Loading Summary number sequence created: LDS-00001");
  } else {
    console.log("Loading Summary number sequence already exists.");
  }

    // External Sales Number Sequence
  const existingExternalSaleSequence = await db.orm.public.NumberSequence
    .where({ documentType: "EXTERNAL_SALE" })
    .first();

  if (!existingExternalSaleSequence) {
    await db.orm.public.NumberSequence.create({
      documentType: "EXTERNAL_SALE",
      prefix: "ESS",
      currentNumber: BigInt(0),
      numberLength: 5,
    });

    console.log("External Sales number sequence created: ESS-00001");
  } else {
    console.log("External Sales number sequence already exists.");
  }

  console.log("Master data seeding completed.");
}

main()
  .catch((error) => {
    console.error("Master data seeding failed:", error);
    process.exit(1);
  });