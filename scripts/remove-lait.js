const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  await prisma.productAllergen.deleteMany({ where: { allergenId: 2 } });
  await prisma.userAllergen.deleteMany({ where: { allergenId: 2 } });
  await prisma.submissionAllergen.deleteMany({ where: { allergenId: 2 } });
  await prisma.allergen.delete({ where: { id: 2 } });
  console.log("✓ Allergène Lait (id=2) supprimé");
  await prisma.$disconnect();
}

main().catch(console.error);
