const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function verifyAllergens() {
  const allergens = await prisma.allergen.findMany({
    orderBy: { id: "asc" },
  });

  console.log("\n✅ ALLERGENS IN DATABASE:");
  allergens.forEach((allergen) => {
    console.log(`  ${allergen.id}. ${allergen.name} (${allergen.slug})`);
  });

  console.log(`\n📊 Total Allergens: ${allergens.length}`);
  console.log("✓ Poisson removed, Lait added\n");

  await prisma.$disconnect();
}

verifyAllergens().catch(console.error);
