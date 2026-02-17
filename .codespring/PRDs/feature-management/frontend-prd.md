# Frontend PRD: ניהול פיצ'רים (Feature Management)

## סקירה כללית
מודול ניהול פיצ'רים מספק ממשק מרכזי לצפייה, יצירה, עריכה ומעקב אחר כל הפיצ'רים בפרויקט. המודול כולל עמוד רשימה ראשי, עמוד פיצ'ר בודד עם טאבים, ומנגנון חישוב התקדמות אוטומטי.

## דרישות פונקציונליות

### 1. עמוד פיצ'רים ראשי (`/projects/[projectId]/features`)
- תצוגת רשימה (List View) ותצוגת כרטיסים (Grid View) עם מתג מעבר
- כל פיצ'ר מציג: שם, תיאור קצר (truncated ל-120 תווים), סטטוס badge, עדיפות indicator, progress bar, מספר משימות מקושרות, מספר PRDs מקושרים
- כפתור "פיצ'ר חדש" → פותח CreateFeatureModal
- סינון לפי: סטטוס, עדיפות, תגיות
- מיון לפי: שם, תאריך יצירה, תאריך עדכון, עדיפות, התקדמות
- חיפוש טקסט חופשי בשם ותיאור
- Empty state עם הנחיה ליצירת פיצ'ר ראשון

### 2. סטטוסים וצבעים
| סטטוס | צבע Badge | אייקון |
|--------|-----------|--------|
| Planning | כחול (`blue-500`) | 📋 ClipboardList |
| In Progress | כתום (`amber-500`) | 🔄 RefreshCw |
| Completed | ירוק (`green-500`) | ✅ CheckCircle |
| Archived | אפור (`gray-400`) | 📦 Archive |

### 3. יצירת פיצ'ר חדש (CreateFeatureModal)
שדות:
- **שם** (חובה): input, 1-200 תווים
- **תיאור**: textarea, עד 2000 תווים
- **עדיפות**: select — Low / Medium / High / Urgent
- **תגיות**: tag input עם autocomplete מתגיות קיימות
- **הערכת מאמץ**: input — e.g. "2d", "1w", "40h"
- ולידציה בצד לקוח (Zod) לפני שליחה

### 4. עמוד פיצ'ר בודד (`/projects/[projectId]/features/[featureId]`)
- **Header**: שם הפיצ'ר (editable inline), סטטוס badge (clickable לשינוי), כפתורי פעולה (עריכה, ארכיון, מחיקה)
- **Progress Bar**: חישוב אוטומטי לפי משימות מקושרות, עם אחוז מספרי
- **טאבים**:
  - **סקירה (Overview)**: תיאור מלא, מטא-דאטה (עדיפות, תגיות, הערכת מאמץ, תאריכי יצירה/עדכון, יוצר)
  - **משימות (Tasks)**: רשימת משימות מקושרות מסוננת מהקנבן, עם מיון לפי סטטוס ועדיפות, כפתור "הוסף משימה" שיוצר משימה עם feature_id מוגדר
  - **מסמכי PRD**: רשימת PRDs מקושרים (Frontend/Backend/Database), כפתור "צור PRD" שמעביר ל-wizard עם פיצ'ר נבחר מראש
  - **היסטוריה (Activity)**: לוג שינויים כרונולוגי — שינויי סטטוס, עדכוני שדות, משימות שנוספו/הושלמו

### 5. עריכת פיצ'ר (FeatureEditSidebar)
- Sidebar שנפתח מצד שמאל (RTL) עם כל השדות
- שמירה אוטומטית (debounced 500ms) או כפתור "שמור"
- ולידציה בזמן אמת

## קומפוננטות React

```
FeaturesPage
├── FeaturesHeader
│   ├── PageTitle ("פיצ'רים")
│   ├── CreateFeatureButton
│   ├── ViewToggle (grid / list)
│   ├── FilterBar
│   │   ├── StatusFilter (multi-select)
│   │   ├── PriorityFilter (multi-select)
│   │   └── TagFilter (multi-select)
│   ├── SortSelect
│   └── SearchInput
├── FeaturesGrid / FeaturesList
│   └── FeatureCard[]
│       ├── FeatureCardHeader (title + priority dot)
│       ├── FeatureCardBody (description truncated)
│       ├── StatusBadge
│       ├── ProgressBar
│       ├── TagChips (max 3 + "+N")
│       └── LinkedCounts (tasks: 5, PRDs: 2)
├── CreateFeatureModal
│   ├── FeatureNameInput
│   ├── FeatureDescriptionTextarea
│   ├── PrioritySelect
│   ├── TagsInput
│   ├── EffortEstimateInput
│   └── SubmitButton
└── EmptyState (if no features)

FeatureDetailPage
├── FeatureDetailHeader
│   ├── BreadcrumbNav (פרויקט > פיצ'רים > [שם])
│   ├── InlineEditTitle
│   ├── StatusBadge (clickable dropdown)
│   ├── ProgressBar + Percentage
│   └── ActionButtons (edit, archive, delete)
├── FeatureTabs (Radix Tabs)
│   ├── OverviewTab
│   │   ├── DescriptionBlock (markdown rendered)
│   │   ├── MetadataGrid (priority, effort, tags, created, updated)
│   │   └── QuickStats (total tasks, done tasks, PRDs count)
│   ├── TasksTab
│   │   ├── TaskListHeader (count + "הוסף משימה" button)
│   │   ├── TaskRow[] (title, status badge, priority, estimate, assignee)
│   │   └── EmptyTasksState
│   ├── PRDsTab
│   │   ├── PRDListHeader (count + "צור PRD" button)
│   │   ├── PRDCard[] (name, type badge, status, updated_at)
│   │   └── EmptyPRDsState
│   └── ActivityTab
│       └── ActivityTimeline
│           └── ActivityItem[] (icon, description, timestamp, user)
└── FeatureEditSidebar (Radix Sheet)
    ├── TitleInput
    ├── DescriptionEditor
    ├── StatusSelect
    ├── PrioritySelect
    ├── TagsInput
    ├── EffortEstimateInput
    └── SaveButton / AutosaveIndicator
```

## State Management (Zustand)

```typescript
interface FeatureStore {
  // Data
  features: Feature[];
  selectedFeature: Feature | null;
  featureTasks: Task[];
  featurePRDs: PRD[];

  // UI State
  viewMode: 'grid' | 'list';
  filters: {
    status: FeatureStatus[];
    priority: Priority[];
    tags: string[];
    search: string;
  };
  sortBy: 'name' | 'created_at' | 'updated_at' | 'priority' | 'progress';
  sortOrder: 'asc' | 'desc';
  isCreateModalOpen: boolean;
  isEditSidebarOpen: boolean;

  // Actions
  fetchFeatures: (projectId: string) => Promise<void>;
  fetchFeature: (projectId: string, featureId: string) => Promise<void>;
  createFeature: (projectId: string, data: CreateFeatureInput) => Promise<void>;
  updateFeature: (projectId: string, featureId: string, data: UpdateFeatureInput) => Promise<void>;
  archiveFeature: (projectId: string, featureId: string) => Promise<void>;
  setFilter: (key: string, value: any) => void;
  setSort: (sortBy: string, order: string) => void;
  toggleViewMode: () => void;
}
```

## RTL / i18n Considerations
- כל הטקסטים מגיעים מ-`features.json` (react-i18next)
- כיוון Badge ו-Tags: `flex-row-reverse` (RTL auto)
- Progress bar: כיוון מילוי מימין לשמאל
- Sidebar נפתח מצד שמאל (start) ב-RTL
- תאריכים בפורמט עברי: `Intl.DateTimeFormat('he-IL')`

## Accessibility
- כל ה-Badges עם `role="status"` ו-`aria-label`
- FeatureCard: `role="article"`, focusable, Enter לפתיחה
- Tabs: `aria-selected`, keyboard navigation (arrows)
- Modal: focus trap, Escape לסגירה
- Progress bar: `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`

## Performance
- רשימת פיצ'רים: SSR initial + client-side updates
- Lazy loading של TasksTab ו-PRDsTab (React.lazy)
- Optimistic updates ביצירה ועדכון
- Debounced search (300ms)
- מטרה: טעינת עמוד רשימה < 1.5 שניות, עמוד פיצ'ר < 2 שניות

## קריטריוני הצלחה
- [ ] צפייה בכל הפיצ'רים עם סטטוס ו-progress בפחות מ-2 שניות
- [ ] יצירת פיצ'ר חדש ב-< 3 קליקים
- [ ] מעבר חלק בין פיצ'ר → משימות → PRDs
- [ ] Progress bar מתעדכן בזמן אמת כשמשלימים משימות
- [ ] חיפוש וסינון חלקים עם < 100ms תגובה
- [ ] תמיכה מלאה ב-RTL כולל כיוון progress bar ו-sidebar
