# Admin Dashboard & Role-Based System Documentation

## Overview
This document explains the new role-based authentication system and admin dashboard features added to the AllergyGuard app.

## Features Implemented

### 1. **Role Selection (First Page)**
- **File**: `app/roleSelect.tsx`
- New landing page where users choose to login as a regular user or admin
- Two options: User (scan products) and Admin (manage submissions)
- Clean card-based UI matching the app design

### 2. **Role-Based Authentication**
- **Updated Files**: 
  - `types/index.ts` - Added UserRole type ("user" | "admin")
  - `context/AuthContext.tsx` - Added role-based login methods

#### Auth Methods:
- `loginAsUser(email, password)` - Regular user login
- `loginAsAdmin(email, password)` - Admin dashboard login

#### Demo Admin Credentials:
```
Email: admin@allergyguard.com
Password: Admin@123456
```

### 3. **Admin Login Screen**
- **File**: `app/admin-login.tsx`
- Separate login interface for administrators
- Pre-filled with demo credentials for easy testing
- Validation and error handling

### 4. **Admin Dashboard**

#### Main Layout Component
- **File**: `app/admin/AdminLayout.tsx`
- Provides consistent layout for all admin pages
- Features:
  - Collapsible sidebar navigation
  - Header with menu toggle
  - User profile section with logout
  - Responsive design

#### Admin Pages:

##### a) **Dashboard** (`app/admin/dashboard.tsx`)
Shows key statistics:
- Total users count
- Total products count
- Pending submissions count
- Recent activity feed
- Quick stats (approval rate, average review time, active users)

##### b) **Submissions** (`app/admin/submissions.tsx`)
Manage product submissions:
- View pending submissions in a list
- Click to view detailed submission modal
- Edit product fields (name, brand, ingredients)
- View allergen information
- Approve or reject submissions
- Add rejection reasons when declining
- Filter by status (pending/approved/rejected)

##### c) **Products** (`app/admin/products.tsx`)
Manage approved products:
- View all approved products
- Search products by name or brand
- Filter by category
- Edit product details
- Delete products
- Display allergen information
- Show product information (barcode, category, ingredients)

##### d) **Users** (`app/admin/users.tsx`)
Manage user accounts:
- View all registered users and admins
- Search users by name or email
- Filter by role (users/admins)
- View user statistics:
  - Number of allergens tracked
  - Registration date
- Toggle user role (promote to admin or demote to user)
- Display user badges

### 5. **Updated Navigation Flow**

#### User Flow:
```
Onboarding → Role Selection → User Login → Disclaimer → (tabs)/scan
```

#### Admin Flow:
```
Onboarding → Role Selection → Admin Login → /admin/dashboard
```

### 6. **Type Updates**
Added in `types/index.ts`:
- `UserRole` type: "user" | "admin"
- `SubmissionStatus` type: "pending" | "approved" | "rejected"
- `ProductSubmission` interface:
  - id, productName, brand, ingredients, allergens
  - submittedBy, submittedAt, status
  - rejectionReason, reviewedBy, reviewedAt
- Updated `User` interface:
  - Added `role: UserRole` field
  - Added `createdAt: Date` field

## User Interface Design

### Design Principles
- Consistent with existing app aesthetic
- Green (#10B981) primary color
- Clean, modern card-based layouts
- Easy to scan information
- Accessible touch targets

### Key UI Components

#### Stat Cards
- Large icons with colored backgrounds
- Key metrics at a glance
- Supporting descriptions

#### Activity Items
- Timeline-style feed
- Colored dots for status indication
- Timestamps

#### Data Tables
- Product/submission cards with images
- Touch interactions for details/actions
- Status badges with color coding

## Data Management

### Mock Data
All pages use mock data for demonstration:
- **Submissions**: 3 sample product submissions in "pending" status
- **Products**: 5 approved products with full information
- **Users**: 6 sample users including admin

### Future Integration
To connect to a real backend:
1. Replace mock data arrays with API calls
2. Update mutation functions (approve, reject, etc.) to call backend
3. Add proper error handling and loading states
4. Implement real-time updates if needed

## Security Notes

### Current Implementation (Demo)
- Admin credentials are hardcoded for demo purposes
- No actual authentication server
- Data is stored in local state (not persistent)

### For Production
1. Implement proper backend authentication
2. Use JWT or OAuth tokens
3. Secure admin endpoints with role-based access control
4. Hash and salt passwords
5. Implement session management
6. Add audit logging for admin actions
7. Implement rate limiting

## Styling Details

### Color Scheme
- Primary: #10B981 (Green)
- Success: #22C55E
- Warning: #F59E0B
- Danger: #EF4444
- Info: #3B82F6
- Text: #1E293B
- Background: #F8FAFC

### Typography
- Headlines: 600-700 weight
- Body: 400-500 weight
- Captions: 400-500 weight, muted colors

## Testing Recommendations

1. **Role Selection Flow**
   - Click "User" → should redirect to login
   - Click "Admin" → should redirect to admin-login

2. **Admin Login**
   - Test with demo credentials
   - Test with incorrect credentials (should show error)

3. **Admin Dashboard**
   - Verify all navigation items work
   - Test sidebar collapse/expand
   - Test logout functionality
   - Verify stats display correctly

4. **Submissions Page**
   - Approve a submission → status changes
   - Reject a submission → requires reason
   - Click submission → opens detailed modal
   - Filter by status works correctly

5. **Products Page**
   - Search functionality works
   - Category filtering works
   - Edit/Delete buttons functional
   - Allergen display correct

6. **Users Page**
   - Search by name and email
   - Filter by role
   - Toggle admin/user role works
   - User counts update correctly

## File Structure
```
app/
├── roleSelect.tsx          # Role selection screen
├── admin-login.tsx         # Admin login screen
├── index.tsx               # Updated with role routing
├── login.tsx               # Updated to use loginAsUser
└── admin/
    ├── AdminLayout.tsx     # Admin layout wrapper
    ├── dashboard.tsx       # Main admin dashboard
    ├── submissions.tsx     # Submissions management
    ├── products.tsx        # Products management
    └── users.tsx           # Users management

context/
└── AuthContext.tsx         # Updated with role-based auth

types/
└── index.ts                # Updated types
```

## Future Enhancements

1. **Advanced Features**
   - Batch approval/rejection
   - Export data as CSV/PDF
   - Admin analytics dashboard
   - User activity logs
   - Product categorization system

2. **Notifications**
   - Email notifications for submissions
   - Push notifications for admin actions
   - User alerts for product status changes

3. **Search & Filtering**
   - Advanced search with filters
   - Saved filter preferences
   - Search history

4. **Mobile Optimization**
   - Better sidebar for small screens
   - Bottom tab navigation fallback
   - Touch-friendly interactions

5. **Accessibility**
   - Proper contrast ratios
   - Voice over support
   - Keyboard navigation

## Troubleshooting

### Admin routes not working
- Ensure all admin/*.tsx files are in `app/admin/` folder
- Check that routes are registered in `app/_layout.tsx`

### Role not persisting
- Check AsyncStorage implementation in AuthContext
- Verify user role is saved when logging in

### Sidebar not toggling
- Check state management in AdminLayout.tsx
- Verify sidebarOpen state is updating

### Mock data not showing
- Ensure mock data arrays are properly imported
- Check that state is initialized correctly

## Contact & Support
For issues or questions about the implementation, refer to the main app documentation.
