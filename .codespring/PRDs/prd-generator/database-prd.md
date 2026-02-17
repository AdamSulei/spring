# Database PRD: יצירת PRD אוטומטית (Automatic PRD Generator)

## סקירה כללית
סכמת מסד הנתונים למודול PRD מגדירה טבלאות ל-PRDs, גרסאות PRD, תבניות, אינדקסים, triggers, ו-RLS policies. הסכמה תומכת ב-versioning, auto-save, template engine, וחיפוש full-text.

## טבלאות

### 1. prds — מסמכי PRD

```sql
CREATE TABLE prds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  feature_id UUID REFERENCES features(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  prd_type VARCHAR(20) NOT NULL
    CHECK (prd_type IN ('frontend', 'backend', 'database', 'general')),
  content TEXT NOT NULL DEFAULT '',
  version INT NOT NULL DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'review', 'approved', 'archived')),
  content_size INT GENERATED ALWAYS AS (octet_length(content)) STORED,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE prds IS 'מסמכי דרישות מוצר (Product Requirements Documents)';
COMMENT ON COLUMN prds.version IS 'מספר גרסה נוכחי — מוגדל עם כל snapshot';
COMMENT ON COLUMN prds.content_size IS 'גודל התוכן בבתים — generated column';
```

### 2. prd_versions — היסטוריית גרסאות

```sql
CREATE TABLE prd_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prd_id UUID NOT NULL REFERENCES prds(id) ON DELETE CASCADE,
  version INT NOT NULL,
  content TEXT NOT NULL,
  change_summary VARCHAR(300),
  content_size INT GENERATED ALWAYS AS (octet_length(content)) STORED,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  CONSTRAINT uq_prd_version UNIQUE (prd_id, version)
);

COMMENT ON TABLE prd_versions IS 'Snapshots של גרסאות קודמות של PRDs';
```

### 3. prd_templates — תבניות PRD

```sql
CREATE TABLE prd_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  prd_type VARCHAR(20) NOT NULL
    CHECK (prd_type IN ('frontend', 'backend', 'database', 'general')),
  content TEXT NOT NULL,
  description VARCHAR(500),
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE prd_templates IS 'תבניות PRD — system (גלובליות) ו-project (מותאמות אישית)';
COMMENT ON COLUMN prd_templates.is_system IS 'TRUE = תבנית מובנית, FALSE = תבנית מותאמת';
COMMENT ON COLUMN prd_templates.project_id IS 'NULL = תבנית גלובלית, UUID = שייכת לפרויקט';
```

## אינדקסים

```sql
-- prds
CREATE INDEX idx_prds_project_id ON prds(project_id);
CREATE INDEX idx_prds_feature_id ON prds(feature_id);
CREATE INDEX idx_prds_project_type ON prds(project_id, prd_type);
CREATE INDEX idx_prds_project_status ON prds(project_id, status);
CREATE INDEX idx_prds_project_feature ON prds(project_id, feature_id);
CREATE INDEX idx_prds_updated_at ON prds(updated_at DESC);

-- Full-text search on PRD name and content
CREATE INDEX idx_prds_search ON prds USING GIN(
  to_tsvector('simple', name || ' ' || COALESCE(content, ''))
);

-- prd_versions
CREATE INDEX idx_prd_versions_prd_id ON prd_versions(prd_id);
CREATE INDEX idx_prd_versions_prd_version ON prd_versions(prd_id, version DESC);

-- prd_templates
CREATE INDEX idx_prd_templates_type ON prd_templates(prd_type);
CREATE INDEX idx_prd_templates_project ON prd_templates(project_id);
CREATE INDEX idx_prd_templates_system ON prd_templates(is_system) WHERE is_system = TRUE;
```

## Triggers

### עדכון updated_at

```sql
CREATE TRIGGER trg_prds_updated_at
  BEFORE UPDATE ON prds
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_prd_templates_updated_at
  BEFORE UPDATE ON prd_templates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

### אכיפת גודל תוכן (500KB max)

```sql
CREATE OR REPLACE FUNCTION check_prd_content_size()
RETURNS TRIGGER AS $$
BEGIN
  IF octet_length(NEW.content) > 512000 THEN
    RAISE EXCEPTION 'PRD content exceeds maximum size of 500KB';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prds_content_size
  BEFORE INSERT OR UPDATE OF content ON prds
  FOR EACH ROW EXECUTE FUNCTION check_prd_content_size();

CREATE TRIGGER trg_prd_versions_content_size
  BEFORE INSERT OR UPDATE OF content ON prd_versions
  FOR EACH ROW EXECUTE FUNCTION check_prd_content_size();
```

### ניקוי גרסאות ישנות (שמירת 100 אחרונות)

```sql
CREATE OR REPLACE FUNCTION prune_old_prd_versions()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM prd_versions
  WHERE prd_id = NEW.prd_id
    AND id NOT IN (
      SELECT id FROM prd_versions
      WHERE prd_id = NEW.prd_id
      ORDER BY version DESC
      LIMIT 100
    );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prune_prd_versions
  AFTER INSERT ON prd_versions
  FOR EACH ROW EXECUTE FUNCTION prune_old_prd_versions();
```

## RLS Policies

```sql
ALTER TABLE prds ENABLE ROW LEVEL SECURITY;
ALTER TABLE prd_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prd_templates ENABLE ROW LEVEL SECURITY;

-- prds: חברי פרויקט יכולים לקרוא
CREATE POLICY prds_select ON prds
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = prds.project_id AND pm.user_id = auth.uid()
    )
  );

-- prds: editors+ יכולים ליצור ולעדכן
CREATE POLICY prds_insert ON prds
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = prds.project_id AND pm.user_id = auth.uid()
        AND pm.role IN ('editor', 'admin', 'owner')
    )
  );

CREATE POLICY prds_update ON prds
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = prds.project_id AND pm.user_id = auth.uid()
        AND pm.role IN ('editor', 'admin', 'owner')
    )
  );

-- prds: admins+ יכולים למחוק
CREATE POLICY prds_delete ON prds
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = prds.project_id AND pm.user_id = auth.uid()
        AND pm.role IN ('admin', 'owner')
    )
  );

-- prd_versions: אותן הרשאות כמו prds (דרך join)
CREATE POLICY prd_versions_select ON prd_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM prds p
      JOIN project_members pm ON pm.project_id = p.project_id
      WHERE p.id = prd_versions.prd_id AND pm.user_id = auth.uid()
    )
  );

CREATE POLICY prd_versions_insert ON prd_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM prds p
      JOIN project_members pm ON pm.project_id = p.project_id
      WHERE p.id = prd_versions.prd_id AND pm.user_id = auth.uid()
        AND pm.role IN ('editor', 'admin', 'owner')
    )
  );

-- prd_templates: system templates — כולם קוראים; custom — חברי פרויקט
CREATE POLICY prd_templates_select ON prd_templates
  FOR SELECT USING (
    is_system = TRUE
    OR (project_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = prd_templates.project_id AND pm.user_id = auth.uid()
    ))
  );

CREATE POLICY prd_templates_insert ON prd_templates
  FOR INSERT WITH CHECK (
    is_system = FALSE AND EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = prd_templates.project_id AND pm.user_id = auth.uid()
        AND pm.role IN ('editor', 'admin', 'owner')
    )
  );
```

## Prisma Models

```prisma
model PRD {
  id          String   @id @default(uuid())
  projectId   String   @map("project_id")
  featureId   String?  @map("feature_id")
  name        String   @db.VarChar(200)
  prdType     String   @map("prd_type") @db.VarChar(20)
  content     String   @default("")
  version     Int      @default(1)
  status      String   @default("draft") @db.VarChar(20)
  createdBy   String   @map("created_by")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  project  Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  feature  Feature?  @relation(fields: [featureId], references: [id], onDelete: SetNull)
  versions PRDVersion[]

  @@index([projectId])
  @@index([featureId])
  @@index([projectId, prdType])
  @@index([projectId, status])
  @@map("prds")
}

model PRDVersion {
  id            String   @id @default(uuid())
  prdId         String   @map("prd_id")
  version       Int
  content       String
  changeSummary String?  @map("change_summary") @db.VarChar(300)
  createdBy     String   @map("created_by")
  createdAt     DateTime @default(now()) @map("created_at")

  prd PRD @relation(fields: [prdId], references: [id], onDelete: Cascade)

  @@unique([prdId, version])
  @@index([prdId])
  @@map("prd_versions")
}

model PRDTemplate {
  id          String   @id @default(uuid())
  name        String   @db.VarChar(200)
  prdType     String   @map("prd_type") @db.VarChar(20)
  content     String
  description String?  @db.VarChar(500)
  isSystem    Boolean  @default(false) @map("is_system")
  projectId   String?  @map("project_id")
  createdBy   String?  @map("created_by")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  project Project? @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([prdType])
  @@index([projectId])
  @@map("prd_templates")
}
```

## Seed Data (System Templates)

```sql
INSERT INTO prd_templates (id, name, prd_type, content, is_system) VALUES
  (gen_random_uuid(), 'תבנית Frontend PRD', 'frontend',
   '# Frontend PRD: {{FEATURE_NAME}}\n\n## סקירה כללית\n\n## דרישות פונקציונליות\n\n## User Stories\n\n## קומפוננטות React\n\n## State Management\n\n## RTL / i18n\n\n## Accessibility\n\n## Performance\n\n## קריטריוני הצלחה',
   TRUE),
  (gen_random_uuid(), 'תבנית Backend PRD', 'backend',
   '# Backend PRD: {{FEATURE_NAME}}\n\n## סקירה כללית\n\n## API Endpoints\n\n## Validation\n\n## Service Layer\n\n## Business Rules\n\n## Authorization\n\n## Error Handling\n\n## Performance\n\n## קריטריוני הצלחה',
   TRUE),
  (gen_random_uuid(), 'תבנית Database PRD', 'database',
   '# Database PRD: {{FEATURE_NAME}}\n\n## סקירה כללית\n\n## טבלאות\n\n## אינדקסים\n\n## Constraints\n\n## Triggers\n\n## RLS Policies\n\n## Migration\n\n## Query Optimization\n\n## קריטריוני הצלחה',
   TRUE),
  (gen_random_uuid(), 'תבנית PRD כללי', 'general',
   '# {{FEATURE_NAME}}\n\n## סקירה כללית\n\n## מטרות\n\n## דרישות\n\n## User Stories\n\n## הערות טכניות\n\n## קריטריוני הצלחה',
   TRUE);
```

## Migration Strategy

### Up
```sql
-- 1. Create prds table
-- 2. Create prd_versions table
-- 3. Create prd_templates table
-- 4. Create all indexes (including FTS)
-- 5. Create triggers
-- 6. Enable RLS + policies
-- 7. Seed system templates
```

### Down
```sql
-- 1. Drop triggers
-- 2. Drop policies + disable RLS
-- 3. Drop prd_templates
-- 4. Drop prd_versions
-- 5. Drop prds
```

## Query Optimization

```sql
-- חיפוש Full-text ב-PRDs
SELECT * FROM prds
WHERE project_id = $1
  AND to_tsvector('simple', name || ' ' || COALESCE(content, ''))
      @@ plainto_tsquery('simple', $2)
ORDER BY updated_at DESC
LIMIT 20;

-- PRDs מקובצים לפי פיצ'ר
SELECT f.id AS feature_id, f.title AS feature_name,
  json_agg(json_build_object(
    'id', p.id, 'name', p.name, 'prdType', p.prd_type,
    'status', p.status, 'version', p.version, 'updatedAt', p.updated_at
  ) ORDER BY p.prd_type) AS prds
FROM features f
LEFT JOIN prds p ON p.feature_id = f.id AND p.status != 'archived'
WHERE f.project_id = $1
GROUP BY f.id, f.title
ORDER BY f.order_index;
```

## קריטריוני הצלחה
- [ ] Full-text search מחזיר תוצאות ב-< 100ms
- [ ] Version snapshot נשמר ב-< 50ms
- [ ] RLS מונע גישה לא מורשית
- [ ] Content size enforcement ברמת DB
- [ ] Pruning אוטומטי של גרסאות ישנות (>100)
- [ ] System templates זמינות לכל הפרויקטים
- [ ] Migration reversible
