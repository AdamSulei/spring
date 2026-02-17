# Backend PRD: יצירת PRD אוטומטית (Automatic PRD Generator)

## סקירה כללית
שכבת Backend למודול יצירת PRD מספקת API Routes ליצירה, עריכה, ניהול גרסאות, תבניות ויצוא של מסמכי PRD. כוללת auto-save, version snapshots, template engine, ואינטגרציה עם מודול הפיצ'רים.

## API Endpoints

### 1. רשימת PRDs
```
GET /api/projects/:projectId/prds
```
**Query Parameters:**
| פרמטר | סוג | ברירת מחדל | תיאור |
|--------|------|------------|--------|
| featureId | string | - | סינון לפי פיצ'ר |
| prdType | string | - | סינון לפי סוג (frontend,backend,database,general) |
| status | string | - | סינון לפי סטטוס (draft,review,approved,archived) |
| search | string | - | חיפוש בשם ותוכן |
| sort | string | updated_at | שדה מיון |
| order | string | desc | כיוון מיון |
| page | number | 1 | מספר עמוד |
| limit | number | 20 | פריטים בעמוד |
| groupBy | string | - | "feature" לקיבוץ לפי פיצ'ר |

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Frontend PRD: ניהול פיצ'רים",
      "prdType": "frontend",
      "status": "draft",
      "version": 3,
      "featureId": "uuid",
      "featureName": "ניהול פיצ'רים",
      "contentPreview": "סקירה כללית...",
      "createdBy": "uuid",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 15, "totalPages": 1 }
}
```

### 2. יצירת PRD
```
POST /api/projects/:projectId/prds
```
**Request Body:**
```json
{
  "name": "Frontend PRD: ניהול פיצ'רים",
  "prdType": "frontend",
  "featureId": "uuid (optional)",
  "content": "# Frontend PRD\n\n## סקירה...",
  "status": "draft"
}
```
**Response:** `201 Created` עם ה-PRD שנוצר

### 3. PRD בודד
```
GET /api/projects/:projectId/prds/:prdId
```
**Response:** PRD מלא כולל content

### 4. עדכון PRD (Auto-save / Manual save)
```
PATCH /api/projects/:projectId/prds/:prdId
```
**Request Body:**
```json
{
  "name": "שם מעודכן (optional)",
  "content": "תוכן Markdown מעודכן (optional)",
  "status": "review (optional)"
}
```
**Behavior:**
- עדכון `content` מעדכן `version` רק אם יש snapshot מפורש
- עדכון `updated_at` תמיד
- שינוי `status` נרשם ב-activity log

### 5. מחיקת PRD
```
DELETE /api/projects/:projectId/prds/:prdId
```
**Behavior:** Soft delete (status → 'archived')

### 6. ניהול גרסאות

#### רשימת גרסאות
```
GET /api/projects/:projectId/prds/:prdId/versions
```
**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "version": 3,
      "changeSummary": "הוספת סעיף performance",
      "createdBy": "uuid",
      "createdByName": "אלכס",
      "createdAt": "2026-02-16T..."
    }
  ]
}
```

#### יצירת snapshot (גרסה)
```
POST /api/projects/:projectId/prds/:prdId/versions
```
**Request Body:**
```json
{
  "changeSummary": "הוספת דרישות accessibility"
}
```
**Behavior:**
- שומר copy של ה-content הנוכחי
- מגדיל version counter ב-PRD
- שומר change_summary ו-user

#### צפייה בגרסה ספציפית
```
GET /api/projects/:projectId/prds/:prdId/versions/:versionId
```
**Response:** גרסה מלאה כולל content

#### שחזור גרסה
```
POST /api/projects/:projectId/prds/:prdId/versions/:versionId/restore
```
**Behavior:**
- יוצר snapshot חדש של המצב הנוכחי ("Before restore")
- מחליף content ב-PRD עם תוכן הגרסה הנבחרת
- מגדיל version counter

### 7. תבניות

#### רשימת תבניות
```
GET /api/projects/:projectId/prds/templates
```
**Query Parameters:** `prdType` — סינון לפי סוג

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Frontend PRD Template",
      "prdType": "frontend",
      "isSystem": true,
      "contentPreview": "# Frontend PRD..."
    }
  ]
}
```

#### יצירה מתבנית
```
POST /api/projects/:projectId/prds/from-template
```
**Request Body:**
```json
{
  "templateId": "uuid",
  "name": "Frontend PRD: ניהול פיצ'רים",
  "featureId": "uuid (optional)"
}
```
**Behavior:**
- מכפיל את תוכן התבנית ל-PRD חדש
- מחליף placeholders: `{{FEATURE_NAME}}`, `{{PROJECT_NAME}}`, `{{DATE}}`
- יוצר כ-draft

#### שמירת מסמך כתבנית
```
POST /api/projects/:projectId/prds/templates
```
**Request Body:**
```json
{
  "name": "Custom Backend Template",
  "prdType": "backend",
  "content": "# Backend PRD\n\n..."
}
```

### 8. יצוא

#### יצוא Markdown
```
GET /api/projects/:projectId/prds/:prdId/export?format=markdown
```
**Response:** `Content-Type: text/markdown`, `Content-Disposition: attachment`

#### יצוא HTML
```
GET /api/projects/:projectId/prds/:prdId/export?format=html
```
**Response:** Rendered HTML עם CSS styling מוטמע

#### יצוא PDF
```
GET /api/projects/:projectId/prds/:prdId/export?format=pdf
```
**Response:** PDF generated via Puppeteer / @react-pdf

## Validation (Zod Schemas)

```typescript
export const createPRDSchema = z.object({
  name: z.string().min(1, 'שם המסמך הוא שדה חובה').max(200),
  prdType: z.enum(['frontend', 'backend', 'database', 'general']),
  featureId: z.string().uuid().optional(),
  content: z.string().min(1).max(500000), // 500KB max
  status: z.enum(['draft', 'review', 'approved', 'archived']).default('draft'),
});

export const updatePRDSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  content: z.string().max(500000).optional(),
  status: z.enum(['draft', 'review', 'approved', 'archived']).optional(),
});

export const createVersionSchema = z.object({
  changeSummary: z.string().max(300).optional(),
});

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  prdType: z.enum(['frontend', 'backend', 'database', 'general']),
  content: z.string().min(1).max(500000),
});
```

## Service Layer

### PRDService

```typescript
class PRDService {
  // CRUD
  async list(projectId: string, query: PRDQuery): Promise<PaginatedResult<PRD>>;
  async getById(projectId: string, prdId: string): Promise<PRD>;
  async create(projectId: string, userId: string, data: CreatePRDInput): Promise<PRD>;
  async update(projectId: string, prdId: string, data: UpdatePRDInput): Promise<PRD>;
  async archive(projectId: string, prdId: string): Promise<void>;
  
  // Versions
  async listVersions(prdId: string): Promise<PRDVersion[]>;
  async getVersion(prdId: string, versionId: string): Promise<PRDVersion>;
  async createVersion(prdId: string, userId: string, summary?: string): Promise<PRDVersion>;
  async restoreVersion(prdId: string, versionId: string, userId: string): Promise<PRD>;
  
  // Templates
  async listTemplates(projectId: string, prdType?: string): Promise<PRDTemplate[]>;
  async createFromTemplate(projectId: string, userId: string, data: CreateFromTemplateInput): Promise<PRD>;
  async saveAsTemplate(projectId: string, userId: string, data: CreateTemplateInput): Promise<PRDTemplate>;
  
  // Export
  async exportMarkdown(prdId: string): Promise<string>;
  async exportHTML(prdId: string): Promise<string>;
  async exportPDF(prdId: string): Promise<Buffer>;
}
```

## Business Rules

1. **Auto-save**: שמירת content לא יוצרת version חדש — רק snapshot מפורש
2. **Version numbering**: sequential per PRD, starts at 1
3. **Restore**: תמיד יוצר backup snapshot לפני שחזור
4. **Template placeholders**: `{{FEATURE_NAME}}`, `{{PROJECT_NAME}}`, `{{DATE}}`, `{{AUTHOR}}`
5. **Status transitions**: Draft → Review → Approved (back to Draft possible from any)
6. **Archive**: PRD ב-status approved לא ניתן לארכיון ישירות (צריך להחזיר ל-draft קודם)
7. **Content size limit**: 500KB max per PRD
8. **Version retention**: עד 100 גרסאות per PRD (ישנות נמחקות)

## Built-in System Templates

### Frontend PRD Template
```markdown
# Frontend PRD: {{FEATURE_NAME}}

## סקירה כללית
[תיאור כללי של הפיצ'ר מצד הלקוח]

## דרישות פונקציונליות
### 1. [דרישה ראשית]
### 2. [דרישה משנית]

## User Stories
- כמשתמש, אני רוצה...
- כמנהל, אני רוצה...

## קומפוננטות React
```
[Component tree]
```

## State Management (Zustand)
[Store definition]

## RTL / i18n
[RTL considerations]

## Accessibility
[A11y requirements]

## Performance
[Performance targets]

## קריטריוני הצלחה
- [ ] [קריטריון 1]
- [ ] [קריטריון 2]
```

### (תבניות דומות ל-Backend, Database, General)

## Authorization
- **Read**: כל חברי הפרויקט
- **Create/Update**: editor, admin, owner
- **Delete/Archive**: admin, owner
- **Templates**: system templates — read-only; custom templates — CRUD לפי project role

## Error Handling
| קוד | מצב | תגובה |
|-----|------|--------|
| 400 | ולידציה / content too large | `{ error: "...", details: [...] }` |
| 401 | לא מאומת | `{ error: "Unauthorized" }` |
| 403 | אין הרשאה | `{ error: "Forbidden" }` |
| 404 | PRD/Version/Template לא נמצא | `{ error: "Not found" }` |
| 409 | status transition לא חוקי | `{ error: "Invalid status transition" }` |
| 413 | content גדול מדי | `{ error: "Content too large (max 500KB)" }` |

## קריטריוני הצלחה
- [ ] Auto-save endpoint מגיב ב-< 100ms
- [ ] יצירה מתבנית כולל placeholder replacement ב-< 200ms
- [ ] Version snapshot ב-< 150ms
- [ ] Diff בין גרסאות ב-< 500ms (server-side)
- [ ] PDF export ב-< 5 שניות
- [ ] Template CRUD ב-< 100ms
- [ ] כל ה-endpoints עם ולידציית Zod ו-Authorization
