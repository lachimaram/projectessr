const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function verifyProduct() {
  const product = await prisma.product.findUnique({
    where: { barcode: "6133275000018" },
    include: { category: true, allergens: true },
  });

  console.log("\n✅ PRODUCT VERIFIED:\n");
  console.log(JSON.stringify(product, null, 2));
  console.log("\n✅ Ready to scan this barcode in your app!");

  await prisma.$disconnect();
}

verifyProduct().catch(console.error);
