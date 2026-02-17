# תכנון משימות מלא — Code Spring (עברית)

## 📊 מיפוי משימות קיימות לפיצ'רים

### 🟢 בחירת סטאק התחלתי (7 משימות קיימות)
| # | משימה | עדיפות | הערכה |
|---|--------|--------|-------|
| 1 | אתחול פרויקט Next.js 14 עם TypeScript | high | 4h |
| 2 | Layout בסיסי ומיתוג 'Code Spring (עברית)' | medium | 4h |
| 3 | הגדרת סביבה Supabase + Postgres | high | 2h |
| 4 | חיבור Supabase + Prisma (שלב א') | medium | 1d |
| 5 | Prisma: התקנה והגדרת datasource | medium | 1h |
| 6 | דיפלוי ל-Vercel | medium | 2h |
| 7 | דיפלוי: הפעלת מיגרציות ב-Vercel | medium | 3h |

### 🟢 עברית מלאה (RTL) (2 משימות קיימות)
| # | משימה | עדיפות | הערכה |
|---|--------|--------|-------|
| 1 | הגדרת RTL מלאה | high | 3h |
| 2 | i18n לעברית כברירת מחדל | high | 3h |

### 🟢 מיינדמפים לפרויקט (8 משימות קיימות)
| # | משימה | עדיפות | הערכה |
|---|--------|--------|-------|
| 1 | עמוד מיינדמפים ראשוני | high | 1d |
| 2 | מיגרציית SQL: mindmaps/nodes/edges/tags | high | 3h |
| 3 | הוספת אינדקסים ו-constraints | high | 2h |
| 4 | Prisma: מודלים למיינדמפה | high | 4h |
| 5 | Prisma: seed script | medium | 2h |
| 6 | API Routes: CRUD למיינדמפים | high | 1d |
| 7 | Service Layer: ולידציות וטרנזקציות | medium | 6h |
| 8 | בדיקות: Jest/Playwright למיינדמפ | medium | 1d |

### 🟢 ניהול משימות קנבן (2 משימות קיימות)
| # | משימה | עדיפות | הערכה |
|---|--------|--------|-------|
| 1 | עמוד קנבן למשימות | high | 1d |
| 2 | API Routes בסיסיים (CRUD למשימות) | medium | 6h |

### 🟡 חוצה פיצ'רים (1 משימה קיימת)
| # | משימה | עדיפות | הערכה |
|---|--------|--------|-------|
| 1 | בדיקות בסיס (Jest/RTL + Playwright) | low | 6h |

---

## 🆕 משימות חדשות נדרשות

### 🔴 ניהול פיצ'רים — 0 משימות קיימות! צריך ליצור:
| # | כותרת | תיאור | עדיפות | הערכה |
|---|--------|--------|--------|-------|
| 1 | **מיגרציית SQL: טבלת features + indexes** | יצירת/אימות טבלת features עם כל השדות (progress, tags, estimated_effort), אינדקסים על project_id/status/created_by | high | 2h |
| 2 | **Prisma: מודל Feature** | הגדרת מודל Feature ב-schema.prisma עם relations ל-Project, Task, PRD | high | 1h |
| 3 | **API Routes: CRUD לפיצ'רים** | GET /features (list+filter), POST (create), GET /:id, PATCH /:id, DELETE /:id (archive). כולל Zod validation | high | 6h |
| 4 | **API: שליפת משימות/PRDs לפיצ'ר** | GET /features/:id/tasks, GET /features/:id/prds — aggregate counts + filtered lists | medium | 3h |
| 5 | **Service: חישוב Progress אוטומטי** | progress = (done_tasks / total_tasks) * 100. Trigger כשמשימה משנה סטטוס | high | 3h |
| 6 | **Frontend: עמוד פיצ'רים ראשי** | FeaturesPage, FeaturesHeader (filters), FeaturesList/Grid, FeatureCard (status badge, progress bar, linked counts) | high | 1d |
| 7 | **Frontend: עמוד פיצ'ר בודד** | FeatureDetailPage עם Tabs: Overview, Tasks, PRDs, History. כולל edit sidebar | high | 1d |
| 8 | **Frontend: מודאל יצירת/עריכת פיצ'ר** | CreateFeatureModal + EditFeatureSidebar עם שדות: title, description, status, priority, tags, estimatedEffort | medium | 4h |
| 9 | **Zustand: featureStore** | State management לפיצ'רים: features[], filters, CRUD actions, optimistic updates | medium | 3h |
| 10 | **RLS Policies: טבלת features** | Enable RLS + policies ל-SELECT/INSERT/UPDATE/DELETE לפי project_members role | high | 2h |

**סה"כ: ~4.5 ימים**

---

### 🔴 יצירת PRD אוטומטית — 0 משימות קיימות! צריך ליצור:
| # | כותרת | תיאור | עדיפות | הערכה |
|---|--------|--------|--------|-------|
| 1 | **מיגרציית SQL: טבלאות prds + prd_versions + prd_templates** | יצירת 3 טבלאות עם indexes, constraints, triggers | high | 3h |
| 2 | **Prisma: מודלים PRD, PRDVersion, PRDTemplate** | מודלים + relations ב-schema.prisma | high | 2h |
| 3 | **API Routes: CRUD ל-PRDs** | GET (list+filter), POST, GET /:id (full content), PATCH, DELETE (soft). Zod validation | high | 6h |
| 4 | **API: ניהול גרסאות PRD** | GET /prds/:id/versions, POST /prds/:id/versions — version increment, content snapshot | high | 4h |
| 5 | **API: תבניות PRD** | GET /prds/templates, POST /prds/from-template — system + project templates | medium | 3h |
| 6 | **Seed: תבניות מערכתיות** | הכנסת 4 תבניות מובנות (Frontend, Backend, Database, General) כ-seed data | medium | 2h |
| 7 | **Frontend: עמוד PRDs ראשי** | PRDsPage, PRDHeader (filters), PRDList (grouped by feature), PRDCard (type badge, status) | high | 6h |
| 8 | **Frontend: מחולל PRD (Wizard)** | CreatePRDWizard: Step1 (select feature+type), Step2 (fill details), Step3 (preview+edit) | high | 1d |
| 9 | **Frontend: עורך PRD (Markdown Editor)** | SplitView (MarkdownEditor + MarkdownPreview), EditorToolbar, RTL support בעורך | high | 1.5d |
| 10 | **Frontend: Auto-save mechanism** | Auto-save כל 5 שניות, debounced, conflict detection, save indicator | medium | 4h |
| 11 | **Frontend: היסטוריית גרסאות** | VersionHistorySidebar, version diff view, restore version functionality | medium | 6h |
| 12 | **Frontend: ייצוא PRD** | Export to Markdown (download), PDF (html-to-pdf), HTML | low | 4h |
| 13 | **Zustand: prdStore** | State management: prds[], currentPRD, versions[], templates[], CRUD actions | medium | 3h |
| 14 | **RLS Policies: טבלאות PRD** | Enable RLS + policies על prds, prd_versions, prd_templates | high | 2h |

**סה"כ: ~7 ימים**

---

### 🔴 אימות והרשאות (Auth) — 0 משימות קיימות! צריך ליצור:
| # | כותרת | תיאור | עדיפות | הערכה |
|---|--------|--------|--------|-------|
| 1 | **הגדרת Supabase Auth** | הפעלת Auth בפרויקט Supabase, הגדרת email+password, Google OAuth, GitHub OAuth | high | 2h |
| 2 | **מיגרציית SQL: טבלאות profiles + project_members** | יצירת טבלאות עם FK ל-auth.users, indexes, constraints | high | 2h |
| 3 | **Prisma: מודלים Profile + ProjectMember** | מודלים + relations ב-schema.prisma | high | 1h |
| 4 | **API Routes: Auth endpoints** | POST /auth/signup, /signin, /signout, /forgot-password, /reset-password, GET /auth/session | high | 6h |
| 5 | **API Routes: ניהול פרופיל** | PATCH /users/:id/profile — displayName, avatarUrl, locale, theme | medium | 3h |
| 6 | **API Routes: ניהול חברי פרויקט** | GET /projects/:id/members, POST /invite, PATCH /:memberId (role), DELETE /:memberId | high | 6h |
| 7 | **Next.js Middleware: Auth Guard** | middleware.ts — בדיקת session, redirect לא מחוברים, protected routes | high | 3h |
| 8 | **Frontend: טופס הרשמה** | SignUpForm — email, password, confirm, OAuth buttons, validation, error messages | high | 4h |
| 9 | **Frontend: טופס התחברות** | SignInForm — email, password, OAuth, "שכחתי סיסמה" link | high | 3h |
| 10 | **Frontend: איפוס סיסמה** | ForgotPasswordForm + ResetPasswordForm | medium | 3h |
| 11 | **Frontend: AuthLayout** | Layout wrapper לדפי auth (centered card, logo, RTL) | medium | 2h |
| 12 | **Frontend: עמוד פרופיל** | UserProfileForm — display name, avatar upload (Supabase Storage), locale, theme | medium | 4h |
| 13 | **Frontend: ניהול חברי פרויקט** | ProjectMembersList, InviteMemberModal, RoleSelect — בהגדרות פרויקט | medium | 6h |
| 14 | **Zustand: authStore** | State: user, session, isLoading, signIn/signUp/signOut actions, onAuthStateChange listener | high | 3h |
| 15 | **RLS Policies: profiles + projects + project_members** | Enable RLS + full policy set לפי PRD | high | 3h |
| 16 | **Avatar Upload: Supabase Storage** | Bucket creation, upload/download, presigned URLs, size validation | low | 2h |

**סה"כ: ~6.5 ימים**

---

### 🟡 ניהול משימות קנבן — משימות נוספות חסרות:
| # | כותרת | תיאור | עדיפות | הערכה |
|---|--------|--------|--------|-------|
| 1 | **מיגרציית SQL: טבלת tasks + indexes** | אימות טבלת tasks, הוספת שדות חסרים (completed_at, deleted_at), indexes | high | 2h |
| 2 | **Prisma: מודל Task** | הגדרת מודל Task ב-schema.prisma עם relations ל-Project, Feature | high | 1h |
| 3 | **Frontend: TaskDetailsSidebar** | Sidebar/Modal לעריכת משימה: title, description, status, priority, feature, assignee, estimate, due date, tags | high | 6h |
| 4 | **Frontend: FilterBar + SearchBox** | סינון לפי feature, priority, assignee, tags. חיפוש טקסט חופשי | medium | 4h |
| 5 | **Frontend: List View** | מעבר בין Kanban view ל-Table/List view, ViewToggle component | medium | 4h |
| 6 | **API: Batch Reorder** | POST /tasks/reorder — עדכון position של כרטיסים בעמודה בטרנזקציה | medium | 3h |
| 7 | **Zustand: taskStore** | State: tasks[], filters, sortBy, viewMode, optimistic updates, drag state | medium | 3h |
| 8 | **RLS Policies: טבלת tasks** | Enable RLS + policies ל-SELECT/INSERT/UPDATE/DELETE | high | 2h |

**סה"כ: ~3 ימים**

---

### 🟡 עברית מלאה (RTL) — משימות נוספות חסרות:
| # | כותרת | תיאור | עדיפות | הערכה |
|---|--------|--------|--------|-------|
| 1 | **קובצי תרגום he/** | יצירת כל קובצי ה-JSON: common, kanban, features, mindmap, prd, auth, errors | medium | 4h |
| 2 | **טיפול בתוכן מעורב RTL/LTR** | Code blocks dir=ltr, URLs, phone numbers, user-generated content dir=auto | medium | 3h |
| 3 | **בדיקות RTL ויזואליות** | Playwright screenshots, visual regression, NVDA screen reader testing | low | 4h |

**סה"כ: ~1.5 ימים**

---

## 📈 סיכום כולל

| פיצ'ר | משימות קיימות | משימות חדשות | סה"כ | הערכה |
|--------|:------------:|:----------:|:----:|:-----:|
| בחירת סטאק התחלתי | 7 | 0 | 7 | ~2.5d |
| עברית מלאה (RTL) | 2 | 3 | 5 | ~2d |
| מיינדמפים לפרויקט | 8 | 0 | 8 | ~5d |
| ניהול משימות קנבן | 2 | 8 | 10 | ~4.5d |
| ניהול פיצ'רים | 0 | **10** | 10 | ~4.5d |
| יצירת PRD אוטומטית | 0 | **14** | 14 | ~7d |
| אימות והרשאות (Auth) | 0 | **16** | 16 | ~6.5d |
| חוצה פיצ'רים | 1 | 0 | 1 | ~0.75d |
| **סה"כ** | **20** | **51** | **71** | **~32.75 ימים** |

## 🎯 סדר ביצוע מומלץ (Sprint Plan)

### Sprint 0 — Foundation (5 ימים)
1. ✅ בחירת סטאק התחלתי (כל 7 המשימות)
2. ✅ עברית מלאה RTL (כל 5 המשימות)
3. ✅ בדיקות בסיס (חוצה פיצ'רים)

### Sprint 1 — Auth + DB (6.5 ימים)
1. 🔑 אימות והרשאות — כל 16 המשימות
2. 🗄️ מיגרציות DB של כל הטבלאות

### Sprint 2 — Core Features (9.5 ימים)
1. 📋 ניהול פיצ'רים — כל 10 המשימות
2. 📝 ניהול משימות קנבן — כל 10 המשימות

### Sprint 3 — Mindmap + PRD (12 ימים)
1. 🗺️ מיינדמפים לפרויקט — כל 8 המשימות
2. 📄 יצירת PRD אוטומטית — כל 14 המשימות

### Sprint 4 — Polish & Deploy
1. 🧪 בדיקות E2E מקיפות
2. 🚀 דיפלוי ל-Production
3. 📊 ביצועים ואופטימיזציה

---

> **הערה חשובה**: המשימות החדשות (51 משימות) צריכות להיווצר ב-CodeSpring Kanban Board דרך ממשק ה-UI, כיוון ש-API ה-MCP הנוכחי לא תומך ביצירת משימות חדשות ישירות. המסמך הזה משמש כ-backlog מפורט.
