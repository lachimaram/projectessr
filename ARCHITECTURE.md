# System Architecture & Flow Diagrams

## Authentication Flow

```
┌─────────────┐
│   App Start │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ Load Onboarding     │
│ & Auth Data         │
└──────┬──────────────┘
       │
       ├─ Not Completed? ──→ [Onboarding Screen]
       │
       ├─ Authenticated?
       │  ├─ YES + ROLE=USER → Skip to Check Disclaimer
       │  ├─ YES + ROLE=ADMIN → Go to Admin Dashboard
       │  └─ NO → [Role Selection]
       │
       ├─ Check Disclaimer (Users only)
       │  ├─ Accepted? → [User App - Tabs]
       │  └─ Not Accepted? → [Disclaimer Screen]
       │
       └─ Start Screen
```

## Role Selection Flow

```
┌──────────────────────────────┐
│  Role Selection Screen       │
│  (roleSelect.tsx)            │
└──────┬───────────────────────┘
       │
       ├─ User Selected
       │  └─→ [Login Screen] ─→ loginAsUser() ─→ [Disclaimer] ─→ [User App]
       │
       └─ Admin Selected
          └─→ [Admin Login] ─→ loginAsAdmin() ─→ [Admin Dashboard]
```

## Admin Dashboard Navigation

```
┌─────────────────────────────────────────┐
│         Admin Dashboard                 │
│         (AdminLayout.tsx)               │
└───────┬──────────────────────┬──────────┘
        │                      │
        ▼                      ▼
   ┌────────────┐         ┌──────────────┐
   │ Sidebar    │         │ Main Content │
   │ Navigation │         │              │
   └────┬───────┘         └──────────────┘
        │
        ├─ Dashboard ─→ [dashboard.tsx]
        │  ├─ Stats cards
        │  ├─ Recent activity
        │  └─ Quick stats
        │
        ├─ Submissions ─→ [submissions.tsx]
        │  ├─ List pending submissions
        │  ├─ View details modal
        │  ├─ Approve submission
        │  └─ Reject with reason
        │
        ├─ Products ─→ [products.tsx]
        │  ├─ Search products
        │  ├─ Filter by category
        │  ├─ View allergens
        │  └─ Edit/Delete products
        │
        └─ Users ─→ [users.tsx]
           ├─ Search users
           ├─ Filter by role
           ├─ View allergens count
           └─ Toggle user/admin role
```

## Data Flow Architecture

```
┌──────────────────────────────────────────────────┐
│            User Interface Layer                   │
│  (React Native Components & Screens)             │
└────────────────┬─────────────────────────────────┘
                 │
┌────────────────▼──────────────────────────────────┐
│         Context API Layer                         │
│ ┌──────────────────────────────────────────────┐ │
│ │ AuthContext                                  │ │
│ │ ├─ user: User (role + profile)              │ │
│ │ ├─ loginAsUser()                            │ │
│ │ ├─ loginAsAdmin()                           │ │
│ │ ├─ logout()                                 │ │
│ │ └─ updateUser()                             │ │
│ └──────────────────────────────────────────────┘ │
└────────────────┬──────────────────────────────────┘
                 │
┌────────────────▼──────────────────────────────────┐
│          State Management Layer                   │
│ ┌──────────────────────────────────────────────┐ │
│ │ AsyncStorage                                 │ │
│ │ ├─ @allergyguard_user (User data)           │ │
│ │ ├─ @allergyguard_onboarding                 │ │
│ │ └─ @allergyguard_disclaimer                 │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

## User Role & Permissions

```
┌─────────────────────────────────────────────────┐
│              User Roles                          │
├──────────────┬────────────────────────────────┤
│   Regular User    │        Admin              │
├──────────────┼────────────────────────────────┤
│ Can:         │ Can:                           │
│ • Scan codes │ • View all users              │
│ • Search     │ • Manage user roles           │
│ • History    │ • Review submissions          │
│ • Profile    │ • Approve/reject products    │
│ • Allergies  │ • Edit product info          │
│ • Tips       │ • View statistics            │
│              │ • Monitor activity           │
└──────────────┴────────────────────────────────┘
```

## Type System

```
┌─────────────────────────────────────────────────┐
│           Types & Interfaces                     │
├─────────────────────────────────────────────────┤
│                                                 │
│  User                                           │
│  ├─ id: string                                 │
│  ├─ name: string                               │
│  ├─ email: string                              │
│  ├─ role: "user" | "admin"  ✨ NEW             │
│  ├─ allergens: string[]                        │
│  └─ hasAcceptedDisclaimer: boolean             │
│                                                 │
│  ProductSubmission  ✨ NEW                      │
│  ├─ id: string                                 │
│  ├─ productName: string                        │
│  ├─ brand: string                              │
│  ├─ ingredients: string[]                      │
│  ├─ allergens: string[]                        │
│  ├─ status: "pending" | "approved" | "rejected"│
│  ├─ rejectionReason?: string                   │
│  └─ reviewedBy?: string                        │
│                                                 │
│  UserRole = "user" | "admin"  ✨ NEW            │
│                                                 │
│  SubmissionStatus = "pending" | "approved"     │
│                    | "rejected"  ✨ NEW        │
│                                                 │
└─────────────────────────────────────────────────┘
```

## Component Hierarchy

```
RootLayout
├── AuthProvider
│   ├── AllergenProvider
│   │   └── HistoryProvider
│   │       └── GestureHandlerRootView
│   │           └── RootLayoutNav (Stack Navigation)
│   │               ├── Onboarding
│   │               ├── RoleSelect ✨ NEW
│   │               ├── Login
│   │               ├── AdminLogin ✨ NEW
│   │               ├── Signup
│   │               ├── Disclaimer
│   │               ├── (tabs)
│   │               │   ├── Scan
│   │               │   ├── Search
│   │               │   ├── History
│   │               │   ├── Allergies
│   │               │   ├── Tips
│   │               │   └── Profile
│   │               └── admin ✨ NEW
│   │                   ├── AdminLayout
│   │                   ├── Dashboard
│   │                   ├── Submissions
│   │                   ├── Products
│   │                   └── Users
│   └── QueryClientProvider
```

## Screen State & Logic

```
Admin Dashboard States:

┌─────────────────────────────────────┐
│  Dashboard Page                     │
│ ┌───────────────────────────────┐  │
│ │ Displays:                     │  │
│ │ • 3 Stat Cards               │  │
│ │ • Activity Feed (4 items)     │  │
│ │ • Quick Stats (3 metrics)     │  │
│ └───────────────────────────────┘  │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Submissions Page                   │
│ ┌───────────────────────────────┐  │
│ │ States:                       │  │
│ │ • selectedSubmission: null    │  │
│ │ • modalVisible: boolean       │  │
│ │ • isRejecting: boolean        │  │
│ │                               │  │
│ │ Displays:                     │  │
│ │ • Pending (clickable cards)   │  │
│ │ • Approved (cards)            │  │
│ │ • Rejected (cards)            │  │
│ │ • Detail Modal                │  │
│ └───────────────────────────────┘  │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Products Page                      │
│ ┌───────────────────────────────┐  │
│ │ States:                       │  │
│ │ • searchQuery: string         │  │
│ │ • selectedCategory: string    │  │
│ │                               │  │
│ │ Features:                     │  │
│ │ • Search filtering            │  │
│ │ • Category tabs               │  │
│ │ • Product list                │  │
│ │ • Edit/Delete actions         │  │
│ └───────────────────────────────┘  │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Users Page                         │
│ ┌───────────────────────────────┐  │
│ │ States:                       │  │
│ │ • searchQuery: string         │  │
│ │ • filterRole: "user"|"admin"  │  │
│ │                               │  │
│ │ Features:                     │  │
│ │ • Search by name/email        │  │
│ │ • Role filter tabs            │  │
│ │ • User stats                  │  │
│ │ • Role toggle switch          │  │
│ └───────────────────────────────┘  │
└─────────────────────────────────────┘
```

## Testing Flows

```
TEST 1: User Flow
─────────────────
Start App
  → Onboarding
  → Role Select (Choose "User")
  → Regular Login
  → Disclaimer
  → Scan App
  ✓ PASS

TEST 2: Admin Flow
──────────────────
Start App
  → Onboarding
  → Role Select (Choose "Admin")
  → Admin Login (demo@allergyguard.com / Admin@123456)
  → Admin Dashboard
  ✓ PASS

TEST 3: Submission Management
──────────────────────────────
Admin Login
  → Submissions
  → Click Product → Details Modal
  → Approve/Reject
  ✓ PASS

TEST 4: Search & Filter
───────────────────────
Products Page
  → Search: "Almond Milk"
  → Filter by "Beverages"
  ✓ PASS

Users Page
  → Search: "Ahmed"
  → Filter by "User" role
  ✓ PASS
```

## API Integration Points

```
When connecting to backend, replace mock data at:

┌─────────────────────────────────────┐
│  Dashboard                          │
│  → GET /admin/stats                 │
│  → GET /admin/activity              │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Submissions                        │
│  → GET /submissions                 │
│  → POST /submissions/{id}/approve    │
│  → POST /submissions/{id}/reject     │
│  → PUT /submissions/{id}             │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Products                           │
│  → GET /products                    │
│  → PUT /products/{id}               │
│  → DELETE /products/{id}            │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Users                              │
│  → GET /users                       │
│  → PUT /users/{id}/role             │
│  → GET /users?role=admin            │
└─────────────────────────────────────┘
```

---

*This architecture supports scalability and easy backend integration!*
