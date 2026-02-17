# Frontend PRD: אימות והרשאות (Authentication & Authorization)

## סקירה כללית
מודול Auth מספק ממשק אימות מלא בעברית כולל הרשמה, התחברות, שחזור סיסמה, OAuth providers, ניהול פרופיל, וניהול חברי פרויקט עם תפקידים. המודול משתמש ב-Supabase Auth עם SSR cookies דרך Next.js middleware.

## דרישות פונקציונליות

### 1. עמוד התחברות (`/login`)
- **Email + Password Login**:
  - שדה אימייל (validation: email format)
  - שדה סיסמה (min 8 chars, show/hide toggle)
  - כפתור "התחבר"
  - קישור "שכחת סיסמה?" → דף שחזור
  - קישור "אין לך חשבון? הירשם" → דף הרשמה
- **OAuth Providers**:
  - כפתור "התחבר עם Google" (Google icon + text)
  - כפתור "התחבר עם GitHub" (GitHub icon + text)
  - Divider: "— או —"
- **Remember me**: checkbox לשמירת session ממושכת
- **Error States**: הודעות שגיאה בעברית (email לא נמצא, סיסמה שגויה, חשבון חסום)
- **Loading State**: כפתור disabled + spinner בזמן אימות
- **Redirect**: אחרי login מוצלח → redirect ל-dashboard או ל-URL המקורי

### 2. עמוד הרשמה (`/register`)
- **שדות**:
  - שם מלא (2-100 תווים)
  - אימייל (validation: format + uniqueness)
  - סיסמה (min 8, must include: letter + number + special char)
  - אימות סיסמה (חייב להתאים)
- **Password Strength Indicator**: מד חוזק (חלש / בינוני / חזק / מעולה)
- **Terms**: checkbox "אני מסכים לתנאי השימוש" (חובה)
- **OAuth**: אותם כפתורי Google/GitHub
- **Post-Registration**: הודעת "נשלח אליך אימייל אימות" + redirect ל-login

### 3. שחזור סיסמה (`/forgot-password`)
- שדה אימייל
- כפתור "שלח קישור לאיפוס"
- Success state: "אם האימייל קיים, נשלח קישור לאיפוס"
- **Reset Page** (`/reset-password?token=...`):
  - סיסמה חדשה + אימות
  - Password strength indicator
  - כפתור "עדכן סיסמה"
  - Redirect ל-login אחרי עדכון מוצלח

### 4. פרופיל משתמש (`/settings/profile`)
- **תמונת פרופיל**: upload/change avatar (Supabase Storage)
- **שם תצוגה**: editable
- **אימייל**: read-only (עם אפשרות שינוי + verification)
- **שפה**: selector (עברית כברירת מחדל, אנגלית עתידי)
- **Theme**: Light / Dark / System
- **שינוי סיסמה**: שדות current password + new password + confirm
- **מחיקת חשבון**: כפתור אדום + confirmation dialog

### 5. ניהול חברי פרויקט (`/projects/[projectId]/settings/members`)
- **רשימת חברים**: avatar, שם, אימייל, תפקיד (badge), תאריך הצטרפות
- **הזמנת חבר חדש**: 
  - שדה אימייל
  - בחירת תפקיד: Viewer / Editor / Admin
  - כפתור "שלח הזמנה"
- **שינוי תפקיד**: dropdown לשינוי role (רק admin/owner)
- **הסרת חבר**: כפתור X + confirmation (רק admin/owner)
- **העברת בעלות**: owner יכול להעביר ownership לחבר אחר
- **Pending Invitations**: רשימת הזמנות ממתינות עם אפשרות ביטול

### 6. תפקידים (Roles)
| תפקיד | צבע Badge | הרשאות |
|--------|-----------|--------|
| Viewer | אפור | צפייה בלבד |
| Editor | כחול | צפייה + יצירה + עריכה |
| Admin | סגול | הכל מלבד העברת בעלות |
| Owner | זהב | הכל כולל מחיקת פרויקט |

### 7. Auth Guards & Middleware
- **Protected Routes**: כל עמוד מלבד login/register/forgot-password
- **Role Guards**: components שמסתירים פעולות לפי role
- **Session Refresh**: אוטומטי דרך Supabase middleware
- **Logout**: ניקוי session + redirect ל-login

## קומפוננטות React

```
(auth)/
├── LoginPage
│   ├── LoginForm
│   │   ├── EmailInput (with validation)
│   │   ├── PasswordInput (with show/hide)
│   │   ├── RememberMeCheckbox
│   │   ├── LoginButton (with loading spinner)
│   │   └── ForgotPasswordLink
│   ├── OAuthDivider ("— או —")
│   ├── OAuthButtons
│   │   ├── GoogleLoginButton
│   │   └── GitHubLoginButton
│   └── RegisterLink
├── RegisterPage
│   ├── RegisterForm
│   │   ├── FullNameInput
│   │   ├── EmailInput
│   │   ├── PasswordInput
│   │   ├── PasswordStrengthBar
│   │   ├── ConfirmPasswordInput
│   │   ├── TermsCheckbox
│   │   └── RegisterButton
│   ├── OAuthButtons
│   └── LoginLink
├── ForgotPasswordPage
│   ├── ForgotPasswordForm
│   └── SuccessMessage
└── ResetPasswordPage
    ├── ResetPasswordForm
    └── SuccessRedirect

settings/
├── ProfilePage
│   ├── AvatarUpload (drag & drop / click)
│   ├── DisplayNameInput
│   ├── EmailDisplay (read-only)
│   ├── LanguageSelect
│   ├── ThemeToggle (Light/Dark/System)
│   ├── ChangePasswordSection
│   │   ├── CurrentPasswordInput
│   │   ├── NewPasswordInput
│   │   ├── PasswordStrengthBar
│   │   └── ConfirmPasswordInput
│   └── DangerZone
│       └── DeleteAccountButton + ConfirmDialog
└── MembersPage
    ├── MembersHeader (count + "הזמן חבר" button)
    ├── InviteMemberModal
    │   ├── EmailInput
    │   ├── RoleSelect (Viewer/Editor/Admin)
    │   └── InviteButton
    ├── MembersList
    │   └── MemberRow[]
    │       ├── MemberAvatar
    │       ├── MemberInfo (name, email)
    │       ├── RoleBadge (clickable dropdown for admin/owner)
    │       └── RemoveButton (admin/owner only)
    ├── PendingInvitations
    │   └── InvitationRow[] (email, role, sent date, cancel button)
    └── TransferOwnershipSection (owner only)

shared/
├── AuthGuard (wrapper component)
├── RoleGuard ({ requiredRole: 'editor' | 'admin' | 'owner', children })
├── useAuth() hook → { user, isLoading, isAuthenticated, login, logout, ... }
├── useProjectRole() hook → { role, canEdit, canAdmin, isOwner }
└── AuthProvider (context provider wrapping Supabase)
```

## State Management (Zustand)

```typescript
interface AuthStore {
  // User state
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Project role (set per project context)
  currentProjectRole: ProjectRole | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  loginWithOAuth: (provider: 'google' | 'github') => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  updateProfile: (data: UpdateProfileInput) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string>;
  deleteAccount: () => Promise<void>;
  
  // Session
  refreshSession: () => Promise<void>;
  checkAuth: () => Promise<void>;
  
  // Project members
  fetchProjectRole: (projectId: string) => Promise<void>;
}
```

## RTL / i18n
- כל הטקסטים מ-`auth.json` + `errors.json`
- Forms: labels מימין, inputs משמאל (RTL natural)
- Password strength bar: כיוון מימין לשמאל
- OAuth buttons: icon מימין, text משמאל
- Error messages: `text-start` (ימין ב-RTL)

## Accessibility
- Form labels: `htmlFor` מקושר לכל input
- Error messages: `aria-describedby` על inputs עם שגיאות
- Password visibility toggle: `aria-label="הצג/הסתר סיסמה"`
- Focus management: focus על שדה ראשון בטעינה, focus על שגיאה ראשונה
- OAuth buttons: `aria-label` מלא ("התחבר באמצעות Google")
- Role badges: `role="status"` + `aria-label`

## Security (Frontend)
- **CSRF**: Supabase handles via cookies
- **XSS**: React auto-escaping + no `dangerouslySetInnerHTML`
- **Password**: לא נשמר ב-state לאחר submit, cleared on unmount
- **Token**: לא חשוף ב-URL (query params) מלבד reset password flow
- **Rate limiting UI**: disable buttons + countdown after 5 failed attempts

## Performance
- Login/Register pages: static generation (no SSR needed)
- Auth check: middleware-level (Edge Runtime)
- Avatar upload: client-side resize to max 256x256 before upload
- Lazy load: ProfilePage, MembersPage (not needed at boot)

## קריטריוני הצלחה
- [ ] Login flow < 3 שניות (כולל redirect)
- [ ] OAuth login ב-click אחד + redirect
- [ ] הודעות שגיאה ברורות בעברית
- [ ] Password strength indicator מדויק ומעודכן בזמן אמת
- [ ] Profile update ללא refresh
- [ ] ניהול חברים חלק עם role-based UI
- [ ] 0 חשיפה של tokens/passwords ב-client
- [ ] כל form שדות accessible + keyboard navigable
