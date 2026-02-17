<div dir="rtl">

# Code Spring

פלטפורמת ניהול פרויקטים חכמה בעברית מלאה, לתכנון פיצ'רים, יצירת PRD, ניהול משימות בקנבן, וויזואליזציה במיינדמפים.

## טכנולוגיות

| קטגוריה | טכנולוגיה |
|----------|------------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| עיצוב | Tailwind CSS, Radix UI, RTL מלא |
| בסיס נתונים | Supabase (PostgreSQL), Prisma ORM |
| אימות | Supabase Auth (Email, Google, GitHub) |
| ניהול מצב | Zustand |
| בדיקות | Jest, Testing Library, Playwright |
| שפה | עברית (RTL) עם i18next |

## התקנה מקומית

### דרישות מקדימות

- Node.js 18+
- npm / yarn / pnpm
- פרויקט Supabase פעיל

### שלבים

```bash
# 1. שכפול הריפו
git clone https://github.com/AdamSulei/spring.git
cd spring

# 2. התקנת תלויות
npm install

# 3. הגדרת משתני סביבה
cp .env.example .env
# ערוך את .env עם הפרטים שלך (ראה פירוט למטה)

# 4. יצירת Prisma Client
npx prisma generate

# 5. הפעלת שרת פיתוח
npm run dev
```

פתח [http://localhost:3000](http://localhost:3000) בדפדפן.

## משתני סביבה

צור קובץ `.env` בתיקיית השורש (אל תדחוף אותו ל-Git!):

```env
# בסיס נתונים — Supabase PostgreSQL
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres"

# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# אפליקציה
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### איפה למצוא את הערכים?

| משתנה | מיקום |
|--------|--------|
| `DATABASE_URL` | Supabase Dashboard → Settings → Database → Connection string (pooler) |
| `DIRECT_URL` | Supabase Dashboard → Settings → Database → Connection string (direct) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API → anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API → service_role (סודי!) |

## הגדרת OAuth (Google / GitHub)

### Google OAuth

1. היכנס ל-[Google Cloud Console](https://console.cloud.google.com/)
2. צור פרויקט חדש או בחר קיים
3. עבור ל-**APIs & Services → Credentials**
4. לחץ **Create Credentials → OAuth 2.0 Client IDs**
5. בחר **Web application**
6. הוסף ל-Authorized redirect URIs:
   ```
   https://YOUR_PROJECT.supabase.co/auth/v1/callback
   ```
7. העתק את ה-**Client ID** וה-**Client Secret**
8. ב-Supabase Dashboard → Authentication → Providers → Google:
   - הפעל את Google provider
   - הדבק Client ID ו-Client Secret

### GitHub OAuth

1. היכנס ל-[GitHub Developer Settings](https://github.com/settings/developers)
2. לחץ **New OAuth App**
3. מלא:
   - **Homepage URL**: `https://YOUR_DOMAIN.com` (או `http://localhost:3000` לפיתוח)
   - **Authorization callback URL**:
     ```
     https://YOUR_PROJECT.supabase.co/auth/v1/callback
     ```
4. העתק את ה-**Client ID** וה-**Client Secret**
5. ב-Supabase Dashboard → Authentication → Providers → GitHub:
   - הפעל את GitHub provider
   - הדבק Client ID ו-Client Secret

## פקודות שימושיות

```bash
# פיתוח
npm run dev              # שרת פיתוח
npm run build            # Build לפרודקשן
npm run start            # הפעלת שרת פרודקשן
npm run lint             # בדיקת ESLint

# בסיס נתונים
npm run db:generate      # יצירת Prisma Client
npm run db:push          # דחיפת schema לבסיס נתונים
npm run db:seed          # הזרקת נתוני דמו

# בדיקות
npm test                 # הרצת בדיקות Jest
npm run test:watch       # בדיקות במצב watch
npm run test:coverage    # בדיקות עם כיסוי קוד
npm run test:e2e         # בדיקות E2E (Playwright)
npm run test:e2e:ui      # בדיקות E2E עם UI
```

## מבנה הפרויקט

```
src/
├── app/                    # Next.js App Router
│   ├── api/                # API Routes (22 endpoints)
│   │   ├── tasks/          # CRUD משימות
│   │   ├── features/       # CRUD פיצ'רים
│   │   ├── prds/           # CRUD מסמכי PRD
│   │   ├── mindmaps/       # CRUD מיינדמפים + nodes + edges
│   │   ├── projects/       # פרויקטים + חברים
│   │   ├── ai/             # יצירת PRD אוטומטית
│   │   ├── admin/          # אנליטיקות אבטחה
│   │   ├── search/         # חיפוש גלובלי
│   │   └── ...
│   ├── auth/               # דפי אימות (login, signup, forgot-password)
│   ├── kanban/             # לוח קנבן עם Drag & Drop
│   ├── features/           # ניהול פיצ'רים
│   ├── prds/               # עורך מסמכי PRD
│   ├── mindmap/            # מיינדמפ (ReactFlow)
│   ├── security/           # דשבורד אבטחה (admin)
│   ├── settings/           # הגדרות (פרופיל, פרויקט, חברים)
│   └── ...
├── components/             # קומפוננטות React
│   ├── layout/             # Sidebar, Header, AppShell
│   ├── ui/                 # Button, Card, Badge, Toast, Dialog
│   ├── kanban/             # כרטיסי משימה, עמודות, דיאלוג
│   ├── prds/               # עורך PRD, Markdown editor
│   ├── mindmap/            # Nodes, דיאלוגים
│   ├── features/           # דיאלוג פיצ'רים
│   └── settings/           # ניהול חברים
├── hooks/                  # Custom hooks (useAuth, useProject)
├── lib/                    # Utilities
│   ├── supabase/           # Supabase clients (server, client, middleware, admin)
│   ├── auth-utils.ts       # Auth helpers + RBAC
│   ├── rate-limit.ts       # Rate limiting
│   ├── validations.ts      # Zod schemas
│   ├── prisma.ts           # Prisma client
│   └── prisma-queries.ts   # Service layer
├── store/                  # Zustand stores
├── locales/                # תרגומים (he/)
├── types/                  # TypeScript types
└── __tests__/              # Unit tests
```

## אבטחה

| מנגנון | סטטוס |
|---------|--------|
| Row Level Security (RLS) | פעיל |
| Rate Limiting (API + Auth) | פעיל |
| Security Headers (CSP, X-Frame-Options) | פעיל |
| CSRF Protection | פעיל |
| Auth Middleware | פעיל |
| Input Validation (Zod) | פעיל |
| RBAC (viewer/editor/admin/owner) | פעיל |
| 2FA (TOTP) | תכנון |

## דיפלוי ל-Vercel

1. חבר את הריפו ל-[Vercel](https://vercel.com)
2. הגדר את משתני הסביבה ב-Vercel Dashboard → Settings → Environment Variables
3. ודא שכל המשתנים מ-`.env.example` מוגדרים
4. ה-build command כבר מוגדר ב-`vercel.json`
5. Prisma generate רץ אוטומטית ב-`postinstall`

## פתרון בעיות נפוצות

### "Invalid login credentials"
- ודא שהאימייל אומת (בדוק את תיבת הדואר)
- בדוק שהסיסמה נכונה (מינימום 6 תווים)
- אם נעול: המתן 2 דקות (rate limiting)

### "Error: @prisma/client did not initialize yet"
```bash
npx prisma generate
```

### Build נכשל עם שגיאת TypeScript
```bash
npm run lint          # בדוק שגיאות ESLint
npx tsc --noEmit     # בדוק שגיאות TypeScript
```

### הדף לא נטען / CSS חסר
```bash
rm -rf .next          # מחק cache
npm run dev           # הפעל מחדש
```

### OAuth לא עובד
- ודא שה-redirect URI תואם בדיוק ב-Supabase וב-Provider
- בדוק שה-Client ID וה-Secret נכונים
- לפיתוח מקומי: השתמש ב-`http://localhost:3000`

## רישיון

פרויקט פרטי.

</div>
