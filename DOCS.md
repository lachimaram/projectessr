# AllergyScanner — Documentation Architecture

Voici une explication complète de chaque page frontend, sa relation avec le backend, et les connexions entre elles.

---

## Table des matières

1. [Structure générale](#1-structure-générale)
2. [Base de données (Prisma)](#2-base-de-données-prisma)
3. [Pages & Écrans Frontend](#3-pages--écrans-frontend)
4. [Backend — Endpoints API](#4-backend--endpoints-api)
5. [Contextes (State global)](#5-contextes-state-global)
6. [Services (Couche API)](#6-services-couche-api)
7. [Schéma des relations Front ↔ Back](#7-schéma-des-relations-front--back)

---

## 1. Structure générale

```
FRONTEND (Expo/React Native)      <──HTTP/JSON──>    BACKEND (Express + Prisma)
allergyScanner/                                       expressrail/

  app/         → Pages/Écrans                           src/routes/     → Routes
  context/     → State global                           src/controllers → Logique
  services/    → Appels API                             src/middleware  → Auth/isAdmin
  types/       → Types TypeScript                       prisma/schema   → Base de données
```

**URL Backend** : `http://192.168.100.8:3000/api`

---

## 2. Base de données (Prisma)

### Modèles principaux

| Modèle            | Description                                                             |
| ----------------- | ----------------------------------------------------------------------- |
| `User`            | Utilisateur (nom, email, mot de passe hashé, rôle: user/admin)          |
| `Product`         | Produit (nom, code-barres, marque, image, ingrédients)                  |
| `Allergen`        | Allergène (nom, slug)                                                   |
| `ProductAllergen` | Relation produit ↔ allergène avec **level** (traces/present/fort)       |
| `Category`        | Catégorie de produit (hiérarchique: parent → enfants)                   |
| `UserAllergen`    | Allergènes sélectionnés par l'utilisateur                               |
| `ScanHistory`     | Historique des scans d'un utilisateur                                   |
| `Submission`      | Produit soumis par un utilisateur (en attente de validation admin)      |
| `Alternative`     | Lien entre un produit dangereux et un produit alternatif sûr            |
| `Notification`    | Notification envoyée à un utilisateur (approbation/rejet de soumission) |

### Relation clé : `ProductAllergen.level`

```
"traces"  → Avertissement jaune — peut contenir des traces
"present" → Alerte rouge — contient cet allergène
"fort"    → Alerte rouge — forte présence de l'allergène
```

---

## 3. Pages & Écrans Frontend

### Flux d'authentification

#### `app/index.tsx` — Point d'entrée

- **Rôle** : Redirige selon l'état de l'utilisateur
- **Logique** :
  - Pas d'onboarding → `/onboarding`
  - Pas de disclaimer → `/disclaimer`
  - Non connecté → `/roleSelect`
  - Connecté → `/` (tabs)
- **Pas d'appel API direct**, utilise `AuthContext`

---

#### `app/onboarding.tsx` — Introduction

- **Rôle** : Carousel de 3 slides présentant l'application
- **Action** : Enregistre `hasCompletedOnboarding` dans AsyncStorage via `AuthContext.completeOnboarding()`
- **Pas d'appel API**

---

#### `app/roleSelect.tsx` — Sélection du rôle

- **Rôle** : L'utilisateur choisit entre **Utilisateur** ou **Administrateur**
- **Navigation** :
  - Utilisateur → `/login`
  - Administrateur → `/admin-login`
- **Pas d'appel API**

---

#### `app/login.tsx` — Connexion utilisateur

- **Rôle** : Formulaire email/mot de passe
- **Appel API** : `POST /api/auth/login` via `AuthContext.loginAsUser()`
- **Résultat** : JWT Token enregistré → navigation vers tabs

---

#### `app/signup.tsx` — Inscription

- **Rôle** : Formulaire nom/email/mot de passe
- **Appel API** : `POST /api/auth/register` via `AuthContext.signup()`
- **Résultat** : Compte créé + connexion automatique

---

#### `app/admin-login.tsx` — Connexion administrateur

- **Rôle** : Formulaire séparé pour les admins
- **Appel API** : `POST /api/auth/login` via `AuthContext.loginAsAdmin()`
- **Résultat** : Redirige vers le dashboard admin

---

#### `app/disclaimer.tsx` — Avertissement légal

- **Rôle** : Conditions d'utilisation obligatoires
- **Action** : Enregistre `hasAcceptedDisclaimer` via `AuthContext.acceptDisclaimer()`
- **Pas d'appel API**

---

### Écrans principaux (Tabs — utilisateur connecté)

#### `app/(tabs)/scan.tsx` — Scanner de code-barres

- **Rôle** : Scanner un produit avec la caméra ou tester avec des codes démo
- **Étapes du flux principal** :
  1. L'utilisateur appuie sur "Scanner" → demande permission caméra
  2. `CameraView` lit les codes EAN13 / EAN8 / UPC
  3. Appel `HistoryContext.addScan(barcode)` → `POST /api/scan/barcode`
  4. **Produit trouvé** → vibration + navigation vers `product/[id]`
  5. **Produit introuvable** → modal de soumission s'ouvre automatiquement
- **Codes démo intégrés** (pour tester sans vrai produit) :
  - `12345678` → Lait Candia
  - `87654321` → Chips Lay's
  - `6130760001482` → Bnina Yaourt
  - `6130760001611` → Jnina Yaourt
- **Appels API** :
  - `POST /api/scan/barcode` → recherche le produit, enregistre dans l'historique, retourne les alternatives sûres
  - `POST /api/submissions/upload-images` → upload des photos (max 5) si produit inconnu
  - `POST /api/submissions` → soumettre un nouveau produit inconnu avec nom + code-barres + images
- **Modal de soumission** (si produit inconnu) :
  - Affiche le code-barres scanné
  - L'utilisateur saisit le nom du produit
  - L'utilisateur ajoute 1 à 5 photos depuis la galerie
  - Envoi → statut `pending` → admin reçoit la soumission dans `admin/submissions.tsx`
  - L'utilisateur reçoit une notification de réponse dans `notifications.tsx`
- **Gestion des erreurs** :
  - Session expirée → redirige vers `/login`
  - Erreur réseau → alerte "Connexion impossible"
  - Produit introuvable → ouvre la modal de soumission
- **Relations** :
  - Utilise `HistoryContext.addScan()` (enregistre dans l'historique)
  - Navigue vers `product/[id]` après scan réussi
  - Utilise `submissionService.uploadSubmissionImages()` + `createSubmission()`

---

#### `app/(tabs)/search.tsx` — Recherche de produits

- **Rôle** : Chercher des produits par nom, marque ou catégorie
- **Appels API** : `GET /api/products?search=...&categoryId=...&brand=...&limit=200`
- **Filtres disponibles** : Nom / Marque / Catégorie
- **Relations** :
  - Utilise `productService.fetchProducts()`
  - Navigue vers `product/[id]` au clic
  - Utilise `AllergenContext` pour afficher le badge de sécurité

---

#### `app/(tabs)/selectAllergies.tsx` — Mes allergènes

- **Rôle** : Sélectionner/désélectionner les allergènes de l'utilisateur
- **Appels API** :
  - `GET /api/allergens` → liste tous les allergènes disponibles
  - `POST /api/users/me/allergens` → ajouter un allergène
  - `DELETE /api/users/me/allergens/:id` → retirer un allergène
- **Relations** :
  - Utilise `AllergenContext.toggleAllergen()`
  - Ces choix impactent l'affichage dans scan, search, history, product detail

---

#### `app/(tabs)/history.tsx` — Historique des scans

- **Rôle** : Liste des produits scannés avec statut de sécurité
- **Appels API** :
  - `GET /api/scan/history` → historique
  - `DELETE /api/scan/history/:id` → supprimer une entrée
  - `DELETE /api/scan/history` → tout effacer
- **Relations** :
  - Utilise `HistoryContext`
  - Statut sécurité basé sur `allergenDetails.level` du produit
  - Navigue vers `product/[id]` au clic

---

#### `app/(tabs)/profile.tsx` — Profil utilisateur

- **Rôle** : Gestion du compte utilisateur
- **Appels API** :
  - `PUT /api/users/me` → modifier nom/email
  - `POST /api/users/me/avatar` → changer la photo
  - `DELETE /api/users/me` → supprimer le compte
- **Relations** : Utilise `AuthContext` pour les mises à jour

---

#### `app/(tabs)/notifications.tsx` — Notifications

- **Rôle** : Voir les réponses aux soumissions (approuvé/rejeté)
- **Appels API** :
  - `GET /api/notifications` → liste des notifications
  - `PUT /api/notifications/:id/read` → marquer comme lu
  - `PUT /api/notifications/read-all` → tout marquer comme lu
- **Relations** : Reçoit des notifications quand un admin approuve/rejette une soumission

---

### Détail produit

#### `app/product/[id].tsx` — Fiche produit

- **Rôle** : Affiche toutes les informations d'un produit
- **Appels API** :
  - `GET /api/products/:id` → données du produit avec allergenDetails (+ level)
  - `GET /api/alternatives/product/:id` → alternatives sûres
- **Logique de sécurité** :
  - `level = "traces"` → Carte jaune + message "peut contenir des traces de [allergène]"
  - `level = "present" / "fort"` → Carte rouge "Alerte allergène"
  - Aucun allergène détecté → Carte verte "Sûr à consommer"
- **Relations** :
  - Utilise `HistoryContext.getSafetyStatus()`
  - Utilise `AllergenContext.availableAllergens` pour les couleurs

---

### Espace Admin

#### `app/admin/dashboard.tsx` — Tableau de bord admin

- **Rôle** : Vue d'ensemble avec statistiques
- **Appels API** : `GET /api/admin/activity` → nombre de produits, soumissions, utilisateurs
- **Navigation** : Liens vers Produits, Soumissions, Utilisateurs

---

#### `app/admin/products.tsx` — Gestion des produits

- **Rôle** : CRUD complet sur les produits
- **Appels API** :
  - `GET /api/products` → liste des produits
  - `GET /api/categories` → catégories (picker)
  - `GET /api/allergens` → allergènes (picker)
  - `POST /api/products` → créer un produit (avec image)
  - `PUT /api/products/:id` → modifier un produit
  - `DELETE /api/products/:id` → supprimer
  - `POST /api/products/:id/allergens` → assigner un allergène avec son level (traces/present/fort)
  - `DELETE /api/products/:id/allergens/:allergenId` → retirer
  - `POST /api/alternatives` → lier un produit alternatif sûr
  - `DELETE /api/alternatives/:id` → supprimer une alternative
- **Pickers** : Catégories et allergènes depuis la base de données (pas de saisie manuelle d'ID)

---

#### `app/admin/submissions.tsx` — Soumissions en attente

- **Rôle** : Valider ou rejeter les produits soumis par les utilisateurs
- **Appels API** :
  - `GET /api/admin/submissions/pending` → soumissions en attente
  - `PUT /api/submissions/admin/:id/approve` → approuver → crée un produit + envoie notification
  - `PUT /api/submissions/admin/:id/reject` → rejeter avec raison → envoie notification
- **Relations** : L'utilisateur reçoit une notification dans `app/(tabs)/notifications.tsx`

---

#### `app/admin/users.tsx` — Gestion des utilisateurs

- **Rôle** : Voir tous les utilisateurs et leur activité
- **Appels API** :
  - `GET /api/admin/users` → liste des utilisateurs
  - `GET /api/admin/scan-history` → historique des scans de tous les utilisateurs

---

## 4. Backend — Endpoints API

### Récapitulatif des routes

| Groupe        | Préfixe              | Auth requise                   |
| ------------- | -------------------- | ------------------------------ |
| Auth          | `/api/auth`          | Non                            |
| Utilisateurs  | `/api/users`         | Oui (JWT)                      |
| Produits      | `/api/products`      | Lecture: Non / Écriture: Admin |
| Scan          | `/api/scan`          | Oui (JWT)                      |
| Allergènes    | `/api/allergens`     | Lecture: Non / Écriture: Admin |
| Catégories    | `/api/categories`    | Lecture: Non / Écriture: Admin |
| Soumissions   | `/api/submissions`   | Oui (JWT)                      |
| Alternatives  | `/api/alternatives`  | Lecture: JWT / Écriture: Admin |
| Notifications | `/api/notifications` | Oui (JWT)                      |
| Admin         | `/api/admin`         | Admin seulement                |

### Middleware d'authentification

- `auth.js` → vérifie le JWT dans le header `Authorization: Bearer <token>`
- `isAdmin.js` → vérifie que `user.role === "admin"`

---

## 5. Contextes (State global)

### `AuthContext`

Gère la session utilisateur.

```
login/signup → JWT stocké → user disponible dans toute l'app
logout → efface le token → retour à roleSelect
```

### `AllergenContext`

Gère les allergènes sélectionnés par l'utilisateur.

```
Chargé au démarrage depuis l'API + AsyncStorage
Partagé avec : scan, search, history, product detail
```

### `HistoryContext`

Gère l'historique des scans.

```
addScan(barcode) → appelle le backend → enregistre dans history
getSafetyStatus(product) → compare allergenDetails.level avec les allergènes de l'utilisateur
  "danger"  si present/fort
  "warning" si uniquement traces
  "safe"    si aucun allergène détecté
```

---

## 6. Services (Couche API)

| Service      | Fichier                  | Endpoints couverts                                        |
| ------------ | ------------------------ | --------------------------------------------------------- |
| Auth         | `AuthContext.tsx`        | `/auth/login`, `/auth/register`                           |
| Utilisateur  | `userService.ts`         | `/users/me`, `/users/me/allergens`, `/users/me/avatar`    |
| Produit      | `productService.ts`      | `/products`, `/products/:id`, `/alternatives/product/:id` |
| Scan         | `scanService.ts`         | `/scan/barcode`, `/scan/history`                          |
| Allergène    | `allergenService.ts`     | `/allergens`                                              |
| Notification | `notificationService.ts` | `/notifications`                                          |
| Admin        | `adminService.ts`        | `/admin/*`, `/products` (CRUD), `/submissions/*`          |

---

## 7. Schéma des relations Front / Back

```
UTILISATEUR SCANNE UN PRODUIT
─────────────────────────────────────────────────────────
scan.tsx
  ├── POST /api/scan/barcode
  │     ├── Trouve le produit (Product + allergens avec levels)
  │     ├── Compare avec les allergènes de l'utilisateur
  │     ├── Crée un ScanHistory
  │     └── Retourne : product, safetyStatus, detectedAllergens, alternatives
  │
  └── Navigue vers product/[id].tsx
          ├── GET /api/products/:id     → détails + allergenDetails (avec level)
          ├── GET /api/alternatives/:id → produits alternatifs sûrs
          └── Affiche selon le level :
                traces   → Jaune + message "traces de [nom]"
                present  → Rouge + "Alerte allergène"
                fort     → Rouge + "Alerte allergène"


ADMIN GÈRE UN PRODUIT
─────────────────────────────────────────────────────────
admin/products.tsx
  ├── GET /api/categories               → picker catégories
  ├── GET /api/allergens                → picker allergènes
  ├── POST /api/products                → créer produit (+ image)
  ├── PUT  /api/products/:id            → modifier
  ├── POST /api/products/:id/allergens  → assigner allergène + level
  └── POST /api/alternatives            → lier produit sûr


UTILISATEUR SOUMET UN PRODUIT INCONNU
─────────────────────────────────────────────────────────
scan.tsx
  ├── POST /api/submissions/upload-images → upload photos
  └── POST /api/submissions               → Submission (status=pending)

admin/submissions.tsx
  ├── PUT /api/submissions/admin/:id/approve
  │         └── Crée Product + Notification pour l'utilisateur
  └── PUT /api/submissions/admin/:id/reject
              └── Crée Notification pour l'utilisateur

notifications.tsx
  └── GET /api/notifications → l'utilisateur voit le résultat
```

---

## Notes importantes

| Sujet              | Détail                                                                                |
| ------------------ | ------------------------------------------------------------------------------------- |
| **Token JWT**      | Envoyé automatiquement dans chaque requête par `apiFetch()` dans `api.ts`             |
| **Images**         | Stockées dans `expressrail/public/uploads/`, URL construite par `resolveUploadUrl()`  |
| **IP Backend**     | Définie dans `allergyScanner/api.ts` → `DEFAULT_LOCAL_IP = "192.168.100.8"`           |
| **Allergen level** | Champ clé sur `ProductAllergen` : `traces` = warning, `present/fort` = danger         |
| **Pagination**     | Le endpoint `/api/products` supporte `page`, `limit`, `search`, `categoryId`, `brand` |
