# Budget Management App - Pakistan

A modern, fully responsive budget management web application designed specifically for salaried persons in Pakistan (PKR currency). Built with Next.js, Supabase, and Prisma.

## Features

### 🔐 Authentication
- User signup/login with Supabase Auth
- Secure session management
- Email verification

### 📊 Dashboard
- Monthly overview with total income, expenses, and balance
- Interactive charts (pie charts for expenses by category, line charts for trends)
- Recent transactions display
- Savings rate calculation

### 💰 Income Management
- Add/edit/delete income sources
- Track salary, freelance, and other income
- Monthly income summaries

### 💸 Expense Management
- Add/edit/delete expenses with categories
- Support for recurring expenses
- Detailed expense tracking with notes
- Category-based expense organization

### 🏷️ Category Management
- Predefined categories (Food, Rent, Utilities, Transport, etc.)
- Create custom categories
- Edit/delete categories
- Category-based expense filtering

### 📈 Reports & Insights
- Monthly financial summaries
- Interactive charts and visualizations
- Export data to CSV and Excel formats
- Import data from CSV and Excel files
- Savings rate analysis

### 🎯 Savings Goals
- Set financial targets with deadlines
- Track progress towards goals
- Visual progress indicators
- Goal completion tracking

### 🤖 AI Features (NEW!)
- **Smart Expense Categorization**: AI automatically suggests categories based on expense descriptions
- **Financial Insights**: AI-generated personalized money-saving tips
- **Spending Analysis**: AI analyzes patterns and provides actionable recommendations
- **Free to Use**: Powered by Hugging Face's free inference API

### 🎨 UI/UX Features
- Fully responsive design (mobile-first)
- Dark/Light theme toggle
- Smooth animations with Framer Motion
- Modern UI with shadcn/ui components
- Sidebar navigation for desktop, bottom nav for mobile

## Tech Stack

- **Frontend**: Next.js 15, React 19, JavaScript
- **Styling**: TailwindCSS, shadcn/ui
- **Backend**: Next.js API routes (serverless)
- **Database**: Supabase (PostgreSQL)
- **ORM**: Prisma
- **Authentication**: Supabase Auth
- **AI/ML**: Hugging Face Inference API (free tier)
- **Charts**: Recharts
- **File Handling**: Papa Parse (CSV), XLSX (Excel)
- **State Management**: TanStack Query + Context API
- **Form Validation**: React Hook Form + Yup

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd budget-management
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Supabase**
   - Create a new project at [supabase.com](https://supabase.com)
   - Get your project URL and anon key
   - Set up your database with the provided Prisma schema

4. **Environment Variables**
   Create a `.env.local` file in the root directory:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   DATABASE_URL=your_database_url_here
   HUGGING_FACE_API_KEY=your_hugging_face_api_key_here
   ```
   
   **Get your free Hugging Face API key:**
   - Visit [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)
   - Create a new token with "Read" permissions
   - Copy and paste it in your `.env.local` file
   - See [AI_SETUP.md](./AI_SETUP.md) for detailed AI setup instructions

5. **Database Setup**
   ```bash
   # Generate Prisma client
   npx prisma generate
   
   # Push schema to database
   npx prisma db push
   ```

6. **Run the development server**
   ```bash
   npm run dev
   ```

7. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Database Schema

The application uses the following Prisma schema:

```prisma
model User {
  id          String   @id @default(uuid())
  email       String   @unique
  password    String
  createdAt   DateTime @default(now())
  incomes     Income[]
  expenses    Expense[]
  categories  Category[]
  savings     Saving[]
}

model Income {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  amount    Float
  source    String
  date      DateTime @default(now())
}

model Expense {
  id          String   @id @default(uuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  amount      Float
  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id])
  note        String?
  date        DateTime @default(now())
}

model Category {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  name      String
  expenses  Expense[]
}

model Saving {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  goalName  String
  target   Float
  current   Float    @default(0)
  deadline  DateTime
}
```

## Deployment on Vercel

1. **Connect to Vercel**
   - Push your code to GitHub
   - Connect your GitHub repository to Vercel
   - Vercel will automatically detect it's a Next.js project

2. **Environment Variables in Vercel**
   Add the following environment variables in your Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `DATABASE_URL`
   - `HUGGING_FACE_API_KEY` (for AI features)

3. **Deploy**
   - Vercel will automatically deploy on every push to your main branch
   - Your app will be available at `https://your-app-name.vercel.app`

## Features in Detail

### AI Integration
The app uses free AI models from Hugging Face for intelligent features:

**1. Smart Expense Categorization**
- Uses Facebook's BART-large-mnli model for zero-shot classification
- Analyzes expense descriptions to suggest appropriate categories
- Automatic category selection with confidence scores
- Works with custom categories

**2. Financial Insights Generator**
- Uses Mistral-7B-Instruct model for generating personalized tips
- Analyzes income, expenses, and spending patterns
- Provides 3 actionable money-saving recommendations
- Fallback to rule-based insights if AI model is unavailable

**How to Use:**
- **Categorization**: Add an expense note → Click AI button → Category auto-selected
- **Insights**: Dashboard → AI Financial Insights card → Click "Generate Insights"

See [AI_SETUP.md](./AI_SETUP.md) for complete AI setup guide.

### Currency Support
- All monetary values are displayed in Pakistani Rupees (PKR)
- Proper currency formatting with Pakistani locale
- No currency conversion needed

### Responsive Design
- Mobile-first approach
- Sidebar navigation for desktop
- Bottom navigation for mobile
- Optimized for all screen sizes

### Data Export/Import
- Export income and expenses to CSV/Excel
- Import data from CSV/Excel files
- Maintain data integrity during import/export

### Security
- User authentication with Supabase
- Row-level security in database
- Secure API routes with authentication
- Data isolation between users

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email support@budgetpk.com or create an issue in the GitHub repository.

---

**Built with ❤️ for Pakistan's financial management needs**