# Database PRD: ניהול פיצ'רים (Feature Management)

## סקירה כללית
סכמת מסד הנתונים לפיצ'רים מגדירה את הטבלאות, האינדקסים, ה-constraints, וה-triggers הנדרשים לתמיכה מלאה בניהול פיצ'רים כולל היסטוריית שינויים וחישוב התקדמות.

## טבלאות

### 1. features — פיצ'רים

```sql
CREATE TABLE features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'planning'
    CHECK (status IN ('planning', 'in_progress', 'completed', 'archived')),
  priority VARCHAR(10) NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  progress INT NOT NULL DEFAULT 0
    CHECK (progress BETWEEN 0 AND 100),
  tags TEXT[] DEFAULT '{}',
  estimated_effort VARCHAR(20),
  order_index INT NOT NULL DEFAULT 0,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE features IS 'פיצ׳רים/יכולות של הפרויקט';
COMMENT ON COLUMN features.progress IS 'אחוז התקדמות (0-100), מחושב אוטומטית מ-tasks';
COMMENT ON COLUMN features.estimated_effort IS 'הערכת מאמץ: e.g. 2d, 1w, 40h';
```

### 2. feature_activity — היסטוריית שינויים

```sql
CREATE TABLE feature_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_id UUID NOT NULL REFERENCES features(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  action VARCHAR(30) NOT NULL
    CHECK (action IN ('created', 'updated', 'status_changed', 'archived', 'restored', 'task_linked', 'task_completed')),
  field_name VARCHAR(50),
  old_value TEXT,
  new_value TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE feature_activity IS 'לוג שינויים לפיצ׳רים — audit trail';
```

## אינדקסים

```sql
-- features
CREATE INDEX idx_features_project_id ON features(project_id);
CREATE INDEX idx_features_project_status ON features(project_id, status);
CREATE INDEX idx_features_project_priority ON features(project_id, priority);
CREATE INDEX idx_features_project_order ON features(project_id, order_index);
CREATE INDEX idx_features_created_by ON features(created_by);
CREATE INDEX idx_features_tags ON features USING GIN(tags);

-- feature_activity
CREATE INDEX idx_feature_activity_feature_id ON feature_activity(feature_id);
CREATE INDEX idx_feature_activity_project_id ON feature_activity(project_id);
CREATE INDEX idx_feature_activity_created_at ON feature_activity(created_at DESC);
```

## Triggers

### עדכון updated_at אוטומטי

```sql
CREATE TRIGGER trg_features_updated_at
  BEFORE UPDATE ON features
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
```

### רישום שינויי סטטוס

```sql
CREATE OR REPLACE FUNCTION log_feature_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO feature_activity (feature_id, project_id, user_id, action, field_name, old_value, new_value)
    VALUES (NEW.id, NEW.project_id, NEW.created_by, 'status_changed', 'status', OLD.status, NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_feature_status_log
  AFTER UPDATE ON features
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION log_feature_status_change();
```

### חישוב progress אוטומטי כשמשימה משנה סטטוס

```sql
CREATE OR REPLACE FUNCTION recalculate_feature_progress()
RETURNS TRIGGER AS $$
DECLARE
  v_feature_id UUID;
  v_total INT;
  v_done INT;
  v_progress INT;
BEGIN
  v_feature_id := COALESCE(NEW.feature_id, OLD.feature_id);
  
  IF v_feature_id IS NULL THEN
    RETURN NEW;
  END IF;
  
  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'done')
  INTO v_total, v_done
  FROM tasks
  WHERE feature_id = v_feature_id AND deleted_at IS NULL;
  
  IF v_total = 0 THEN
    v_progress := 0;
  ELSE
    v_progress := ROUND((v_done::NUMERIC / v_total) * 100);
  END IF;
  
  UPDATE features SET progress = v_progress WHERE id = v_feature_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_task_status_recalc_progress
  AFTER INSERT OR UPDATE OF status, feature_id, deleted_at OR DELETE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION recalculate_feature_progress();
```

## RLS Policies (Row Level Security)

```sql
ALTER TABLE features ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_activity ENABLE ROW LEVEL SECURITY;

-- features: חברי פרויקט יכולים לקרוא
CREATE POLICY features_select ON features
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = features.project_id
        AND project_members.user_id = auth.uid()
    )
  );

-- features: editors+ יכולים ליצור ולעדכן
CREATE POLICY features_insert ON features
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = features.project_id
        AND project_members.user_id = auth.uid()
        AND project_members.role IN ('editor', 'admin', 'owner')
    )
  );

CREATE POLICY features_update ON features
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = features.project_id
        AND project_members.user_id = auth.uid()
        AND project_members.role IN ('editor', 'admin', 'owner')
    )
  );

-- features: admins+ יכולים למחוק
CREATE POLICY features_delete ON features
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = features.project_id
        AND project_members.user_id = auth.uid()
        AND project_members.role IN ('admin', 'owner')
    )
  );

-- feature_activity: חברי פרויקט יכולים לקרוא
CREATE POLICY feature_activity_select ON feature_activity
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = feature_activity.project_id
        AND project_members.user_id = auth.uid()
    )
  );
```

## Prisma Model

```prisma
model Feature {
  id              String   @id @default(uuid())
  projectId       String   @map("project_id")
  title           String   @db.VarChar(200)
  description     String?
  status          String   @default("planning") @db.VarChar(20)
  priority        String   @default("medium") @db.VarChar(10)
  progress        Int      @default(0)
  tags            String[] @default([])
  estimatedEffort String?  @map("estimated_effort") @db.VarChar(20)
  orderIndex      Int      @default(0) @map("order_index")
  createdBy       String   @map("created_by")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  // Relations
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  tasks     Task[]
  prds      PRD[]
  activity  FeatureActivity[]

  @@index([projectId])
  @@index([projectId, status])
  @@index([projectId, priority])
  @@index([projectId, orderIndex])
  @@map("features")
}

model FeatureActivity {
  id        String   @id @default(uuid())
  featureId String   @map("feature_id")
  projectId String   @map("project_id")
  userId    String   @map("user_id")
  action    String   @db.VarChar(30)
  fieldName String?  @map("field_name") @db.VarChar(50)
  oldValue  String?  @map("old_value")
  newValue  String?  @map("new_value")
  metadata  Json     @default("{}")
  createdAt DateTime @default(now()) @map("created_at")

  feature Feature @relation(fields: [featureId], references: [id], onDelete: Cascade)
  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@index([featureId])
  @@index([projectId])
  @@index([createdAt(sort: Desc)])
  @@map("feature_activity")
}
```

## Migration Strategy

### Up
```sql
-- 1. Create features table (if not exists from core setup)
-- 2. Create feature_activity table
-- 3. Create all indexes
-- 4. Create triggers (updated_at, status_log, progress_recalc)
-- 5. Enable RLS + create policies
-- 6. Seed initial data if needed
```

### Down
```sql
-- 1. Drop triggers
-- 2. Drop policies
-- 3. Disable RLS
-- 4. Drop feature_activity
-- 5. Drop features (careful: tasks/prds have FK references)
```

## Query Optimization

### שאילתות נפוצות

```sql
-- רשימת פיצ'רים עם counts
SELECT f.*,
  COUNT(DISTINCT t.id) FILTER (WHERE t.deleted_at IS NULL) AS task_count,
  COUNT(DISTINCT p.id) AS prd_count
FROM features f
LEFT JOIN tasks t ON t.feature_id = f.id
LEFT JOIN prds p ON p.feature_id = f.id
WHERE f.project_id = $1 AND f.status != 'archived'
GROUP BY f.id
ORDER BY f.order_index ASC;

-- פיצ'ר בודד עם activity
SELECT f.*, 
  json_agg(DISTINCT jsonb_build_object('id', fa.id, 'action', fa.action, 'field', fa.field_name, 'old', fa.old_value, 'new', fa.new_value, 'at', fa.created_at))
  AS recent_activity
FROM features f
LEFT JOIN feature_activity fa ON fa.feature_id = f.id
WHERE f.id = $1
GROUP BY f.id;
```

## קריטריוני הצלחה
- [ ] כל ה-constraints נאכפים ברמת ה-DB
- [ ] Progress מחושב מחדש אוטומטית תוך < 50ms
- [ ] Activity log נרשם לכל שינוי סטטוס
- [ ] RLS מונע גישה לא מורשית
- [ ] שאילתות עם counts מתבצעות ב-< 100ms ל-100 פיצ'רים
- [ ] Migration up/down הפיכה (reversible)
