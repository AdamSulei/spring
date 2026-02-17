# Backend PRD: ניהול פיצ'רים (Feature Management)

## סקירה כללית
שכבת Backend לניהול פיצ'רים מספקת API Routes ב-Next.js 14 App Router, שכבת שירות עם ולידציה ולוגיקה עסקית, ואינטגרציה עם Prisma ORM ו-Supabase. כוללת חישוב progress אוטומטי, soft delete, ותמיכה ב-pagination.

## API Endpoints

### 1. רשימת פיצ'רים
```
GET /api/projects/:projectId/features
```
**Query Parameters:**
| פרמטר | סוג | ברירת מחדל | תיאור |
|--------|------|------------|--------|
| status | string | - | סינון לפי סטטוס (comma-separated) |
| priority | string | - | סינון לפי עדיפות |
| tags | string | - | סינון לפי תגיות (comma-separated) |
| search | string | - | חיפוש בשם ותיאור |
| sort | string | created_at | שדה מיון |
| order | string | desc | כיוון מיון (asc/desc) |
| page | number | 1 | מספר עמוד |
| limit | number | 20 | פריטים בעמוד (max 100) |
| include | string | - | כולל counts: "tasks,prds" |

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "מיינדמפים לפרויקט",
      "description": "...",
      "status": "planning",
      "priority": "high",
      "progress": 35,
      "tags": ["core", "ui"],
      "estimatedEffort": "2w",
      "orderIndex": 0,
      "createdBy": "uuid",
      "createdAt": "2026-02-15T...",
      "updatedAt": "2026-02-16T...",
      "_count": { "tasks": 12, "prds": 3 }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 7,
    "totalPages": 1
  }
}
```

### 2. יצירת פיצ'ר
```
POST /api/projects/:projectId/features
```
**Request Body:**
```json
{
  "title": "שם הפיצ'ר",
  "description": "תיאור מפורט",
  "priority": "high",
  "tags": ["core"],
  "estimatedEffort": "1w"
}
```
**Response:** `201 Created` עם הפיצ'ר שנוצר

### 3. פיצ'ר בודד
```
GET /api/projects/:projectId/features/:featureId
```
**Query Parameters:**
| פרמטר | סוג | תיאור |
|--------|------|--------|
| include | string | "tasks,prds,activity" |

**Response:** פיצ'ר מלא עם אובייקטים מקושרים

### 4. עדכון פיצ'ר
```
PATCH /api/projects/:projectId/features/:featureId
```
**Request Body:** (כל השדות אופציונליים)
```json
{
  "title": "שם מעודכן",
  "description": "תיאור מעודכן",
  "status": "in_progress",
  "priority": "urgent",
  "tags": ["core", "v1"],
  "estimatedEffort": "2w",
  "progress": 50
}
```
**Response:** `200 OK` עם הפיצ'ר המעודכן

### 5. ארכיון/מחיקת פיצ'ר
```
DELETE /api/projects/:projectId/features/:featureId
```
**Behavior:**
- Soft delete: מעדכן `status` ל-"archived"
- משימות מקושרות: `feature_id` → NULL (לא נמחקות)
- PRDs מקושרים: `feature_id` → NULL (לא נמחקים)

**Response:** `200 OK` `{ "message": "Feature archived" }`

### 6. משימות מקושרות
```
GET /api/projects/:projectId/features/:featureId/tasks
```
**Response:** רשימת משימות עם `feature_id` תואם

### 7. PRDs מקושרים
```
GET /api/projects/:projectId/features/:featureId/prds
```
**Response:** רשימת PRDs עם `feature_id` תואם

### 8. עדכון סדר פיצ'רים
```
POST /api/projects/:projectId/features/reorder
```
**Request Body:**
```json
{
  "orderedIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

## Validation (Zod Schemas)

```typescript
import { z } from 'zod';

export const createFeatureSchema = z.object({
  title: z.string().min(1, 'שם פיצ׳ר הוא שדה חובה').max(200),
  description: z.string().max(2000).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  tags: z.array(z.string().max(50)).max(10).default([]),
  estimatedEffort: z.string().max(20).optional(),
});

export const updateFeatureSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(['planning', 'in_progress', 'completed', 'archived']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  tags: z.array(z.string().max(50)).max(10).optional(),
  estimatedEffort: z.string().max(20).optional(),
  progress: z.number().min(0).max(100).optional(),
});

export const featureQuerySchema = z.object({
  status: z.string().optional(),
  priority: z.string().optional(),
  tags: z.string().optional(),
  search: z.string().max(200).optional(),
  sort: z.enum(['name', 'created_at', 'updated_at', 'priority', 'progress']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  include: z.string().optional(),
});
```

## Service Layer

### FeatureService

```typescript
class FeatureService {
  // CRUD
  async list(projectId: string, query: FeatureQuery): Promise<PaginatedResult<Feature>>;
  async getById(projectId: string, featureId: string, include?: string[]): Promise<Feature>;
  async create(projectId: string, userId: string, data: CreateFeatureInput): Promise<Feature>;
  async update(projectId: string, featureId: string, data: UpdateFeatureInput): Promise<Feature>;
  async archive(projectId: string, featureId: string): Promise<void>;
  async reorder(projectId: string, orderedIds: string[]): Promise<void>;

  // Progress
  async recalculateProgress(featureId: string): Promise<number>;
  
  // Linked entities
  async getFeatureTasks(projectId: string, featureId: string): Promise<Task[]>;
  async getFeaturePRDs(projectId: string, featureId: string): Promise<PRD[]>;
}
```

### חישוב Progress אוטומטי

```typescript
async recalculateProgress(featureId: string): Promise<number> {
  const tasks = await prisma.task.findMany({
    where: { featureId },
    select: { status: true },
  });
  
  if (tasks.length === 0) return 0;
  
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const progress = Math.round((doneTasks / tasks.length) * 100);
  
  await prisma.feature.update({
    where: { id: featureId },
    data: { progress },
  });
  
  return progress;
}
```

**Trigger:** כל שינוי סטטוס של משימה מפעיל `recalculateProgress` לפיצ'ר המקושר.

## Business Rules

1. **יצירה**: פיצ'ר חדש מתחיל ב-`status: 'planning'`, `progress: 0`
2. **שינוי סטטוס ל-completed**: רק אם `progress >= 80%` (עם אפשרות override ע"י admin)
3. **ארכיון**: soft delete — `status → 'archived'`, משימות ו-PRDs מנותקים (`feature_id → NULL`)
4. **מחיקה קשה**: לא זמינה דרך API (רק DB admin)
5. **Reorder**: עדכון `order_index` בטרנזקציה
6. **Audit Trail**: כל שינוי נרשם ב-activity log (feature_id, field, old_value, new_value, user_id, timestamp)

## Authorization (Middleware)

```typescript
// middleware pattern
async function authorizeFeatureAccess(req, projectId, action) {
  const user = await getAuthUser(req);
  const member = await getProjectMember(projectId, user.id);
  
  switch (action) {
    case 'read': return member.role !== null; // any member
    case 'create':
    case 'update': return ['editor', 'admin', 'owner'].includes(member.role);
    case 'delete': return ['admin', 'owner'].includes(member.role);
  }
}
```

## Error Handling

| קוד | מצב | תגובה |
|-----|------|--------|
| 400 | ולידציה נכשלה | `{ error: "Validation failed", details: [...] }` |
| 401 | לא מאומת | `{ error: "Unauthorized" }` |
| 403 | אין הרשאה | `{ error: "Forbidden" }` |
| 404 | פיצ'ר לא נמצא | `{ error: "Feature not found" }` |
| 409 | התנגשות (duplicate name) | `{ error: "Feature name already exists" }` |
| 500 | שגיאת שרת | `{ error: "Internal server error" }` |

## Performance

- **Pagination**: cursor-based לרשימות גדולות (fallback: offset-based)
- **Counts**: `_count` aggregation בשאילתה בודדת (לא N+1)
- **Caching**: ISR לעמודי features, revalidation on mutation
- **Batch Operations**: reorder בטרנזקציה בודדת

## קריטריוני הצלחה
- [ ] כל ה-API endpoints מחזירים תגובה תוך < 200ms
- [ ] חישוב progress אוטומטי מדויק ב-100% מהמקרים
- [ ] ולידציית Zod חוסמת כל input לא תקין
- [ ] Authorization נאכף על כל endpoint
- [ ] Soft delete שומר על שלמות הנתונים
- [ ] Audit trail מלא לכל שינוי
