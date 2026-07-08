/**
 * sync-categories.js
 * Adds the full category tree to the existing database.
 * Safe to run multiple times — uses upsert/findFirst, never deletes.
 * Run: node scripts/sync-categories.js
 */

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const categoryTree = [
  {
    name: "Produits laitiers",
    children: ["Fromages", "Yaourts", "Lait & Crème", "Beurre"],
  },
  {
    name: "Boulangerie & Pâtisserie",
    children: ["Pain", "Gâteaux traditionnels", "Biscuits", "Viennoiseries"],
  },
  {
    name: "Épicerie sèche",
    children: [
      "Pâtes & Couscous",
      "Riz & Céréales",
      "Légumineuses",
      "Huiles & Graisses",
      "Sucre & Farines",
    ],
  },
  {
    name: "Boissons",
    children: ["Jus de fruits", "Eaux minérales", "Sodas", "Sirops"],
  },
  {
    name: "Snacks & Confiserie",
    children: ["Chips & Crackers", "Chocolat", "Bonbons", "Fruits secs & Noix"],
  },
  {
    name: "Conserves & Plats cuisinés",
    children: [
      "Conserves de légumes",
      "Conserves de poisson",
      "Plats cuisinés",
    ],
  },
  {
    name: "Viande & Charcuterie",
    children: ["Viande fraîche", "Charcuterie halal", "Volaille"],
  },
  {
    name: "Condiments & Épices",
    children: ["Épices", "Harissa & Sauces", "Sel & Poivre"],
  },
  {
    name: "Bébé & Enfant",
    children: ["Laits infantiles", "Petits pots", "Céréales bébé"],
  },
];

async function main() {
  let parentCount = 0;
  let childCount = 0;

  for (const cat of categoryTree) {
    // Find or create parent
    let parent = await prisma.category.findFirst({
      where: { name: cat.name, parentId: null },
    });

    if (!parent) {
      parent = await prisma.category.create({ data: { name: cat.name } });
      parentCount++;
      console.log(`  + Catégorie parente: "${cat.name}"`);
    } else {
      console.log(`  ✓ Existe déjà: "${cat.name}"`);
    }

    for (const childName of cat.children) {
      const existing = await prisma.category.findFirst({
        where: { name: childName, parentId: parent.id },
      });

      if (!existing) {
        await prisma.category.create({
          data: { name: childName, parentId: parent.id },
        });
        childCount++;
        console.log(`    + Sous-catégorie: "${childName}"`);
      } else {
        console.log(`    ✓ Existe déjà: "${childName}"`);
      }
    }
  }

  console.log(
    `\n✅ Terminé — ${parentCount} catégories et ${childCount} sous-catégories ajoutées.`,
  );
}

main()
  .catch((e) => {
    console.error("❌ Erreur:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
