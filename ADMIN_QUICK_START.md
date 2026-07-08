# Quick Start Guide - Admin Dashboard

## What's New?

Your AllergyGuard app now has a role-based system with an admin dashboard for managing products and user submissions.

## How to Use

### For Regular Users:
1. Launch the app
2. Complete onboarding
3. **Click "User"** on the role selection screen
4. Login with any email
5. Accept disclaimer
6. Use the scanning features as normal

### For Admins:
1. Launch the app
2. Complete onboarding
3. **Click "Admin"** on the role selection screen
4. Login with admin credentials:
   - **Email**: `admin@allergyguard.com`
   - **Password**: `Admin@123456`
5. Access the admin dashboard with four sections:

## Admin Dashboard Sections

### 📊 Dashboard
- View key statistics (users, products, pending submissions)
- See recent activity feed
- Monitor approval rates and response times

### 📥 Submissions
- Review product submissions from users
- **Approve** products to add them to the catalog
- **Reject** products with detailed reasons
- View detailed product information, ingredients, and detected allergens

### 📦 Products
- Browse all approved products
- Search products by name or brand
- Filter by category
- View allergen information
- Edit or delete products

### 👥 Users
- See all registered users and admins
- Search users by name or email
- Filter by role (users/admins)
- Promote users to admin or demote admins
- View user joining dates and allergen counts

## Key Features

✅ **Role-Based Access** - Different experiences for users and admins
✅ **Product Management** - Approve/reject submissions with detailed reasons
✅ **User Management** - Manage roles and view user information
✅ **Search & Filter** - Find products or users quickly
✅ **Responsive Design** - Beautiful UI that matches your app aesthetic
✅ **Sidebar Navigation** - Easy switching between admin sections
✅ **Mock Data** - Fully functional demo with sample data

## Demo Walkthrough

### Step 1: See the Role Selection
The first login screen now shows two options: User and Admin

### Step 2: Try Admin Login
- Select "Admin"
- Use demo credentials (admin@allergyguard.com / Admin@123456)
- You'll be taken to the admin dashboard

### Step 3: Explore Dashboard
- Click through the sidebar menu
- View statistics and activity
- Try searching and filtering

### Step 4: Manage Submissions
- Click "Submissions" in sidebar
- Click any submission to view details
- Approve or reject with reasons

### Step 5: Browse Products
- Click "Products" in sidebar
- Search or filter products
- View allergen information

### Step 6: Manage Users
- Click "Users" in sidebar
- Search for users
- Toggle user roles with the switch

## Customization

### Change Admin Credentials
Edit `context/AuthContext.tsx`:
```typescript
const ADMIN_CREDENTIALS = {
  email: "your-email@example.com",
  password: "your-password",
};
```

### Customize Colors
Edit `constants/colors.ts` to match your branding

### Add More Users/Products
Edit mock data in each admin page file:
- `app/admin/dashboard.tsx`
- `app/admin/submissions.tsx`
- `app/admin/products.tsx`
- `app/admin/users.tsx`

## Files Added

```
✨ New Files:
- app/roleSelect.tsx                  (Role selection screen)
- app/admin-login.tsx                 (Admin login page)
- app/admin/AdminLayout.tsx           (Sidebar layout)
- app/admin/dashboard.tsx             (Dashboard page)
- app/admin/submissions.tsx           (Submissions page)
- app/admin/products.tsx              (Products page)
- app/admin/users.tsx                 (Users page)

📝 Modified Files:
- types/index.ts                      (Added role types)
- context/AuthContext.tsx             (Added role methods)
- app/index.tsx                       (Updated routing)
- app/login.tsx                       (Updated auth call)
- app/_layout.tsx                     (Added new routes)
```

## Troubleshooting

**Q: Admin login not working?**
A: Make sure you're using the exact credentials:
- Email: `admin@allergyguard.com`
- Password: `Admin@123456`

**Q: Can't find the role selection screen?**
A: It appears after you complete onboarding. Make sure you're starting fresh or have logged out.

**Q: Admin pages look different?**
A: The admin dashboard has its own layout with a sidebar. This is intentional and separate from the user app.

**Q: How do I go back to user mode?**
A: Click the logout button in the sidebar footer.

## Next Steps

1. ✅ Test all admin features
2. ✅ Customize credentials and colors
3. ✅ Connect to your backend API
4. ✅ Replace mock data with real data
5. ✅ Add email notifications
6. ✅ Set up production admin accounts

## Support

For detailed documentation, see `ADMIN_DASHBOARD_DOCS.md`

---

**Your admin system is ready to go!** 🎉
