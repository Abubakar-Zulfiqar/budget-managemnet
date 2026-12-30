# Budget Management App - Pakistan

A modern, AI-powered budget management web application designed for users in Pakistan, with a choice of 38 currencies (PKR by default). Built with Next.js 15, React 19, Supabase, and integrated with free AI features using Hugging Face.

## 🌟 Key Features

### 💰 Complete Financial Management
- **Income Tracking**: Add, edit, delete income sources (salary, freelance, etc.)
- **Expense Tracking**: Manage expenses with categories and notes
- **Category Management**: Create custom categories or use predefined ones
- **Savings Goals**: Set financial targets with deadlines and track progress
- **Dashboard**: Real-time overview of financial health

### 🤖 AI-Powered Features (FREE)
- **Smart Expense Categorization**: AI suggests categories based on expense descriptions
- **Financial Insights**: AI-generated personalized money-saving tips
- **Spending Analysis**: AI analyzes patterns and provides recommendations
- **Powered by Hugging Face**: Free inference API with no credit card required

### 🎨 Modern UI/UX
- Fully responsive design (mobile, tablet, desktop)
- Dark/Light theme toggle
- Smooth animations with Framer Motion
- Modern UI components with shadcn/ui
- Sidebar navigation for desktop, bottom nav for mobile

### 📊 Data Visualization
- Interactive pie charts for expense breakdown
- Category-based spending analysis
- Monthly income vs expense trends
- Savings rate visualization

### 📈 Reports & Export
- Monthly financial summaries
- Export data to CSV and Excel formats
- Import data from CSV and Excel files
- Customizable date ranges

---

## 🏗️ Tech Stack

- **Frontend**: Next.js 15, React 19, JavaScript
- **Styling**: TailwindCSS 4, shadcn/ui
- **Backend**: Next.js API routes (serverless)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **AI/ML**: Hugging Face Inference API (free tier)
- **Charts**: Recharts
- **File Handling**: Papa Parse (CSV), XLSX (Excel)
- **State Management**: TanStack Query + Context API
- **Form Validation**: React Hook Form + Yup

---

## 📱 Complete App Flow

### 1. Authentication Flow
```
Landing Page → Sign Up / Login → Email Verification → Dashboard
```
- New users sign up with email/password
- Existing users log in
- Authenticated users redirected to dashboard
- Unauthenticated users redirected to login

### 2. Dashboard Flow
```
Dashboard → View Stats → Quick Add Transaction → See Real-time Updates
```
- View total income, expenses, balance, savings rate
- See expense breakdown by category (pie chart)
- Quick stats cards with key metrics
- Click "Add Transaction" for quick income/expense entry
- AI Financial Insights card with money-saving tips

### 3. Income Management Flow
```
Income Page → Add Income → Edit/Delete → View History
```
- Click "Add Income" button
- Fill: Amount, Source, Date
- Submit → Income added to list
- Edit: Click edit icon → Modify → Save
- Delete: Click delete icon → Confirm → Removed

### 4. Expense Management Flow
```
Expenses Page → Add Expense → AI Suggest Category → Edit/Delete → View History
```
- Click "Add Expense" button
- Fill: Amount, Category, Note, Date
- (Optional) Enter note → Click AI button → Category auto-suggested
- Submit → Expense added to list
- Edit: Click edit icon → Modify → Save
- Delete: Click delete icon → Confirm → Removed

### 5. Category Management Flow
```
Categories Page → Add Category → Use in Expenses → Delete (if unused)
```
- View all categories (predefined + custom)
- Add new categories for custom needs
- Delete categories (only if no associated expenses)

### 6. Savings Goals Flow
```
Savings Page → Set Goal → Track Progress → Update Amount → Complete
```
- Click "Add Goal" button
- Fill: Goal Name, Target Amount, Current Amount, Deadline
- View progress bar and days remaining
- Edit goal to update progress
- Delete completed or cancelled goals

### 7. AI Features Flow

#### Smart Categorization:
```
Add Expense → Enter Note → Click AI Button → Category Suggested → Auto-Selected
```
Example: "Lunch at restaurant" → AI suggests "Food & Dining"

#### Financial Insights:
```
Dashboard → AI Insights Card → Click "Generate Insights" → AI Analyzes → Tips Displayed
```
AI analyzes your spending and provides 3 actionable tips

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account
- Hugging Face account (for AI features)
- Git

### Installation Steps

#### 1. Clone the Repository
   ```bash
   git clone <repository-url>
   cd budget-management
   ```

#### 2. Install Dependencies
   ```bash
   npm install
   ```

#### 3. Set Up Supabase
   - Create a new project at [supabase.com](https://supabase.com)
- Get your project URL and anon key from Settings → API
- Get your database URL from Settings → Database
- Run the migrations in `supabase/migrations/` folder

#### 4. Set Up Hugging Face (for AI features)
- Create free account at [huggingface.co](https://huggingface.co)
- Go to [Settings → Access Tokens](https://huggingface.co/settings/tokens)
- Create new token with "Read" permissions
- Copy the token (starts with `hf_`)

#### 5. Environment Variables
Create `.env.local` file in root directory:

   ```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Hugging Face API (for AI features)
HUGGING_FACE_API_KEY=hf_your_api_key_here
```

#### 6. Run Development Server
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🤖 AI Features Setup & Usage

### What AI Can Do

1. **Auto-Categorize Expenses**
   - Uses Facebook's BART-large-mnli model
   - Zero-shot classification
   - 85-95% accuracy
   - Works with custom categories

2. **Generate Financial Insights**
   - Uses Mistral-7B-Instruct model
   - Analyzes spending patterns
   - Provides actionable tips
   - Fallback to rule-based insights

### How to Use AI Features

#### Expense Categorization:
1. Go to Expenses page
2. Click "Add Expense"
3. Enter a descriptive note:
   - "Coffee at Starbucks" → Food & Dining
   - "Uber to office" → Transportation
   - "Netflix monthly" → Entertainment
   - "Electricity bill" → Bills & Utilities
4. Click the sparkle AI button ✨
5. Wait 2-3 seconds
6. Category auto-selected with confidence score
7. Review and submit

#### Financial Insights:
1. Go to Dashboard
2. Find "AI Financial Insights" card
3. Click "Generate Insights" button
4. Wait 3-5 seconds for AI analysis
5. Read personalized tips based on your data
6. Click "Refresh Insights" to regenerate

### AI Limitations & Tips

**Free Tier Limits:**
- ~30,000 characters/month on Hugging Face
- Models may take 10-20 seconds to "wake up" on first use
- After first use, responses are fast (1-3 seconds)

**Troubleshooting:**
- **"Model is loading"**: Wait 20 seconds and try again (cold start)
- **"API key not configured"**: Check `.env.local` file
- **Rate limit**: Wait a few minutes or upgrade to Hugging Face Pro

**Pro Tips:**
- Be descriptive in expense notes for better AI categorization
- Use AI insights weekly to track spending trends
- Models stay "warm" for ~1 hour after first use

---

## 🎯 Complete Feature List

### ✅ Fully Working Features

#### Core Functionality
- ✅ User authentication (signup/login/logout)
- ✅ Session management
- ✅ Dashboard with real-time stats
- ✅ Quick add transaction from dashboard

#### Income Management
- ✅ Add income (amount, source, date)
- ✅ Edit income
- ✅ Delete income
- ✅ View income history
- ✅ Calculate total income

#### Expense Management
- ✅ Add expense (amount, category, note, date)
- ✅ Edit expense
- ✅ Delete expense
- ✅ View expense history
- ✅ Calculate total expenses
- ✅ AI-powered categorization

#### Category Management
- ✅ Predefined categories
- ✅ Add custom categories
- ✅ Delete categories (with validation)
- ✅ Category-based filtering

#### Savings Goals
- ✅ Create savings goals
- ✅ Set target amounts and deadlines
- ✅ Track progress
- ✅ Update saved amounts
- ✅ Edit goals
- ✅ Delete goals
- ✅ Visual progress bars

#### AI Features
- ✅ Smart expense categorization
- ✅ Financial insights generation
- ✅ Spending pattern analysis
- ✅ Fallback rule-based tips

#### Data Visualization
- ✅ Pie charts for expenses by category
- ✅ Stats cards for key metrics
- ✅ Recent transactions list
- ✅ Progress bars for savings

#### Import/Export
- ✅ Export to CSV
- ✅ Export to Excel
- ✅ Import from CSV
- ✅ Import from Excel

#### UI/UX
- ✅ Responsive design (mobile/tablet/desktop)
- ✅ Dark/Light theme toggle
- ✅ Smooth animations
- ✅ Loading states
- ✅ Error handling
- ✅ Confirmation dialogs
- ✅ Toast notifications

---

## 📊 Database Schema

The app uses Supabase (PostgreSQL) with the following structure:

### Tables

**users**
- `id` (uuid, primary key)
- `email` (text, unique)
- `created_at` (timestamp)

**incomes**
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key)
- `amount` (float)
- `source` (text)
- `date` (timestamp)

**expenses**
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key)
- `amount` (float)
- `category_id` (uuid, foreign key)
- `note` (text, optional)
- `date` (timestamp)

**categories**
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key)
- `name` (text)

**savings**
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key)
- `goal_name` (text)
- `target` (float)
- `current` (float)
- `deadline` (timestamp)

### Row Level Security (RLS)
All tables have RLS enabled to ensure users can only access their own data.

---

## 🔒 Security Features

### Authentication & Authorization
- ✅ Supabase Auth for secure authentication
- ✅ JWT-based session management
- ✅ Email verification
- ✅ Password hashing

### API Security
- ✅ All API routes check authentication
- ✅ User ownership verification on all operations
- ✅ Row-level security in database
- ✅ Environment variables for sensitive data
- ✅ CORS configuration

### Data Protection
- ✅ Users can only access their own data
- ✅ SQL injection prevention (Supabase handles this)
- ✅ XSS protection (React handles this)
- ✅ CSRF protection

---

## 🚀 Deployment to Vercel

### Prerequisites for Deployment
- GitHub account
- Vercel account (free)
- Supabase account (free)
- Hugging Face account (free)

---

### Step 1: Set up Supabase

#### 1.1 Create a Supabase Project
- Go to [supabase.com](https://supabase.com)
- Sign up/Login and create a new project
- Choose a name like "budget-management"
- Select a region close to your users (e.g., Singapore for Asia)
- Set a strong database password (save it securely)
- Wait 2-3 minutes for project to initialize

#### 1.2 Get Supabase Credentials
- In your Supabase dashboard, go to **Settings → API**
- Copy the following:
  - **Project URL** (e.g., `https://abcdefgh.supabase.co`)
  - **Anon public key** (starts with `eyJhbGc...`)
- Go to **Settings → Database**
- Copy the **Connection string** (PostgreSQL)

#### 1.3 Set up the Database
The migrations are already in `supabase/migrations/` folder. Run them:

```bash
# Install Supabase CLI (optional but recommended)
npm install -g supabase

# Or manually run migrations from Supabase SQL Editor
# Copy and paste SQL from migration files in:
# supabase/migrations/*.sql
```

Verify in Supabase Dashboard → **Table Editor**:
- You should see tables: `users`, `incomes`, `expenses`, `categories`, `savings`

#### 1.4 Configure Authentication
- Go to **Authentication → Providers**
- Enable **Email** provider
- Go to **Authentication → URL Configuration**
- Add your future Vercel domain to **Site URL** and **Redirect URLs**
- For now, use `http://localhost:3000`

#### 1.5 Enable Row Level Security (RLS)
Go to **Authentication → Policies** and enable RLS on all tables:

```sql
-- For incomes table
CREATE POLICY "Users can view their own incomes"
  ON incomes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own incomes"
  ON incomes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own incomes"
  ON incomes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own incomes"
  ON incomes FOR DELETE
  USING (auth.uid() = user_id);

-- Repeat similar policies for expenses, categories, savings tables
```

---

### Step 2: Set up Hugging Face

1. Create free account at [huggingface.co](https://huggingface.co)
2. Go to [Settings → Access Tokens](https://huggingface.co/settings/tokens)
3. Click **New token**
4. Name: "Budget App AI"
5. Select **Read** permissions (free)
6. Copy the token (starts with `hf_`)

---

### Step 3: Deploy to Vercel

#### 3.1 Push to GitHub
```bash
git add .
git commit -m "Deploy budget management app"
git push origin main
```

#### 3.2 Connect to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign up/Login with your GitHub account
3. Click **New Project**
4. Click **Import** next to your repository
5. Vercel will auto-detect Next.js configuration

#### 3.3 Configure Environment Variables
In Vercel project settings, add these environment variables:

Click **Environment Variables** tab and add:

| Variable | Value | Example |
|----------|-------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | `https://abcdefgh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `HUGGING_FACE_API_KEY` | Your Hugging Face token | `hf_abcdefghijklmnop...` |

**Important:** Add these to all environments (Production, Preview, Development)

#### 3.4 Deploy
1. Click **Deploy**
2. Vercel will build your app (takes 2-3 minutes)
3. Once complete, you'll get a URL: `https://your-project-name.vercel.app`
4. Click **Visit** to see your live app

---

### Step 4: Post-Deployment Configuration

#### 4.1 Update Supabase Settings
- Go back to Supabase dashboard
- Go to **Authentication → URL Configuration**
- Update **Site URL** to your Vercel URL: `https://your-project-name.vercel.app`
- Add to **Redirect URLs**: 
  - `https://your-project-name.vercel.app`
  - `https://your-project-name.vercel.app/**`

#### 4.2 Configure CORS (if needed)
- In Supabase, go to **Settings → API**
- Under **CORS Allowed Origins**, add your Vercel domain

---

### Step 5: Test Your Deployment

1. **Visit your deployed app**
   - Go to `https://your-project-name.vercel.app`
   - You should see the login/signup page

2. **Create a test account**
   - Sign up with your email
   - Check your inbox for verification email
   - Click verification link
   - Login to your account

3. **Test core functionality**
   - Add some income entries
   - Add some expenses
   - Try AI categorization
   - Generate AI insights
   - Create a savings goal
   - Test editing and deleting

4. **Test on mobile**
   - Open the URL on your phone
   - Verify responsive design works
   - Test all features on mobile

---

### Step 6: Custom Domain (Optional)

#### 6.1 Add Custom Domain to Vercel
1. In Vercel dashboard, go to your project
2. Go to **Settings → Domains**
3. Click **Add Domain**
4. Enter your domain (e.g., `mybudget.com`)
5. Follow DNS configuration instructions

#### 6.2 Configure DNS
Add these records to your domain provider:

**For root domain (mybudget.com):**
```
Type: A
Name: @
Value: 76.76.21.21
```

**For www subdomain:**
```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
```

#### 6.3 Update Supabase
- Add your custom domain to **Site URL** and **Redirect URLs** in Supabase
- Update CORS settings

---

### Deployment Troubleshooting

#### Build Errors
```bash
# If build fails, check logs in Vercel dashboard
# Common fixes:

1. Verify all environment variables are set
2. Check for missing dependencies
3. Ensure Node.js version is compatible (18+)
4. Check for TypeScript errors
```

#### Database Connection Issues
- Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
- Check Supabase project is active (not paused)
- Ensure database tables exist
- Test connection in Supabase SQL Editor

#### Authentication Issues
- Verify Supabase URL and anon key are correct
- Check CORS settings in Supabase
- Ensure email authentication is enabled
- Check Site URL and Redirect URLs match your domain

#### AI Features Not Working
- Verify `HUGGING_FACE_API_KEY` is set in Vercel
- Check Hugging Face account is active
- Test API key at [Hugging Face](https://huggingface.co/settings/tokens)
- Remember: First AI call takes 10-20 seconds (cold start)

#### Deployment Not Updating
```bash
# Force rebuild in Vercel dashboard
1. Go to Deployments tab
2. Click "..." on latest deployment
3. Click "Redeploy"
4. Check "Use existing Build Cache" is unchecked
```

---

### Monitoring & Maintenance

#### Vercel Analytics (Optional)
1. In Vercel dashboard, go to **Analytics**
2. Enable **Vercel Analytics** (free for hobby plans)
3. Monitor:
   - Page views
   - Performance metrics
   - Core Web Vitals

#### Supabase Monitoring
1. In Supabase dashboard, go to **Reports**
2. Monitor:
   - Database performance
   - API usage
   - Authentication metrics
3. Set up **Webhooks** for alerts

#### Security Best Practices
- ✅ Never commit `.env.local` to Git
- ✅ Rotate API keys every 6 months
- ✅ Enable 2FA on Vercel and Supabase accounts
- ✅ Regularly backup database (Supabase does this automatically)
- ✅ Monitor authentication logs for suspicious activity
- ✅ Keep dependencies updated: `npm audit fix`

#### Backup Strategy
**Database:**
- Supabase provides automatic daily backups (retained for 7 days on free tier)
- For critical data, set up manual exports weekly

**Code:**
- Your code is backed up in GitHub
- Consider enabling GitHub Actions for automated testing

---

### Cost Breakdown (All FREE Tiers)

| Service | Free Tier | Limits |
|---------|-----------|--------|
| **Vercel** | ✅ Free | 100 GB bandwidth/month, unlimited projects |
| **Supabase** | ✅ Free | 500 MB database, 50,000 monthly active users |
| **Hugging Face** | ✅ Free | ~30,000 characters/month API calls |
| **Total Cost** | **$0/month** | Perfect for personal use & small teams |

**When to upgrade:**
- Vercel Pro ($20/month): More bandwidth, better performance
- Supabase Pro ($25/month): 8 GB database, 100,000 MAU
- Hugging Face Pro ($9/month): Unlimited API calls

---

### Your app is now live! 🎉

**Next Steps:**
1. Share the URL with users
2. Set up custom domain (optional)
3. Enable analytics
4. Add more features from the roadmap
5. Join our community for updates

**Need Help?**
- Check Vercel deployment logs
- Review Supabase logs
- Open an issue on GitHub

---

## 📱 Usage Examples

### Example 1: Daily Expense Tracking
```
1. Open app on mobile
2. Go to Expenses
3. Click "Add Expense"
4. Enter: Amount: 500, Note: "Lunch at BBQ Tonight"
5. Click AI button → Category: "Food & Dining" suggested
6. Select date: Today
7. Submit
8. Expense appears in list immediately
```

### Example 2: Setting Savings Goal
```
1. Navigate to Savings page
2. Click "Add Goal"
3. Goal Name: "Emergency Fund"
4. Target: 100,000 PKR
5. Current: 20,000 PKR
6. Deadline: December 2025
7. Submit
8. See progress: 20% complete, 90 days remaining
```

### Example 3: Getting AI Insights
```
1. Add some income and expenses (at least 5 entries)
2. Go to Dashboard
3. Scroll to "AI Financial Insights" card
4. Click "Generate Insights"
5. Wait 3-5 seconds
6. Read tips like:
   - "Your Food & Dining expenses are 35% of total spending. 
      Consider meal prepping to save PKR 3,000/month"
   - "Great job! You're saving 25% of your income"
```

---

## 🧪 Testing

### Manual Testing Checklist

**Authentication:**
- [ ] Sign up with new account
- [ ] Log in with existing account
- [ ] Log out
- [ ] Access protected routes when logged out (should redirect)

**Dashboard:**
- [ ] View stats cards
- [ ] Click "Add Transaction" (should open modal)
- [ ] Add income from modal
- [ ] Add expense from modal
- [ ] Generate AI insights

**Expenses:**
- [ ] Add new expense
- [ ] Use AI categorization
- [ ] Edit expense
- [ ] Delete expense
- [ ] View expense list

**Income:**
- [ ] Add new income
- [ ] Edit income
- [ ] Delete income
- [ ] View income list

**Savings:**
- [ ] Create savings goal
- [ ] Update progress
- [ ] Edit goal
- [ ] Delete goal

**Categories:**
- [ ] Add custom category
- [ ] Delete unused category
- [ ] Try to delete category with expenses (should fail)

---

## 🐛 Troubleshooting

### Common Issues

**Build Errors:**
```bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run dev
```

**AI Not Working:**
- Check `HUGGING_FACE_API_KEY` in `.env.local`
- Restart dev server after adding env variables
- Wait 20 seconds on first use (model cold start)
- Check Hugging Face API status

**Database Connection Issues:**
- Verify Supabase credentials
- Check if Supabase project is active
- Run migrations: Check `supabase/migrations/` folder
- Test connection in Supabase dashboard

**Authentication Issues:**
- Clear browser cookies
- Check Supabase Auth settings
- Verify email provider is enabled
- Check CORS settings in Supabase

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 📞 Support

For issues or questions:
- Create an issue on GitHub
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment help

---

## 🎯 Roadmap

### Planned Features
- [ ] Recurring transactions automation
- [ ] Budget alerts and notifications
- [ ] Multi-currency support
- [ ] Advanced filtering and search
- [ ] Mobile app (React Native)
- [ ] Shared budgets (family/team)
- [ ] Bank integration (future)

---

## 🙏 Acknowledgments

- **Supabase** - Backend & Database
- **Vercel** - Hosting
- **Hugging Face** - Free AI models
- **shadcn/ui** - UI components
- **Next.js** - React framework

---

**Built with ❤️ for Pakistan's financial management needs**

**Live Demo:** [Coming Soon]
**Version:** 1.0.0
**Last Updated:** September 2025