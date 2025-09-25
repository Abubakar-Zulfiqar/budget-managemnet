# Deployment Guide - Budget Management App

This guide will help you deploy the Budget Management app to Vercel with Supabase as the backend.

## Prerequisites

- GitHub account
- Vercel account
- Supabase account
- Node.js 18+ installed locally

## Step 1: Set up Supabase

1. **Create a Supabase Project**
   - Go to [supabase.com](https://supabase.com)
   - Sign up/Login and create a new project
   - Choose a name like "budget-management"
   - Select a region close to your users
   - Set a strong database password

2. **Get Supabase Credentials**
   - In your Supabase dashboard, go to Settings > API
   - Copy the following:
     - Project URL
     - Anon public key
   - Go to Settings > Database
   - Copy the Database URL (connection string)

## Step 2: Set up the Database

1. **Install Prisma CLI globally** (if not already installed)
   ```bash
   npm install -g prisma
   ```

2. **Generate Prisma Client**
   ```bash
   npx prisma generate
   ```

3. **Push the Schema to Supabase**
   ```bash
   npx prisma db push
   ```

4. **Verify the Database**
   - Go to your Supabase dashboard > Table Editor
   - You should see the following tables:
     - User
     - Income
     - Expense
     - Category
     - Saving

## Step 3: Deploy to Vercel

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Sign up/Login with your GitHub account
   - Click "New Project"
   - Import your GitHub repository
   - Vercel will auto-detect it's a Next.js project

3. **Configure Environment Variables**
   In your Vercel project settings, add these environment variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   DATABASE_URL=your_supabase_database_url
   ```

4. **Deploy**
   - Click "Deploy"
   - Vercel will build and deploy your app
   - Your app will be available at `https://your-project-name.vercel.app`

## Step 4: Configure Supabase Authentication

1. **Enable Email Authentication**
   - In Supabase dashboard, go to Authentication > Settings
   - Enable "Email" provider
   - Configure email templates if needed

2. **Set up Row Level Security (RLS)**
   - Go to Authentication > Policies
   - Enable RLS on all tables
   - Create policies to ensure users can only access their own data

3. **Configure CORS**
   - In Supabase dashboard, go to Settings > API
   - Add your Vercel domain to allowed origins

## Step 5: Test the Deployment

1. **Visit your deployed app**
   - Go to your Vercel deployment URL
   - You should see the login/signup page

2. **Create a test account**
   - Sign up with a test email
   - Verify the email (check your inbox)
   - Login and test the features

3. **Test core functionality**
   - Add some income and expenses
   - Create categories
   - Set up savings goals
   - Generate reports

## Step 6: Custom Domain (Optional)

1. **Add Custom Domain**
   - In Vercel dashboard, go to your project
   - Go to Settings > Domains
   - Add your custom domain
   - Configure DNS settings as instructed

2. **Update Supabase Settings**
   - Update CORS settings in Supabase to include your custom domain

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | `https://xyz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `DATABASE_URL` | Your Supabase database connection string | `postgresql://postgres:[password]@db.xyz.supabase.co:5432/postgres` |

## Troubleshooting

### Common Issues

1. **Build Errors**
   - Check that all environment variables are set correctly
   - Ensure Prisma schema is valid
   - Check for TypeScript errors (if any)

2. **Database Connection Issues**
   - Verify DATABASE_URL is correct
   - Check Supabase project is active
   - Ensure database is accessible

3. **Authentication Issues**
   - Verify Supabase URL and keys are correct
   - Check CORS settings in Supabase
   - Ensure email authentication is enabled

4. **Deployment Issues**
   - Check Vercel build logs
   - Verify all dependencies are installed
   - Ensure environment variables are set

### Getting Help

- Check Vercel deployment logs
- Check Supabase logs
- Review the application logs in browser console
- Refer to the README.md for local development setup

## Security Considerations

1. **Environment Variables**
   - Never commit `.env.local` to version control
   - Use Vercel's environment variable system
   - Rotate keys regularly

2. **Database Security**
   - Enable RLS on all tables
   - Use strong database passwords
   - Regularly backup your database

3. **Authentication**
   - Enable email verification
   - Consider enabling 2FA for admin accounts
   - Monitor authentication logs

## Monitoring

1. **Vercel Analytics**
   - Enable Vercel Analytics for performance monitoring
   - Monitor Core Web Vitals

2. **Supabase Monitoring**
   - Monitor database performance
   - Set up alerts for unusual activity
   - Monitor authentication metrics

## Backup Strategy

1. **Database Backups**
   - Supabase provides automatic backups
   - Consider additional backup strategies for critical data

2. **Code Backups**
   - Your code is backed up in GitHub
   - Consider additional repository mirrors

---

Your Budget Management app should now be successfully deployed and ready for use! 🎉
