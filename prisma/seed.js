const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  // ✅ 1. HASH PASSWORD
  const hash = await bcrypt.hash("admin123", 10);

  // ✅ 2. ALLERGENS
  const allergensData = [
    { name: "Gluten", slug: "gluten" },
    { name: "Arachides", slug: "arachides" },
    { name: "Fruits à coque", slug: "fruits-a-coque" },
    { name: "Œufs", slug: "oeufs" },
    { name: "Soja", slug: "soja" },
    { name: "Lactose", slug: "lactose" },
  ];

  const allergens = {};

  for (const a of allergensData) {
    const item = await prisma.allergen.upsert({
      where: { slug: a.slug },
      update: {},
      create: a,
    });
    allergens[a.slug] = item;
  }

  console.log("✓ Allergènes OK");

  // ✅ 3. ADMIN USER
  const admin = await prisma.user.upsert({
    where: { email: "admin@allerguide.dz" },
    update: { role: "admin" },
    create: {
      name: "Admin",
      email: "admin@allerguide.dz",
      passwordHash: hash,
      role: "admin",
    },
  });

  console.log("✓ Admin OK");

  // ✅ 4. USER NORMAL
  const user = await prisma.user.upsert({
    where: { email: "user@test.com" },
    update: {},
    create: {
      name: "Test User",
      email: "user@test.com",
      passwordHash: hash,
    },
  });

  console.log("✓ User OK");

  // ✅ 5. CATEGORIES
  const categoriesData = [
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
      children: [
        "Chips & Crackers",
        "Chocolat",
        "Bonbons",
        "Fruits secs & Noix",
      ],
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

  const categories = {};

  for (const cat of categoriesData) {
    let parent = await prisma.category.findFirst({
      where: { name: cat.name, parentId: null },
    });

    if (!parent) {
      parent = await prisma.category.create({
        data: { name: cat.name },
      });
    }

    categories[cat.name] = parent;

    for (const childName of cat.children) {
      let child = await prisma.category.findFirst({
        where: { name: childName, parentId: parent.id },
      });

      if (!child) {
        child = await prisma.category.create({
          data: {
            name: childName,
            parentId: parent.id,
          },
        });
      }

      categories[childName] = child;
    }
  }

  console.log("✓ Categories OK");

  // ✅ 6. PRODUCTS
  const product1 = await prisma.product.upsert({
    where: { barcode: "12345678" },
    update: {
      name: "Lait Candia",
      brand: "Candia",
      ingredients: "Lait, lactose",
      categoryId: categories["Lait & Crème"].id,
      imageUrl: "/uploads/lait.jpg",
    },
    create: {
      name: "Lait Candia",
      barcode: "12345678",
      brand: "Candia",
      ingredients: "Lait, lactose",
      categoryId: categories["Lait & Crème"].id,
      imageUrl: "/uploads/lait.jpg",
      allergens: {
        create: [
          {
            allergenId: allergens["lactose"].id,
            level: "present",
          },
        ],
      },
    },
  });

  const product2 = await prisma.product.upsert({
    where: { barcode: "87654321" },
    update: {
      name: "Chips Lay's",
      brand: "Lay's",
      ingredients: "Pomme de terre, huile, sel",
      categoryId: categories["Chips & Crackers"].id,
      imageUrl: "/uploads/chips.jpg",
    },
    create: {
      name: "Chips Lay's",
      barcode: "87654321",
      brand: "Lay's",
      ingredients: "Pomme de terre, huile, sel",
      categoryId: categories["Chips & Crackers"].id,
      imageUrl: "/uploads/chips.jpg",
    },
  });

  const product3 = await prisma.product.upsert({
    where: { barcode: "6133275000018" },
    update: {
      name: "Water Bottle",
      brand: "Sida",
      ingredients: "Water, minerals",
      categoryId: categories["Eaux minérales"].id,
      imageUrl: "/uploads/water.jpg",
    },
    create: {
      name: "Water Bottle",
      barcode: "6133275000018",
      brand: "Sida",
      ingredients: "Water, minerals",
      categoryId: categories["Eaux minérales"].id,
      imageUrl: "/uploads/water.jpg",
    },
  });

  console.log("✓ Produits OK");

  // ✅ 7. PRODUIT: Bnina Yaourt
  const productBnina = await prisma.product.upsert({
    where: { barcode: "6130760001482" },
    update: {
      name: "Bnina Yaourt",
      brand: "soumam",
      ingredients: "Lait, cacao, chocolat",
      categoryId: categories["Yaourts"].id,
      imageUrl: "/uploads/bnina-yaourt.jpg",
    },
    create: {
      name: "Bnina Yaourt",
      barcode: "6130760001482",
      brand: "soumam",
      ingredients: "Lait, cacao, chocolat",
      categoryId: categories["Yaourts"].id,
      imageUrl: "/uploads/bnina-yaourt.jpg",
      allergens: {
        create: [
          {
            allergenId: allergens["lactose"].id,
            level: "present",
          },
        ],
      },
    },
  });

  console.log("✓ Bnina Yaourt OK");

  // ✅ 8. PRODUIT: Jnina Yaourt
  const productJnina = await prisma.product.upsert({
    where: { barcode: "6130760001611" }, // ← remplace par le vrai barcode si disponible
    update: {
      name: "Jnina Yaourt",
      brand: "soumam",
      ingredients: "Lait, cacao, chocolat, fruits à coque, blé",
      categoryId: categories["Yaourts"].id,
      imageUrl: "/uploads/jnina-yaourt.jpg",
    },
    create: {
      name: "Jnina Yaourt",
      barcode: "6130760001611", // ← remplace par le vrai barcode si disponible
      brand: "soumam",
      ingredients: "Lait, cacao, chocolat, fruits à coque, blé",
      categoryId: categories["Yaourts"].id,
      imageUrl: "/uploads/jnina-yaourt.jpg",
      allergens: {
        create: [
          {
            allergenId: allergens["fruits-a-coque"].id,
            level: "present",
          },
          {
            allergenId: allergens["gluten"].id,
            level: "present",
          },
          {
            allergenId: allergens["lactose"].id,
            level: "present",
          },
        ],
      },
    },
  });

  console.log("✓ Jnina Yaourt OK");

  // ✅ 9. USER ALLERGEN (profil utilisateur)
  try {
    await prisma.userAllergen.create({
      data: {
        userId: user.id,
        allergenId: allergens["lactose"].id,
        severity: "allergie_severe",
      },
    });

    console.log("✓ User allergen OK");
  } catch (err) {
    console.log("⚠️  User allergen already exists");
  }

  // ✅ 10. ALTERNATIVES
  try {
    await prisma.alternative.upsert({
      where: {
        unsafeProductId_safeProductId: {
          unsafeProductId: product1.id,
          safeProductId: product2.id,
        },
      },
      update: {},
      create: {
        unsafeProductId: product1.id,
        safeProductId: product2.id,
      },
    });
    console.log("✓ Alternative product1 → product2 OK");
  } catch (err) {
    console.log("⚠️  Alternatives already exist");
  }

  // ✅ 11. ALTERNATIVE: Bnina est une alternative safe pour Jnina
  try {
    await prisma.alternative.upsert({
      where: {
        unsafeProductId_safeProductId: {
          unsafeProductId: productJnina.id,
          safeProductId: productBnina.id,
        },
      },
      update: {},
      create: {
        unsafeProductId: productJnina.id,
        safeProductId: productBnina.id,
      },
    });
    console.log("✓ Alternative Jnina → Bnina OK");
  } catch (err) {
    console.log("⚠️  Alternative Jnina → Bnina already exists");
  }

  // ✅ 12. SUBMISSION (pending)
  try {
    const submission = await prisma.productSubmission.create({
      data: {
        submittedById: user.id,
        name: "Produit inconnu",
        barcode: "99999999",
        ingredients: "Sucre, lait",
        status: "pending",
      },
    });

    console.log("✓ Submission OK");

    // ✅ 13. NOTIFICATION
    await prisma.notification.create({
      data: {
        userId: user.id,
        submissionId: submission.id,
        type: "info",
        title: "Soumission envoyée",
        message: "Votre produit est en attente de validation",
      },
    });

    console.log("✓ Notification OK");
  } catch (err) {
    console.log("⚠️  Submission or Notification already exist");
  }

  console.log("\n🔥 LOGIN:");
  console.log("Admin → admin@allerguide.dz / admin123");
  console.log("User  → user@test.com / admin123");
}

main()
  .catch((e) => {
    console.error("❌ ERREUR:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
