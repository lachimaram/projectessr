# Allergen Detection Integration Guide

## Overview

The allergen detection system automatically detects when products from the backend contain the user's selected allergens. It provides real-time product filtering and safety checking.

## How It Works

### 1. **Allergens Load from Backend**

When the app starts, allergens are automatically fetched from the backend `/allergens` endpoint and cached.

```typescript
// AllergenContext automatically loads allergens on app initialization
const { availableAllergens, selectedAllergenNames } = useAllergens();
```

### 2. **User Selects Allergens**

Users select their allergens in the app. This selection is:

- Stored locally in AsyncStorage
- Synced to the backend user profile
- Available throughout the app via `useAllergens()` hook

### 3. **Products Detected Against Selected Allergens**

When products are loaded from the backend, they are automatically checked against the user's selected allergens.

## Usage in Components

### Basic Usage - Check if Product is Safe

```typescript
import { useAllergenDetection } from "@/context/AllergenContext";
import { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  const { isProductSafe, checkProduct } = useAllergenDetection();

  // Check if product is safe
  const isSafe = isProductSafe(product);

  // Get detailed allergen information
  const allergenInfo = checkProduct(product);

  return (
    <View>
      <Text>{product.name}</Text>
      {!isSafe && (
        <Text style={{ color: "red" }}>
          ⚠️ Contains: {allergenInfo.detectedAllergens.join(", ")}
        </Text>
      )}
      {isSafe && (
        <Text style={{ color: "green" }}>✓ Safe</Text>
      )}
    </View>
  );
}
```

### Full Allergen Detection Details

```typescript
import { useAllergens } from "@/context/AllergenContext";
import { Product } from "@/types";

export function ProductDetail({ product }: { product: Product }) {
  const { checkProductForAllergens } = useAllergens();

  const {
    hasDangerousAllergens,
    detectedAllergens,
    safetyStatus
  } = checkProductForAllergens(product);

  return (
    <View>
      <Text>Safety Status: {safetyStatus}</Text>
      {hasDangerousAllergens ? (
        <>
          <Text>Dangerous Allergens:</Text>
          {detectedAllergens.map(allergen => (
            <Text key={allergen}>• {allergen}</Text>
          ))}
        </>
      ) : (
        <Text>This product is safe for you!</Text>
      )}
    </View>
  );
}
```

### Filter Products List

```typescript
import { useCallback, useEffect, useState } from "react";
import { fetchProducts } from "@/services/productService";
import { useAllergens } from "@/context/AllergenContext";
import { Product } from "@/types";

export function ProductList() {
  const [safeProducts, setSafeProducts] = useState<Product[]>([]);
  const [dangerousProducts, setDangerousProducts] = useState<Product[]>([]);
  const { isProductSafe } = useAllergens();

  useEffect(() => {
    const loadProducts = async () => {
      const products = await fetchProducts();

      const safe: Product[] = [];
      const dangerous: Product[] = [];

      products.forEach(product => {
        if (isProductSafe(product)) {
          safe.push(product);
        } else {
          dangerous.push(product);
        }
      });

      setSafeProducts(safe);
      setDangerousProducts(dangerous);
    };

    loadProducts();
  }, [isProductSafe]);

  return (
    <View>
      <Text>Safe Products ({safeProducts.length})</Text>
      {/* Render safe products */}

      <Text>Products with Allergens ({dangerousProducts.length})</Text>
      {/* Render dangerous products */}
    </View>
  );
}
```

### Using Backend Product Filtering Service

```typescript
import { filterProductsByUserAllergens } from "@/services/productService";
import { useAllergens } from "@/context/AllergenContext";

export function FilteredProductsScreen() {
  const { selectedAllergenNames } = useAllergens();
  const [dangerousProducts, setDangerousProducts] = useState([]);
  const [safeProducts, setSafeProducts] = useState([]);

  useEffect(() => {
    const filterProducts = async () => {
      const { dangerousProducts, safeProducts } =
        await filterProductsByUserAllergens(selectedAllergenNames);

      setDangerousProducts(dangerousProducts);
      setSafeProducts(safeProducts);
    };

    filterProducts();
  }, [selectedAllergenNames]);

  return (
    // Display filtered products
  );
}
```

## API Functions

### `useAllergens()`

Main hook to access allergen context.

**Returns:**

```typescript
{
  selectedAllergens: string[];           // Allergen IDs
  selectedAllergenNames: string[];       // Allergen names
  availableAllergens: Allergen[];        // All available allergens from backend
  toggleAllergen: (id: string) => Promise<void>;
  isAllergenSelected: (id: string) => boolean;
  checkProductForAllergens: (product: Product) => DetectionResult;
  isProductSafe: (product: Product) => boolean;
  isLoading: boolean;
}
```

### `useAllergenDetection()`

Simplified hook for product detection.

**Returns:**

```typescript
{
  checkProduct: (product: Product) => DetectionResult;
  isProductSafe: (product: Product) => boolean;
}
```

### `detectAllergenPresence(product, selectedAllergenNames)`

Direct function to check a product.

**Returns:**

```typescript
{
  hasDangerousAllergens: boolean;
  detectedAllergens: string[];
  safetyStatus: SafetyStatus; // "safe" | "danger" | "warning" | "unknown"
}
```

### `filterProductsByUserAllergens(selectedAllergenNames)`

Async function to filter all products from backend.

**Returns:**

```typescript
{
  dangerousProducts: Product[];
  safeProducts: Product[];
}
```

## Data Flow

```
┌─────────────────────────────────────────────────────────┐
│ Backend                                                 │
│ ├─ GET /allergens → Returns all allergens              │
│ ├─ POST /allergens/{id} → User selects allergen        │
│ └─ GET /products → Returns all products with allergens │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│ AllergenContext                                         │
│ ├─ Loads allergens on app start                        │
│ ├─ Manages user's selected allergens                   │
│ ├─ Exposes allergen data via useAllergens()            │
│ └─ Provides detection functions                        │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│ Components                                              │
│ ├─ Use useAllergens() or useAllergenDetection()        │
│ ├─ Check products against selected allergens           │
│ ├─ Display safety status to users                      │
│ └─ Filter product lists                                │
└─────────────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────────────┐
│ User                                                    │
│ ├─ Sees if products are safe                           │
│ ├─ Knows which allergens are in products               │
│ └─ Makes informed decisions                            │
└─────────────────────────────────────────────────────────┘
```

## Example: Scan Results Screen

Here's a complete example integrating allergen detection in a scan results screen:

```typescript
import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useAllergenDetection } from "@/context/AllergenContext";
import { Product } from "@/types";

export function ScanResultsScreen({ product }: { product: Product }) {
  const { checkProduct, isProductSafe } = useAllergenDetection();
  const safe = isProductSafe(product);
  const result = checkProduct(product);

  return (
    <View style={styles.container}>
      <Text style={styles.productName}>{product.name}</Text>

      <View
        style={[
          styles.statusBadge,
          { backgroundColor: safe ? "#4CAF50" : "#F44336" }
        ]}
      >
        <Text style={styles.statusText}>
          {safe ? "✓ Safe" : "⚠ Contains Allergens"}
        </Text>
      </View>

      {result.detectedAllergens.length > 0 && (
        <View style={styles.allergenList}>
          <Text style={styles.allergenTitle}>Allergens Found:</Text>
          {result.detectedAllergens.map(allergen => (
            <Text key={allergen} style={styles.allergenItem}>
              • {allergen}
            </Text>
          ))}
        </View>
      )}

      <Text style={styles.allAllergens}>
        All Allergens: {product.allergens.join(", ")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  productName: { fontSize: 20, fontWeight: "bold", marginBottom: 16 },
  statusBadge: { padding: 12, borderRadius: 8, marginBottom: 16 },
  statusText: { color: "white", fontWeight: "bold", textAlign: "center" },
  allergenList: { marginTop: 16, marginBottom: 16 },
  allergenTitle: { fontWeight: "bold", marginBottom: 8 },
  allergenItem: { marginLeft: 16, marginBottom: 4 },
  allAllergens: { fontSize: 12, color: "#666" },
});
```

## Testing the Integration

1. **Verify Backend Connection:**

   ```bash
   curl http://localhost:3000/api/allergens
   curl http://localhost:3000/api/products
   ```

2. **Check Allergen Selection:**
   - Navigate to allergen selection screen
   - Select some allergens
   - Verify they're saved to AsyncStorage

3. **Check Product Detection:**
   - View products in any product list
   - Products should show safety status
   - Dangerous allergens should be highlighted

4. **Check Backend Sync:**
   - Select allergens in app
   - Verify they appear in user profile on backend
   - Restart app and verify allergens persist

## Troubleshooting

### Products not updating when allergens selected

- Ensure you're using `useAllergenDetection()` or `useAllergens()` in the component
- Check that selectedAllergenNames is being used in dependencies
- Verify backend is returning products with allergen data

### Allergens not loading

- Check backend is running on localhost:3000
- Verify `/allergens` endpoint returns data
- Check AllergenContext error logs

### Products showing as safe when they should be dangerous

- Verify allergen names match between backend and display
- Check for case sensitivity issues
- Ensure product allergens are properly mapped from backend

## Next Steps

1. **Update Scan Screen** - Show detected allergens when barcode is scanned
2. **Add Allergen Warnings** - Toast/alerts when viewing products with allergens
3. **Implement Smart Search** - Filter search results by safety
4. **Add History Filtering** - Show only dangerous products in history
5. **Backend Endpoint** - Create `/products/filter?allergens=...` endpoint for server-side filtering
