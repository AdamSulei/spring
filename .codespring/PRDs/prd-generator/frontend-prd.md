# Frontend PRD: יצירת PRD אוטומטית (Automatic PRD Generator)

## סקירה כללית
מודול יצירת PRD אוטומטית מאפשר יצירה, עריכה וניהול של מסמכי דרישות מוצר (Product Requirements Documents) בעברית. המודול כולל wizard ליצירה, עורך Markdown מתקדם, מערכת תבניות, ניהול גרסאות, ויצוא בפורמטים שונים.

## דרישות פונקציונליות

### 1. עמוד PRDs ראשי (`/projects/[projectId]/prds`)
- רשימת כל מסמכי ה-PRD בפרויקט
- קיבוץ לפי פיצ'ר (grouped by feature) עם אפשרות למצב שטוח (flat)
- כל PRD מציג: שם, סוג (badge צבעוני), סטטוס, פיצ'ר מקושר, תאריך עדכון אחרון, מספר גרסה
- סינון לפי: סוג PRD (Frontend/Backend/Database/General), סטטוס (Draft/Review/Approved/Archived), פיצ'ר
- מיון לפי: שם, תאריך יצירה, תאריך עדכון, סטטוס
- חיפוש טקסט חופשי בשם ותוכן
- כפתור "צור PRD חדש" → מפעיל wizard

### 2. סוגי PRD וצבעים
| סוג | צבע Badge | אייקון |
|------|-----------|--------|
| Frontend | סגול (`violet-500`) | 🖥️ Monitor |
| Backend | כחול (`blue-500`) | ⚙️ Settings |
| Database | ירוק (`emerald-500`) | 🗄️ Database |
| General | אפור (`slate-500`) | 📄 FileText |

### 3. סטטוסי PRD
| סטטוס | צבע | משמעות |
|--------|------|--------|
| Draft | צהוב (`amber-500`) | טיוטה בעבודה |
| Review | כחול (`blue-500`) | בביקורת |
| Approved | ירוק (`green-500`) | מאושר |
| Archived | אפור (`gray-400`) | בארכיון |

### 4. Wizard ליצירת PRD (CreatePRDWizard)
**שלב 1 — בחירת הגדרות:**
- בחירת פיצ'ר מקושר (dropdown מרשימת פיצ'רים)
- בחירת סוג PRD (Frontend / Backend / Database / General)
- שם המסמך (auto-generated: `[Type] PRD: [Feature Name]`)

**שלב 2 — בחירת תבנית:**
- רשימת תבניות מובנות (System Templates) לפי סוג ה-PRD
- תבניות מותאמות אישית (Custom Templates) אם קיימות
- תצוגה מקדימה של התבנית

**שלב 3 — עריכה ושמירה:**
- Markdown editor עם תוכן התבנית מוכן
- אפשרות לערוך לפני שמירה
- כפתור "שמור כטיוטה" ו"שמור ופרסם"

### 5. עורך PRD (`/projects/[projectId]/prds/[prdId]`)
- **Split View**: חלוקה מקבילה — עריכה (שמאל ב-RTL) | תצוגה מקדימה (ימין ב-RTL)
- **Toolbar עורך**:
  - כותרות (H1-H4)
  - Bold / Italic / Strikethrough
  - רשימות (numbered, bullets, checkboxes)
  - טבלאות (insert table)
  - בלוק קוד (code block with language)
  - קישורים ותמונות
  - ציטוט (blockquote)
  - קו מפריד (horizontal rule)
- **Auto-save**: שמירה אוטומטית כל 5 שניות (debounced)
- **Indicator**: מצב שמירה — "נשמר", "שומר...", "שינויים לא שמורים"
- **Undo/Redo**: Ctrl+Z / Ctrl+Shift+Z (עם היסטוריה עד 100 פעולות)

### 6. ניהול גרסאות (Version History)
- Sidebar עם רשימת גרסאות (version number, timestamp, user, change summary)
- לחיצה על גרסה → תצוגה מקדימה
- **Diff View**: השוואה ויזואלית בין גרסה נוכחית לנבחרת (added/removed highlighting)
- כפתור "שחזר גרסה" → מחליף את התוכן הנוכחי
- יצירת snapshot ידנית (עם תיאור שינוי)

### 7. תבניות (Templates)
- **תבניות מובנות**:
  - Frontend PRD: Overview → Requirements → User Stories → Components → State → API → i18n → A11y → Performance → Success Criteria
  - Backend PRD: Overview → Requirements → API Endpoints → Data Model → Validation → Business Rules → Auth → Error Handling → Performance → Success Criteria
  - Database PRD: Overview → Requirements → Tables → Indexes → Constraints → Triggers → RLS → Migration → Query Optimization → Success Criteria
  - General PRD: Overview → Goals → Requirements → User Stories → Technical Notes → Success Criteria
- **תבניות מותאמות**: שמירת מסמך קיים כתבנית, ניהול תבניות בפרויקט

### 8. יצוא (Export)
- **Markdown**: הורדת קובץ `.md`
- **HTML**: render עם CSS styling
- **PDF**: generate via headless browser או library
- כפתורי יצוא בתפריט dropdown

## קומפוננטות React

```
PRDsPage
├── PRDHeader
│   ├── PageTitle ("מסמכי PRD")
│   ├── CreatePRDButton → CreatePRDWizard
│   ├── FilterBar (type, status, feature)
│   ├── SortSelect
│   ├── SearchInput
│   └── ViewToggle (grouped / flat)
├── PRDGroupedList
│   └── FeatureGroup[]
│       ├── FeatureGroupHeader (feature name + count)
│       └── PRDCard[] (name, type badge, status badge, updated_at, version)
├── PRDFlatList
│   └── PRDRow[] (same data as card, table format)
├── CreatePRDWizard (Radix Dialog, multi-step)
│   ├── StepIndicator (1/2/3)
│   ├── Step1_Settings
│   │   ├── FeatureSelect (Radix Select)
│   │   ├── PRDTypeSelect (radio group with icons)
│   │   └── NameInput (auto-filled)
│   ├── Step2_Template
│   │   ├── TemplateList (system + custom)
│   │   └── TemplatePreview
│   └── Step3_EditAndSave
│       ├── QuickEditor (simplified markdown)
│       └── ActionButtons (save draft / save & publish)
└── EmptyState

PRDEditorPage
├── EditorHeader
│   ├── BreadcrumbNav (פרויקט > PRDs > [שם])
│   ├── PRDTitle (inline editable)
│   ├── StatusBadge (clickable → change status)
│   ├── TypeBadge
│   ├── SaveIndicator ("נשמר ✓" / "שומר..." / "שינויים לא שמורים")
│   ├── VersionDropdown → VersionHistory
│   └── ExportMenu (Markdown / HTML / PDF)
├── EditorToolbar
│   ├── HeadingButtons (H1-H4)
│   ├── FormatButtons (Bold, Italic, Strike)
│   ├── ListButtons (ordered, unordered, checklist)
│   ├── InsertButtons (table, code, link, image, quote, hr)
│   └── ViewModeToggle (split / editor-only / preview-only)
├── EditorContent
│   ├── MarkdownEditor (textarea with syntax highlighting)
│   └── MarkdownPreview (rendered HTML)
├── VersionHistorySidebar (Radix Sheet)
│   ├── VersionList
│   │   └── VersionItem[] (number, date, user, summary)
│   ├── VersionPreview
│   ├── DiffView (side-by-side or unified)
│   └── RestoreButton
└── PRDMetadataSidebar
    ├── StatusSelect
    ├── TypeBadge (read-only)
    ├── LinkedFeature (link to feature)
    ├── VersionNumber
    ├── CreatedAt / UpdatedAt
    └── CreatedBy
```

## State Management (Zustand)

```typescript
interface PRDStore {
  // List state
  prds: PRD[];
  filters: { type: string[]; status: string[]; featureId: string; search: string };
  sortBy: string;
  viewMode: 'grouped' | 'flat';

  // Editor state
  currentPRD: PRD | null;
  editorContent: string;
  savedContent: string;
  isDirty: boolean;
  isSaving: boolean;
  lastSavedAt: Date | null;
  
  // Version state
  versions: PRDVersion[];
  selectedVersion: PRDVersion | null;
  isVersionSidebarOpen: boolean;
  
  // Wizard state
  wizardStep: 1 | 2 | 3;
  wizardData: { featureId: string; prdType: string; name: string; templateId: string };

  // Actions
  fetchPRDs: (projectId: string) => Promise<void>;
  fetchPRD: (projectId: string, prdId: string) => Promise<void>;
  createPRD: (projectId: string, data: CreatePRDInput) => Promise<void>;
  updateContent: (content: string) => void;
  saveContent: () => Promise<void>;
  autoSave: () => void; // debounced 5s
  fetchVersions: (prdId: string) => Promise<void>;
  createVersion: (summary: string) => Promise<void>;
  restoreVersion: (versionId: string) => Promise<void>;
}
```

## RTL / i18n Considerations
- Split View: editor בצד ימין (start), preview בצד שמאל (end) ב-RTL
- Toolbar: סדר כפתורים RTL-aware (ימין לשמאל)
- Markdown content: `dir="auto"` לתמיכה בתוכן מעורב (עברית + קוד)
- Code blocks: `dir="ltr"` + `text-left` תמיד
- Tables: `dir="rtl"` לתוכן עברי, `dir="ltr"` לתוכן טכני
- כל הטקסטים מ-`prd.json` (react-i18next)

## Accessibility
- Toolbar buttons: `aria-label` לכל כפתור, `role="toolbar"`
- Editor: `role="textbox"`, `aria-multiline="true"`, `aria-label="עורך Markdown"`
- Version list: `role="listbox"`, `aria-selected` על גרסה נבחרת
- Save indicator: `role="status"`, `aria-live="polite"`
- Keyboard shortcuts: tooltips עם shortcut מוצג

## Performance
- Editor: CodeMirror / Monaco editor עם lazy loading (~200KB)
- Preview: markdown-it rendering עם debounce (200ms)
- Auto-save: debounced (5s) — שומר רק אם `isDirty`
- Version list: loaded on demand (לא עם הטעינה הראשונית)
- Large documents: virtualized preview rendering
- מטרה: editor responsive עד מסמכים של 50KB

## קריטריוני הצלחה
- [ ] יצירת PRD מתבנית ב-< 30 שניות
- [ ] Auto-save ללא אובדן נתונים (0 data loss)
- [ ] Split view responsive ב-< 200ms לשינוי תוכן
- [ ] ניווט בין גרסאות עם diff ויזואלי תוך < 1 שנייה
- [ ] יצוא PDF/Markdown תוך < 3 שניות
- [ ] קישור חלק בין PRD → פיצ'ר → משימות
- [ ] תמיכה מלאה ב-RTL כולל כיוון editor ו-toolbar
