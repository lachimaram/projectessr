/**
 * Script to add a product to the database via the API
 * Usage: node scripts/add-product.js
 */

const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const BASE_URL = process.env.BASE_URL || "http://localhost:3000/api";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN; // You'll need to set this

async function addProduct(productData) {
  try {
    console.log("🔄 Adding product:", productData.name);

    const response = await fetch(`${BASE_URL}/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ADMIN_TOKEN}`,
      },
      body: JSON.stringify(productData),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to add product: ${response.status} ${error}`);
    }

    const result = await response.json();
    console.log("✅ Product added successfully!");
    console.log("Product ID:", result.id);
    console.log("Barcode:", result.barcode);
    console.log("Full Product:", JSON.stringify(result, null, 2));

    return result;
  } catch (error) {
    console.error("❌ Error adding product:", error.message);
    process.exit(1);
  }
}

// Example product data - replace with actual product details
const productData = {
  name: "Pure Water",
  barcode: "3591519000017", // Replace with actual barcode from your product
  brand: "Sida",
  imageUrl: null,
  ingredients: "Water",
  categoryId: 1, // Adjust based on your category IDs
};

console.log("🚀 Starting product addition...");
console.log("API Base URL:", BASE_URL);
console.log("Using Token:", ADMIN_TOKEN ? "✅ Found" : "❌ Not found");

if (!ADMIN_TOKEN) {
  console.error("❌ ADMIN_TOKEN not found in environment variables!");
  console.error("Please set ADMIN_TOKEN in your .env file");
  process.exit(1);
}

addProduct(productData);
