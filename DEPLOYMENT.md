# Qualio - Deployment Guide

This guide walks through deploying Qualio Phase 2 to production.

## Prerequisites

- Vercel account (for hosting)
- Supabase account (database & auth)
- Stripe account (payments)
- Resend account (emails)
- Domain name (optional but recommended)

## Step 1: Environment Setup

### Local Development

1. Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

2. Fill in all required environment variables:
```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Stripe
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
NEXT_PUBLIC_BILLING_ENABLED=true

# Resend
RESEND_API_KEY=re_xxx
FEEDBACK_FROM_EMAIL=noreply@tryqualio.pro

# Admin
ADMIN_EMAILS=admin@tryqualio.pro
```

### Supabase Production Setup

1. Create production project in Supabase
2. Run all migrations:
```bash
supabase db push --linked
```

3. Create required tables:
   - `stripe_customers` - track Stripe customer IDs
   - `payments` - payment history
   - `notification_preferences` - user notification settings
   - `notifications` - user notifications

4. Set up RLS policies on all tables

### Stripe Setup

1. Create Stripe account and get API keys
2. Add webhook endpoint: `https://yourdomain.com/api/webhooks/stripe`
3. Subscribe to events:
   - `checkout.session.completed`
   - `charge.failed`
   - `charge.refunded`

### Resend Setup

1. Create Resend account
2. Add verified sender domain
3. Get API key
4. Test email sending

## Step 2: Vercel Deployment

### Connect Repository

1. Push code to GitHub/GitLab
2. Import project in Vercel dashboard
3. Select root directory: `.`

### Configure Environment Variables

Add all environment variables from `.env.example` in Vercel:

```
Settings > Environment Variables
```

**Important:** Add `SUPABASE_SERVICE_ROLE_KEY` to Production environment only (not Preview/Development)

### Deploy

```bash
git push origin main
```

Vercel automatically deploys on push to main branch.

## Step 3: Database Migrations

After deploying to Vercel, run migrations on production:

```bash
# Connect to production Supabase
supabase link --project-ref your_production_project_id

# Run migrations
supabase db push
```

Required migrations:
- All files in `supabase/migrations/` directory
- Latest testing platform schema (20261210100000_testing_invites_rewards.sql)

## Step 4: Post-Deployment Setup

### Create Admin Users

1. Sign up through the app
2. Run SQL in Supabase:
```sql
UPDATE user_profiles SET role = 'admin' WHERE user_id = 'admin_uuid';
```

### Configure Stripe Webhook

```bash
# Test webhook locally first
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# In production, Stripe dashboard > Webhooks > Add Endpoint
# URL: https://yourdomain.com/api/webhooks/stripe
# Events: checkout.session.completed, charge.failed, charge.refunded
```

### Initialize Resend Templates

Email templates are dynamically generated in `src/lib/email/service.ts`. Test sending:

```bash
# Test from API route or directly
const { data, error } = await resend.emails.send({
  from: 'noreply@tryqualio.pro',
  to: 'test@example.com',
  subject: 'Test',
  html: '<p>Test</p>',
})
```

### Create Initial Admin Campaign

1. Sign in as admin
2. Create a test campaign in `/client/campaigns/new`
3. Approve it in `/admin/campaigns`
4. Test tester flow by signing up as tester and applying

## Step 5: Testing Checklist

### Authentication Flow
- [ ] Sign up as client
- [ ] Sign up as tester
- [ ] Login/logout works
- [ ] Session persists on page reload
- [ ] Protected routes redirect to login

### Client Flow
- [ ] Create campaign
- [ ] Campaign appears in list
- [ ] Can edit campaign before approval
- [ ] Cannot edit after approval
- [ ] Add billing credits
- [ ] Stripe checkout works
- [ ] Payment webhook processes
- [ ] Wallet updated after payment
- [ ] Can view campaign applications
- [ ] Can accept/reject applications
- [ ] Can view test reports
- [ ] Can validate/flag reports

### Tester Flow
- [ ] Browse available missions
- [ ] Apply to mission
- [ ] Cannot apply twice
- [ ] Receive acceptance notification
- [ ] Submit test report with all fields
- [ ] Cannot submit twice
- [ ] Report shows in client's campaign
- [ ] Receive validation notification
- [ ] Wallet credited on validation
- [ ] Can request payout
- [ ] Payout appears in history

### Admin Flow
- [ ] View pending campaigns
- [ ] Approve/reject campaigns
- [ ] View all test reports
- [ ] Validate/flag reports
- [ ] Edit user roles

### Payment Flow
- [ ] Add credit card to billing
- [ ] Complete payment
- [ ] Webhook processed (check logs)
- [ ] Payment record created
- [ ] Wallet balance updated
- [ ] Email sent after payment

### Notifications
- [ ] Receive notifications on key events
- [ ] Mark notifications as read
- [ ] Filter unread notifications
- [ ] Email notifications sent (check Resend)
- [ ] Can manage preferences

## Step 6: Performance Optimization

### Image Optimization
- Use Next.js `Image` component
- Enable automatic optimization

### Database Optimization
- Verify indexes on frequently queried columns:
  - `campaigns(creator_id, status)`
  - `campaign_applications(campaign_id, status)`
  - `test_reports(campaign_id, validation_status)`
  - `wallets(user_id)`

### API Response Caching
- Use `revalidateTag` for ISR where appropriate
- Cache database queries with TTL

### Code Splitting
- Use dynamic imports for large components
- Lazy load modals/dialogs

## Step 7: Monitoring & Logging

### Vercel Analytics
- Set up Web Analytics in Vercel dashboard
- Monitor performance metrics

### Supabase Monitoring
- Check database performance in Supabase dashboard
- Monitor API usage
- Watch auth logs for failed logins

### Stripe Monitoring
- Review failed transactions in Stripe dashboard
- Monitor webhook delivery status
- Check charge/refund logs

### Error Tracking
- Set up error tracking (Sentry recommended)
- Monitor application errors
- Alert on critical errors

## Step 8: Backup & Recovery

### Database Backups
- Enable automated daily backups in Supabase
- Test backup restoration monthly
- Keep off-site backup copy

### Code Recovery
- Maintain GitHub branches
- Tag releases: `v1.0.0`, `v1.1.0`, etc.
- Keep deployment logs

## Troubleshooting

### Deployment Issues

**Build fails:**
- Check Node version (should be LTS)
- Verify all imports are correct
- Run `npm install` and `npm run build` locally first

**Environment variables not found:**
- Verify variables added in Vercel dashboard
- Redeploy after adding variables
- Check variable names match exactly

**Database connection fails:**
- Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
- Check `SUPABASE_SERVICE_ROLE_KEY` for server-side code
- Test connection locally first

### Payment Issues

**Stripe webhook not firing:**
- Check webhook URL is correct and reachable
- Verify webhook secret in `.env`
- Monitor webhook delivery in Stripe dashboard
- Check server logs for 500 errors

**Payments not creating transactions:**
- Verify payment record creation in DB
- Check wallet update logic
- Monitor payment webhook handler

### Email Issues

**Emails not sending:**
- Verify Resend API key is correct
- Check sender email is verified in Resend
- Monitor email logs in Resend dashboard
- Verify recipient email is not in test mode

## Production Checklist

Before going live:

- [ ] All environment variables configured
- [ ] SSL certificate installed (Vercel auto-handles)
- [ ] Database backed up
- [ ] Admin user created
- [ ] Test campaign created and approved
- [ ] Payment processing tested end-to-end
- [ ] Email notifications tested
- [ ] All user flows tested on live site
- [ ] Performance metrics acceptable
- [ ] Error tracking configured
- [ ] Monitoring dashboards set up
- [ ] Runbook created for common issues
- [ ] Support plan in place
- [ ] Privacy policy and ToS updated
- [ ] GDPR compliance verified

## Maintenance

### Regular Tasks

**Weekly:**
- Monitor error logs
- Check database performance
- Verify backup completion

**Monthly:**
- Review usage metrics
- Update dependencies
- Test disaster recovery

**Quarterly:**
- Security audit
- Performance optimization
- User feedback review

## Support & Contact

For issues during deployment:
- Check error logs in Vercel/Supabase dashboards
- Review deployment guide sections above
- Contact support: dev@tryqualio.pro
