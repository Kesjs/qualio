# Qualio Phase 2 - Pre-Launch Testing Checklist

## Overview
This document tracks testing for Phase 2 (Testing Platform) before pilot launch.

---

## 1. Authentication & Account Management

### Sign Up Flow
- [ ] Client sign-up works (email + password)
- [ ] Tester sign-up works (email + password)
- [ ] Admin sign-up works
- [ ] Email verification works (if enabled)
- [ ] Cannot sign up with existing email
- [ ] Password validation works (min length, etc.)
- [ ] Form shows validation errors clearly

### Login Flow
- [ ] Login with valid credentials works
- [ ] Login with invalid email shows error
- [ ] Login with wrong password shows error
- [ ] "Forgot password" link works
- [ ] Password reset email received
- [ ] Password reset link works
- [ ] Can set new password

### Session Management
- [ ] Session persists on page reload
- [ ] Session expires after inactivity (configure timeout)
- [ ] Logout clears session
- [ ] Cannot access protected pages without login
- [ ] Can navigate between role-specific dashboards

### Role-Based Access
- [ ] Client cannot access `/tester/*` routes
- [ ] Tester cannot access `/client/*` routes
- [ ] Admin can access all dashboards
- [ ] Non-admin cannot access `/admin/*` routes

---

## 2. Client Dashboard & Campaign Management

### Dashboard Overview
- [ ] Dashboard loads without errors
- [ ] Stats cards show correct data (active campaigns, etc.)
- [ ] Campaign list displays all campaigns
- [ ] Empty state message shows when no campaigns exist
- [ ] Can navigate to campaign details from list

### Create Campaign
- [ ] "New Campaign" button visible and clickable
- [ ] Campaign form loads all fields
- [ ] Can enter campaign name, description, URL
- [ ] Can add multiple tasks to campaign
- [ ] Form validation prevents submission with empty fields
- [ ] Can save as draft
- [ ] Can submit for review (changes status to pending_review)
- [ ] Form shows success message
- [ ] Can edit campaign in draft status
- [ ] Cannot edit campaign after approval
- [ ] Tasks display in correct order

### Campaign Detail View
- [ ] Campaign info displays correctly
- [ ] Tasks list shows all tasks
- [ ] Applications/candidates section displays
- [ ] Can accept/reject applications
- [ ] Test reports section displays submitted reports
- [ ] Can view each report details
- [ ] Can validate/flag reports
- [ ] Stats show correct numbers (testers wanted vs applied, etc.)
- [ ] Campaign status badge displays correctly

### Campaign List & Filtering
- [ ] All campaigns display in list
- [ ] Can filter by status (draft, pending, active, completed)
- [ ] Can search by campaign name
- [ ] Results update when filters change
- [ ] Pagination works if many campaigns
- [ ] Campaign cards show essential info

### Billing & Credits
- [ ] Billing page displays payment history
- [ ] "Add Credits" button navigates to checkout
- [ ] Can select preset amounts (€50, €100, etc.)
- [ ] Can enter custom amount
- [ ] Stripe checkout loads in new tab
- [ ] Can complete payment in Stripe
- [ ] Returns to success page after payment
- [ ] Wallet balance updates after payment
- [ ] Payment appears in history
- [ ] Can export payment history

---

## 3. Tester Dashboard & Mission Management

### Dashboard Overview
- [ ] Dashboard loads without errors
- [ ] Stats show missions in progress, completed tests, reputation
- [ ] "Find Missions" button navigates to missions list
- [ ] In-progress missions display
- [ ] Empty state shows when no missions in progress
- [ ] Wallet summary shows balance and earnings

### Browse Missions
- [ ] Missions list loads with available campaigns
- [ ] Missions show essential info (title, reward, tasks count)
- [ ] Can search missions by name
- [ ] Can filter by category
- [ ] Can filter by grade requirement
- [ ] Only shows missions matching tester's grade
- [ ] "Recommended" badge shows for matching interests
- [ ] Missions fill up correctly (shows "Complete" when full)
- [ ] Pagination works for many missions

### Mission Detail
- [ ] Mission info displays completely
- [ ] All tasks show in correct order
- [ ] Reward amount is clear
- [ ] Grade requirement is visible
- [ ] Can see demo access info
- [ ] "Apply" button visible if not yet applied
- [ ] Shows "Applied" badge if already applied
- [ ] Can click to mission apply form

### Apply to Mission
- [ ] Application form opens
- [ ] Can optionally enter motivation text
- [ ] Form validation prevents empty required fields
- [ ] Cannot apply twice to same mission
- [ ] Shows success message after applying
- [ ] Redirects back to mission detail
- [ ] Shows "Applied" status update

### Submit Report
- [ ] Report submission form has all fields
- [ ] Can select browser (Chrome, Firefox, etc.)
- [ ] Can select device (Desktop, iPhone, etc.)
- [ ] Can rate overall experience (1-5 stars)
- [ ] Can enter what they liked
- [ ] Can enter general impression
- [ ] Can select interest level for contact
- [ ] Contact consent checkbox appears when interest selected
- [ ] Can add task results (success/difficult/impossible)
- [ ] Task difficulty slider works (1-5)
- [ ] Can add issues/problems for failed tasks
- [ ] Can add expected vs actual results
- [ ] Can add suggestions
- [ ] Form validation prevents submission with empty required fields
- [ ] Cannot submit report twice
- [ ] Shows success message
- [ ] Updates mission status to "submitted"

### Wallet & Earnings
- [ ] Wallet page displays balance and pending balance
- [ ] Shows total earned and total retraits
- [ ] Transaction history displays all transactions
- [ ] Can filter transactions by type (credit/debit)
- [ ] Can export transaction history
- [ ] Shows payout methods (bank, PayPal, Wise)
- [ ] "Request Payout" button appears when balance >= minimum

### Payout Request
- [ ] Payout form shows balance and minimum
- [ ] Can enter custom amount or select max
- [ ] Can select payout method
- [ ] Bank transfer requires IBAN/BIC
- [ ] PayPal requires email
- [ ] Form validation prevents invalid amounts
- [ ] Cannot request duplicate payouts within 60 seconds
- [ ] Shows success message
- [ ] Payout appears in history with "pending" status

---

## 4. Admin Dashboard & Moderation

### Campaign Review
- [ ] Admin campaigns page shows pending campaigns
- [ ] Can filter by status (pending, approved, rejected)
- [ ] Campaign cards show info, creator, etc.
- [ ] Can approve campaign
- [ ] Can reject campaign with reason
- [ ] Shows success/error messages
- [ ] Campaign status updates immediately

### Campaign Detail Review
- [ ] All campaign info displays
- [ ] Tasks display completely
- [ ] Creator profile info shows
- [ ] Can approve or reject
- [ ] Rejection form requires reason
- [ ] Can view back link

### Test Report Review
- [ ] Admin reports page shows pending reports
- [ ] Can filter by status (pending, validated, flagged)
- [ ] Report cards show tester, campaign, rating
- [ ] Shows unread count
- [ ] Can navigate to report detail

### Report Detail Review
- [ ] All report fields display
- [ ] Task results show completely
- [ ] Tester profile info visible
- [ ] Can validate report (approve)
- [ ] Can flag report (requires reason)
- [ ] Validation/flagging shows success message
- [ ] Status updates after action
- [ ] Cannot modify already processed reports

---

## 5. API Routes Testing

### Authentication
- [ ] GET /api/user returns current user
- [ ] Unauthorized requests return 401
- [ ] Invalid tokens rejected
- [ ] Token refresh works

### Campaigns
- [ ] GET /api/campaigns returns user's campaigns
- [ ] GET /api/campaigns?status=active filters correctly
- [ ] POST /api/campaigns creates campaign
- [ ] POST /api/campaigns validates required fields
- [ ] GET /api/campaigns/[id] returns campaign details
- [ ] PUT /api/campaigns/[id] updates campaign
- [ ] Can only update own campaigns
- [ ] PATCH /api/campaigns/[id]/manage approves/rejects (admin only)

### Applications
- [ ] GET /api/campaigns/[id]/applications lists applications
- [ ] POST /api/campaigns/[id]/applications accepts/rejects
- [ ] Can only manage own campaigns
- [ ] Returns 403 for unauthorized requests

### Reports
- [ ] GET /api/reports returns user's reports
- [ ] GET /api/reports?campaignId=X filters by campaign
- [ ] POST /api/reports creates report
- [ ] POST /api/reports validates required fields
- [ ] Cannot create duplicate reports
- [ ] POST /api/reports/[id]/validate validates/flags
- [ ] Only creator or admin can validate

### Wallets
- [ ] GET /api/wallets returns wallet with transactions
- [ ] GET /api/wallets/transactions returns paginated transactions
- [ ] GET /api/wallets/payouts returns user's payouts
- [ ] POST /api/wallets/payouts creates payout
- [ ] Validates minimum amount
- [ ] Validates sufficient balance
- [ ] Prevents duplicate payouts

### Billing
- [ ] POST /api/billing/checkout creates Stripe session
- [ ] Session has correct metadata
- [ ] Returns correct checkout URL

### Webhooks
- [ ] Stripe webhook handler validates signature
- [ ] Processes checkout.session.completed event
- [ ] Creates payment record
- [ ] Updates campaign budget
- [ ] Creates wallet transaction
- [ ] Processes charge.failed event
- [ ] Processes charge.refunded event

### Notifications
- [ ] GET /api/notifications returns paginated notifications
- [ ] Can filter by unreadOnly
- [ ] POST /api/notifications creates notification (admin only)
- [ ] PATCH /api/notifications/[id]/read marks as read
- [ ] GET /api/notifications/preferences returns user prefs
- [ ] PUT /api/notifications/preferences updates prefs

---

## 6. Email & Notifications

### Email Templates
- [ ] Campaign approved email sends and displays correctly
- [ ] Campaign rejected email shows reason
- [ ] Application accepted email has mission link
- [ ] Application rejected email is supportive
- [ ] Report validated email shows reward amount
- [ ] Report flagged email shows reason
- [ ] Payout completed email sends after payout
- [ ] Payout failed email shows reason
- [ ] All emails have unsubscribe/preference link

### In-App Notifications
- [ ] Notification badge shows unread count
- [ ] Can mark notification as read
- [ ] Can delete notifications
- [ ] Can filter by read/unread
- [ ] Notifications persist on page reload
- [ ] Links in notifications work correctly

### Notification Preferences
- [ ] Can toggle email notifications
- [ ] Can toggle push notifications (if enabled)
- [ ] Can toggle SMS (future feature)
- [ ] Preferences save successfully
- [ ] Load saved preferences on page load

---

## 7. Performance & UX

### Page Load Performance
- [ ] Dashboard loads in < 2 seconds
- [ ] Campaign list loads in < 2 seconds
- [ ] Mission list loads in < 2 seconds
- [ ] No layout shifts (CLS)
- [ ] Images load correctly and are optimized
- [ ] No console errors or warnings

### Form UX
- [ ] Form submission shows loading state
- [ ] Buttons disable during submission
- [ ] Error messages display clearly
- [ ] Success messages appear
- [ ] Form resets after successful submission
- [ ] Can see validation errors before submitting

### Mobile Responsiveness
- [ ] All pages work on mobile (375px width)
- [ ] Buttons and inputs are touch-friendly (48px min)
- [ ] Forms are readable on small screens
- [ ] Navigation works on mobile
- [ ] Tables scroll horizontally if needed
- [ ] Images scale correctly

### Accessibility
- [ ] Form labels associated with inputs
- [ ] Buttons have clear labels
- [ ] Color contrast meets WCAG AA
- [ ] Can navigate with keyboard
- [ ] Focus indicators visible
- [ ] Error messages associated with fields

---

## 8. Security

### Input Validation
- [ ] XSS prevented in text inputs
- [ ] SQL injection impossible (using Supabase)
- [ ] CSRF tokens present (if applicable)
- [ ] File uploads validated (if applicable)

### Authentication Security
- [ ] Passwords never logged
- [ ] Session tokens secure
- [ ] No sensitive data in localStorage
- [ ] API keys not exposed in client code
- [ ] Environment variables properly configured

### Data Protection
- [ ] RLS policies enforced (test with direct DB query)
- [ ] Users see only their own data
- [ ] Clients cannot see other clients' campaigns
- [ ] Testers cannot see other testers' reports
- [ ] Only admins can moderate content

### API Security
- [ ] All endpoints check authentication
- [ ] All endpoints check authorization
- [ ] Rate limiting implemented (if needed)
- [ ] No sensitive data in error messages
- [ ] Database credentials never exposed

---

## 9. Data Integrity

### Database Constraints
- [ ] Cannot create duplicate accounts
- [ ] Cannot delete campaign with applications
- [ ] Foreign key constraints enforced
- [ ] Unique constraints work
- [ ] Default values applied correctly

### Payment Processing
- [ ] Payment amounts correct
- [ ] No double-charging
- [ ] Wallet balances consistent
- [ ] Transactions logged accurately
- [ ] Refunds processed correctly

### Report Validation
- [ ] Cannot submit before acceptance
- [ ] Cannot submit twice
- [ ] Report data persists
- [ ] Validation doesn't corrupt data
- [ ] Payments credited correctly

---

## 10. Browser Compatibility

- [ ] Chrome (latest 2 versions)
- [ ] Firefox (latest 2 versions)
- [ ] Safari (latest 2 versions)
- [ ] Edge (latest 2 versions)
- [ ] Mobile Safari (iOS)
- [ ] Chrome (Android)

---

## Sign-Off

| Role | Name | Date | Notes |
|------|------|------|-------|
| QA Lead | | | |
| Developer | | | |
| Product Manager | | | |
| Founder | | | |

---

## Known Issues & Workarounds

(To be filled during testing)

| Issue | Severity | Workaround | Fixed? |
|-------|----------|-----------|--------|
| | | | |

---

## Post-Launch Monitoring

After launch, monitor:

- [ ] Error tracking (Sentry/similar)
- [ ] User feedback and support tickets
- [ ] Performance metrics
- [ ] Payment success rate
- [ ] Email delivery rate
- [ ] Database performance
- [ ] API response times
