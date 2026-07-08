# AllergyScanner

Application mobile cross-plateforme (iOS & Android) qui permet aux utilisateurs de scanner des codes-barres de produits alimentaires et de détecter immédiatement la présence d'allergènes selon leur profil personnel.

L'application frontend est développée avec **Expo / React Native**, et elle communique avec un backend **Node.js / Express / Prisma** situé dans le dossier `expressrail`.

---

## Sommaire

1. [Présentation](#présentation)
2. [Fonctionnalités](#fonctionnalités)
3. [Technologies utilisées](#technologies-utilisées)
4. [Structure du projet](#structure-du-projet)
5. [Comment démarrer](#comment-démarrer)
6. [Rôle des technologies et fichiers précis](#rôle-des-technologies-et-fichiers-précis)
7. [Navigation et écrans](#navigation-et-écrans)
8. [Rôles utilisateur -- admin](#rôles-utilisateur---admin)
9. [Scripts disponibles](#scripts-disponibles)

---

## Présentation

AllergyScanner aide les personnes souffrant d'allergies alimentaires à prendre des décisions sûres en magasin. L'utilisateur peut s'inscrire, définir son profil d'allergènes et scanner un code-barres. L'app indique alors si le produit est :

- **Sûr**
- **Contient des traces**
- **Dangereux**

Une interface admin intégrée permet de gérer les produits, les soumissions de la communauté et les utilisateurs.

---

## Fonctionnalités

### Pour l'utilisateur

- Onboarding de l'application
- Choix du rôle `user` ou `admin`
- Inscription / connexion
- Acceptation du disclaimer médical
- Définition du profil allergène personnel
- Scan de code-barres avec la caméra
- Analyse du produit et affichage du risque
- Historique des scans
- Soumission de produits inconnus avec photo
- Notifications in-app
- Recherche et navigation par catégorie
- Mise à jour du profil utilisateur et avatar

### Pour l'admin

- Connexion admin distincte
- Tableau de bord statistique
- Validation ou rejet de soumissions
- Gestion des produits (ajout, modification, suppression)
- Gestion des utilisateurs
- Consultation des détails allergènes

---

## Technologies utilisées

| Couche            | Technologie                                      |
| ----------------- | ----------------------------------------------- |
| Frontend mobile   | React Native 0.81, Expo 54, Expo Router 6       |
| Gestion d'état    | React Context, TanStack React Query 5           |
| Caméra / scan     | expo-camera                                     |
| Galerie / image   | expo-image-picker, expo-image                   |
| Notifications     | expo-notifications                              |
| Animations        | react-native-reanimated 4, expo-linear-gradient |
| Icônes            | @expo/vector-icons, lucide-react-native         |
| Stockage local    | @react-native-async-storage/async-storage       |
| Backend           | Node.js, Express 5                              |
| ORM               | Prisma 6                                        |
| Base de données   | SQLite (via Prisma)                             |
| Auth              | JWT, bcryptjs                                   |
| Uploads images    | Multer                                          |
| Validation API    | express-validator                               |
| Dev / tests       | Nodemon, Prisma Studio                          |

---

## Structure du projet

```
root/
├── allergyScanner/          # Frontend mobile Expo
│   ├── app/                 # Routes et écrans Expo Router
│   │   ├── index.tsx
│   │   ├── onboarding.tsx
│   │   ├── roleSelect.tsx
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   ├── disclaimer.tsx
│   │   ├── (tabs)/
│   │   ├── admin/
│   │   └── product/
│   ├── context/             # AuthContext, AllergenContext, HistoryContext
│   ├── services/            # Services API (auth, produit, notification, soumission)
│   ├── constants/           # Couleurs, theme, allergènes
│   ├── components/          # UI réutilisable
│   ├── hooks/               # Hooks personnalisés
│   ├── types/               # Types TypeScript
│   └── api.ts               # Configuration des appels HTTP
└── expressrail/             # Backend Express / Prisma
    ├── src/
    │   ├── server.js
    │   ├── app.js
    │   ├── routes/
    │   ├── controllers/
    │   ├── middleware/
    │   ├── config/
    │   └── utils/
    ├── prisma/
    │   ├── schema.prisma
    │   └── seed.js
    └── public/uploads/
```

---

## Comment démarrer

### Prérequis

- Node.js 18+
- npm 9+
- Expo Go ou simulateur mobile
- Même réseau local pour le téléphone et l'ordinateur

### Backend

```bash
cd expressrail
npm install
```

Créer `.env` avec :

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="votre_secret"
PORT=3000
```

Puis :

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

### Frontend

```bash
cd allergyScanner
npm install
npx expo start
```

---

## Rôle des technologies et fichiers précis

### Navigation / routing

- `expo-router` : `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/*.tsx`, `app/admin/*.tsx`, `app/product/[id].tsx`
- `@react-navigation/bottom-tabs` : `components/haptic-tab.tsx`

### Données / requêtes

- `@tanstack/react-query` : `app/_layout.tsx`
- `context/AuthContext.tsx` : auth, token, utilisateur courant
- `context/AllergenContext.tsx` : profil allergènes
- `context/HistoryContext.tsx` : historique de scans

### Stockage local

- `@react-native-async-storage/async-storage` :
  - `api.ts`
  - `context/AuthContext.tsx`
  - `context/AllergenContext.tsx`
  - `context/HistoryContext.tsx`
  - `services/submissionService.ts`

### Caméra / images

- `expo-camera` : `app/(tabs)/scan.tsx`
- `expo-image-picker` :
  - `app/(tabs)/scan.tsx`
  - `app/(tabs)/profile.tsx`
  - `app/admin/products.tsx`
- `expo-image` :
  - `app/(tabs)/history.tsx`
  - `app/(tabs)/profile.tsx`
  - `app/(tabs)/search.tsx`
  - `app/(tabs)/scan.tsx`
  - `app/admin/products.tsx`
  - `app/admin/submissions.tsx`
  - `app/admin/users.tsx`
  - `app/admin/submission/[id].tsx`

### UI / design

- `lucide-react-native` : icônes dans la majorité des écrans
- `@expo/vector-icons` : icônes fallback via `components/ui/icon-symbol.tsx`
- `react-native-reanimated` : animations dans `components/parallax-scroll-view.tsx`, `components/hello-wave.tsx`, `app/onboarding.tsx`
- `react-native-gesture-handler` : `app/_layout.tsx`

### APIs Expo / système

- `expo-constants` : `api.ts`
- `expo-web-browser` : `components/external-link.tsx`
- `expo-splash-screen` : `app/_layout.tsx` + configuration `app.json`
- `expo-status-bar` : `app/modal.tsx`

### Backend

- `express` : serveur HTTP
- `prisma` : ORM et schéma
- `jsonwebtoken` : auth JWT
- `bcryptjs` : mot de passe
- `multer` : upload d'images
- `express-validator` : validation des routes

---

## Navigation et écrans

### Flux principal

- `app/index.tsx`
- `app/onboarding.tsx`
- `app/roleSelect.tsx`
- `app/login.tsx`
- `app/signup.tsx`
- `app/disclaimer.tsx`

### Onglets utilisateur

- `app/(tabs)/search.tsx`
- `app/(tabs)/scan.tsx`
- `app/(tabs)/history.tsx`
- `app/(tabs)/selectAllergies.tsx`
- `app/(tabs)/tips.tsx`
- `app/(tabs)/profile.tsx`
- `app/(tabs)/notifications.tsx`

### Panneau admin

- `app/admin/dashboard.tsx`
- `app/admin/products.tsx`
- `app/admin/submissions.tsx`
- `app/admin/users.tsx`
- `app/admin/allergens.tsx`

### Détail produit

- `app/product/[id].tsx`

---

## Rôles utilisateur -- admin

- `user` : scanner, soumettre, voir historique, gérer son profil allergène.
- `admin` : valider soumissions, gérer produits et utilisateurs.

---

## Scripts disponibles

- `npm start`
- `npm run android`
- `npm run ios`
- `npm run web`
- `npm run lint`
- `npm run reset-project`

---

## Explication pour le professeur

Ce projet illustre une application mobile complète avec frontend Expo / React Native et backend Express / Prisma.

Le frontend prend en charge :
- l'authentification
- la capture caméra et le scan de produit
- la gestion du profil allergène
- l'affichage des résultats
- une interface admin

Le backend fournit :
- l'API REST
- la base de données
- la validation
- la gestion des rôles
- la logique métier des soumissions

Le README décrit aussi précisément où chaque technologie est utilisée dans les fichiers clés du projet.
