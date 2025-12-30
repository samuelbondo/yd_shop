# Customer Review System - Implementation Guide

## Overview
The customer review system allows customers to write reviews for products they have purchased and received, with admin approval workflow.

## Features Implemented

### Customer Features
✅ **Write Reviews**: Customers can review products from delivered orders
✅ **Review Modal**: Easy-to-use review submission interface
✅ **Rating System**: 1-5 star ratings with descriptive labels
✅ **Review History**: View submitted reviews in customer dashboard
✅ **Verified Purchase**: Reviews are marked as verified purchases

### Admin Features
✅ **Review Management**: Admin panel to approve/reject reviews
✅ **Bulk Actions**: Approve or reject multiple reviews
✅ **Review Filtering**: Filter by status (pending, approved, rejected)
✅ **Notifications**: Automatic notifications to customers on review status
✅ **Review Analytics**: View review statistics and ratings

### Public Features
✅ **Product Reviews**: Display approved reviews on product pages
✅ **Rating Summary**: Average ratings and rating distribution
✅ **Review Display**: User-friendly review cards with ratings
✅ **Verified Badges**: Show verified purchase indicators

## Implementation Files

### Frontend Components
1. **ReviewModal.tsx** - Customer review submission modal
2. **CustomerDashboard.tsx** - Shows reviewable products and review history
3. **ProductDetailPage.tsx** - Displays product reviews and ratings
4. **ReviewManagement.tsx** - Admin review approval interface

### Backend Services
1. **reviewService.ts** - All review-related API calls
2. **review-system-setup.sql** - Database setup and RPC functions

## Database Schema

### Reviews Table
```sql
reviews (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  product_id UUID REFERENCES products(id),
  vendor_id UUID REFERENCES vendor_profiles(id),
  order_id UUID REFERENCES orders(id),
  rating INTEGER (1-5),
  title TEXT,
  comment TEXT,
  is_verified_purchase BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
```

## Setup Instructions

### Step 1: Apply Database Changes
1. Open Supabase SQL Editor
2. Run the `review-system-setup.sql` script
3. Verify all tables and functions are created

### Step 2: Test Customer Flow
1. Login as a customer
2. Place an order and mark it as delivered (admin)
3. Go to Customer Dashboard → Reviews tab
4. Click "Write Review" on a delivered product
5. Submit a review

### Step 3: Test Admin Flow
1. Login as admin
2. Go to Review Management
3. See pending reviews
4. Approve or reject reviews
5. Verify customer receives notifications

## Review Flow

### Customer Journey
1. **Purchase Product** → Customer places order
2. **Receive Product** → Order status becomes "delivered"
3. **Write Review** → Product appears in "reviewable products"
4. **Submit Review** → Review goes to admin for approval
5. **Get Notification** → Customer notified of approval/rejection

### Admin Journey
1. **Review Queue** → See all pending reviews
2. **Review Details** → View customer, product, and review content
3. **Approve/Reject** → Make decision with optional reason
4. **Auto-Notification** → Customer automatically notified
5. **Rating Update** → Product and vendor ratings auto-updated

## Key Features

### Security & Validation
- ✅ Only customers with delivered orders can review
- ✅ One review per product per order
- ✅ RLS policies prevent unauthorized access
- ✅ Admin-only approval system

### User Experience
- ✅ Intuitive star rating interface
- ✅ Optional title and comment fields
- ✅ Real-time character counting
- ✅ Loading states and error handling
- ✅ Success confirmations

### Admin Experience
- ✅ Comprehensive review management
- ✅ Filter and search capabilities
- ✅ Bulk actions for efficiency
- ✅ Review analytics and insights
- ✅ Automated notifications

## API Functions

### Customer Functions
- `ReviewService.createReview()` - Submit new review
- `ReviewService.getReviewableProducts()` - Get products to review
- `ReviewService.getProductReviews()` - Get approved reviews for product

### Admin Functions
- `ReviewService.getAllReviews()` - Get all reviews with filters
- `admin_review_action()` - Approve/reject with notifications
- `ReviewService.deleteReview()` - Delete inappropriate reviews

### Public Functions
- `ReviewService.getProductRatingSummary()` - Get rating statistics
- `ReviewService.getProductReviews()` - Get approved reviews

## Testing Checklist

### Customer Tests
- [ ] Can write review for delivered products only
- [ ] Cannot review same product twice from same order
- [ ] Review appears in customer dashboard
- [ ] Receives notification on approval/rejection
- [ ] Cannot edit approved reviews

### Admin Tests
- [ ] Can see all pending reviews
- [ ] Can approve reviews (customer gets notification)
- [ ] Can reject reviews (customer gets notification)
- [ ] Can delete inappropriate reviews
- [ ] Product ratings update automatically

### Public Tests
- [ ] Approved reviews appear on product pages
- [ ] Rating summary shows correct averages
- [ ] Verified purchase badges display
- [ ] Review sorting works correctly
- [ ] No pending/rejected reviews visible

## Troubleshooting

### Common Issues

**Reviews not appearing for customers:**
- Check order status is "delivered"
- Verify RLS policies are correct
- Ensure user has proper permissions

**Admin can't approve reviews:**
- Check admin role in database
- Verify RPC function permissions
- Check for database errors in logs

**Ratings not updating:**
- Check trigger function is working
- Verify product/vendor IDs are correct
- Look for database constraint errors

**Notifications not sending:**
- Check notification service setup
- Verify user IDs are valid UUIDs
- Check RLS policies on notifications table

## Future Enhancements

### Potential Features
- [ ] Review images/photos
- [ ] Review helpfulness voting
- [ ] Review responses from vendors
- [ ] Review moderation tools
- [ ] Review analytics dashboard
- [ ] Email notifications
- [ ] Review incentives/rewards

### Performance Optimizations
- [ ] Review pagination
- [ ] Lazy loading of reviews
- [ ] Caching of rating summaries
- [ ] Background rating calculations
- [ ] Review search functionality

## Support

If you encounter issues:
1. Check browser console for errors
2. Verify database functions exist
3. Check RLS policies are correct
4. Test with different user roles
5. Review Supabase logs for errors