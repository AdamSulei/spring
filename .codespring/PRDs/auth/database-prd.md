# Database PRD: אימות והרשאות (Authentication & Authorization)

## סקירה כללית
סכמת ה-DB ל-Auth מגדירה טבלאות לפרופילי משתמשים, חברויות בפרויקטים, הזמנות, ו-audit log. הסכמה משתלבת עם Supabase Auth (`auth.users`) ומשתמשת ב-RLS לאכיפת הרשאות ברמת מסד הנתונים.

## טבלאות

### 1. profiles — פרופילי משתמשים

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  locale VARCHAR(5) NOT NULL DEFAULT 'he',
  theme VARCHAR(10) NOT NULL DEFAULT 'system'
    CHECK (theme IN ('light', 'dark', 'system')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE profiles IS 'פרופילי משתמשים — מורחב מ-auth.users';
COMMENT ON COLUMN profiles.id IS 'FK ל-auth.users(id) — 1:1 relationship';
COMMENT ON COLUMN profiles.locale IS 'שפת ממשק: he / en';
COMMENT ON COLUMN profiles.is_active IS 'FALSE = חשבון מושבת/נמחק';
```

### 2. project_members — חברי פרויקט

```sql
CREATE TABLE project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('viewer', 'editor', 'admin', 'owner')),
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  
  CONSTRAINT uq_project_member UNIQUE (project_id, user_id)
);

COMMENT ON TABLE project_members IS 'חברויות בפרויקטים עם תפקידים';
COMMENT ON COLUMN project_members.role IS 'viewer < editor < admin < owner';
COMMENT ON COLUMN project_members.accepted_at IS 'NULL = הזמנה ממתינה';
```

### 3. project_invitations — הזמנות לפרויקט

```sql
CREATE TABLE project_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('viewer', 'editor', 'admin')),
  token VARCHAR(500) NOT NULL UNIQUE,
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  CONSTRAINT uq_project_invitation UNIQUE (project_id, email, status)
);

COMMENT ON TABLE project_invitations IS 'הזמנות ממתינות לפרויקט';
COMMENT ON COLUMN project_invitations.token IS 'JWT token עם תוקף של 7 ימים';
```

### 4. auth_audit_log — לוג אבטחה

```sql
CREATE TABLE auth_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL
    CHECK (action IN (
      'login', 'login_failed', 'logout', 'register',
      'password_changed', 'password_reset_requested', 'password_reset_completed',
      'email_verified', 'oauth_connected',
      'profile_updated', 'avatar_changed',
      'account_deactivated', 'account_deleted',
      'member_invited', 'member_role_changed', 'member_removed',
      'ownership_transferred'
    )),
  ip_address INET,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE auth_audit_log IS 'לוג אבטחה ואימות — immutable';
```

## אינדקסים

```sql
-- profiles
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_is_active ON profiles(is_active) WHERE is_active = TRUE;

-- project_members
CREATE INDEX idx_pm_project_id ON project_members(project_id);
CREATE INDEX idx_pm_user_id ON project_members(user_id);
CREATE INDEX idx_pm_project_role ON project_members(project_id, role);
-- UNIQUE constraint creates index automatically: (project_id, user_id)

-- project_invitations
CREATE INDEX idx_pi_project_id ON project_invitations(project_id);
CREATE INDEX idx_pi_email ON project_invitations(email);
CREATE INDEX idx_pi_token ON project_invitations(token);
CREATE INDEX idx_pi_status ON project_invitations(status) WHERE status = 'pending';
CREATE INDEX idx_pi_expires ON project_invitations(expires_at) WHERE status = 'pending';

-- auth_audit_log
CREATE INDEX idx_audit_user_id ON auth_audit_log(user_id);
CREATE INDEX idx_audit_action ON auth_audit_log(action);
CREATE INDEX idx_audit_created_at ON auth_audit_log(created_at DESC);
```

## Triggers

### יצירת פרופיל אוטומטית בהרשמה

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

### עדכון last_login_at

```sql
CREATE OR REPLACE FUNCTION update_last_login()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
  SET last_login_at = now()
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Note: This trigger should be on auth.sessions or handled in application code
```

### עדכון updated_at

```sql
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

### אוטו-ביטול הזמנות שפג תוקפן

```sql
CREATE OR REPLACE FUNCTION expire_old_invitations()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE project_invitations
  SET status = 'expired'
  WHERE status = 'pending' AND expires_at < now();
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Run periodically via Supabase CRON or pg_cron
-- SELECT cron.schedule('expire-invitations', '0 * * * *', 'SELECT expire_old_invitations()');
```

### Owner uniqueness per project

```sql
CREATE OR REPLACE FUNCTION enforce_single_owner()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'owner' THEN
    IF EXISTS (
      SELECT 1 FROM project_members
      WHERE project_id = NEW.project_id AND role = 'owner' AND id != NEW.id
    ) THEN
      RAISE EXCEPTION 'פרויקט יכול להכיל בעלים אחד בלבד';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_single_owner
  BEFORE INSERT OR UPDATE OF role ON project_members
  FOR EACH ROW EXECUTE FUNCTION enforce_single_owner();
```

## RLS Policies

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_audit_log ENABLE ROW LEVEL SECURITY;

-- profiles: כל אחד רואה פרופילים (public-ish), אבל רק בעל החשבון מעדכן
CREATE POLICY profiles_select ON profiles
  FOR SELECT USING (TRUE); -- All authenticated users can see profiles

CREATE POLICY profiles_update ON profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY profiles_delete ON profiles
  FOR DELETE USING (id = auth.uid());

-- project_members: חברי פרויקט רואים את כל החברים
CREATE POLICY pm_select ON project_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members pm2
      WHERE pm2.project_id = project_members.project_id
        AND pm2.user_id = auth.uid()
    )
  );

-- project_members: admins/owners מנהלים חברים
CREATE POLICY pm_insert ON project_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM project_members pm2
      WHERE pm2.project_id = project_members.project_id
        AND pm2.user_id = auth.uid()
        AND pm2.role IN ('admin', 'owner')
    )
  );

CREATE POLICY pm_update ON project_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM project_members pm2
      WHERE pm2.project_id = project_members.project_id
        AND pm2.user_id = auth.uid()
        AND pm2.role IN ('admin', 'owner')
    )
  );

CREATE POLICY pm_delete ON project_members
  FOR DELETE USING (
    -- Admin/owner can remove members, or user can leave project
    (EXISTS (
      SELECT 1 FROM project_members pm2
      WHERE pm2.project_id = project_members.project_id
        AND pm2.user_id = auth.uid()
        AND pm2.role IN ('admin', 'owner')
    ))
    OR (project_members.user_id = auth.uid() AND project_members.role != 'owner')
  );

-- project_invitations: admins/owners מנהלים הזמנות
CREATE POLICY pi_select ON project_invitations
  FOR SELECT USING (
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = project_invitations.project_id
        AND pm.user_id = auth.uid()
    )
  );

CREATE POLICY pi_insert ON project_invitations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = project_invitations.project_id
        AND pm.user_id = auth.uid()
        AND pm.role IN ('admin', 'owner')
    )
  );

-- auth_audit_log: רק המשתמש עצמו רואה את הלוג שלו
CREATE POLICY audit_select ON auth_audit_log
  FOR SELECT USING (user_id = auth.uid());

-- audit_log: insert only via service role (not direct user)
CREATE POLICY audit_insert ON auth_audit_log
  FOR INSERT WITH CHECK (FALSE); -- Only service_role can insert
```

## Prisma Models

```prisma
model Profile {
  id          String    @id
  displayName String    @map("display_name") @db.VarChar(100)
  email       String    @db.VarChar(255)
  avatarUrl   String?   @map("avatar_url")
  locale      String    @default("he") @db.VarChar(5)
  theme       String    @default("system") @db.VarChar(10)
  isActive    Boolean   @default(true) @map("is_active")
  deletedAt   DateTime? @map("deleted_at")
  lastLoginAt DateTime? @map("last_login_at")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  @@index([email])
  @@map("profiles")
}

model ProjectMember {
  id         String    @id @default(uuid())
  projectId  String    @map("project_id")
  userId     String    @map("user_id")
  role       String    @default("viewer") @db.VarChar(20)
  invitedBy  String?   @map("invited_by")
  invitedAt  DateTime  @default(now()) @map("invited_at")
  acceptedAt DateTime? @map("accepted_at")

  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@unique([projectId, userId])
  @@index([projectId])
  @@index([userId])
  @@index([projectId, role])
  @@map("project_members")
}

model ProjectInvitation {
  id        String   @id @default(uuid())
  projectId String   @map("project_id")
  email     String   @db.VarChar(255)
  role      String   @default("viewer") @db.VarChar(20)
  token     String   @unique @db.VarChar(500)
  invitedBy String   @map("invited_by")
  status    String   @default("pending") @db.VarChar(20)
  expiresAt DateTime @map("expires_at")
  createdAt DateTime @default(now()) @map("created_at")

  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  @@unique([projectId, email, status])
  @@index([projectId])
  @@index([email])
  @@index([token])
  @@map("project_invitations")
}

model AuthAuditLog {
  id        String   @id @default(uuid())
  userId    String?  @map("user_id")
  action    String   @db.VarChar(50)
  ipAddress String?  @map("ip_address")
  userAgent String?  @map("user_agent")
  metadata  Json     @default("{}")
  createdAt DateTime @default(now()) @map("created_at")

  @@index([userId])
  @@index([action])
  @@index([createdAt(sort: Desc)])
  @@map("auth_audit_log")
}
```

## Helper Functions

```sql
-- בדיקה אם משתמש חבר בפרויקט
CREATE OR REPLACE FUNCTION is_project_member(p_project_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM project_members
    WHERE project_id = p_project_id AND user_id = p_user_id AND accepted_at IS NOT NULL
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- קבלת תפקיד של משתמש בפרויקט
CREATE OR REPLACE FUNCTION get_project_role(p_project_id UUID, p_user_id UUID)
RETURNS VARCHAR AS $$
  SELECT role FROM project_members
  WHERE project_id = p_project_id AND user_id = p_user_id AND accepted_at IS NOT NULL;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- בדיקה אם משתמש הוא admin+ בפרויקט
CREATE OR REPLACE FUNCTION is_project_admin(p_project_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM project_members
    WHERE project_id = p_project_id AND user_id = p_user_id
      AND role IN ('admin', 'owner') AND accepted_at IS NOT NULL
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

## Migration Strategy

### Up Order
```
1. profiles (depends on auth.users)
2. project_members (depends on projects + auth.users)
3. project_invitations (depends on projects + auth.users)
4. auth_audit_log (depends on auth.users)
5. Indexes
6. Triggers (handle_new_user, updated_at, enforce_single_owner)
7. Helper functions
8. RLS policies
```

### Down Order
```
1. Drop RLS policies
2. Drop helper functions
3. Drop triggers
4. Drop auth_audit_log
5. Drop project_invitations
6. Drop project_members
7. Drop profiles
```

## Query Examples

```sql
-- פרופיל משתמש עם כל הפרויקטים שלו
SELECT p.*, json_agg(json_build_object(
  'projectId', pm.project_id, 'projectName', pr.name, 'role', pm.role
)) AS projects
FROM profiles p
LEFT JOIN project_members pm ON pm.user_id = p.id AND pm.accepted_at IS NOT NULL
LEFT JOIN projects pr ON pr.id = pm.project_id
WHERE p.id = $1
GROUP BY p.id;

-- חברי פרויקט עם פרופילים
SELECT pm.*, p.display_name, p.email, p.avatar_url
FROM project_members pm
JOIN profiles p ON p.id = pm.user_id
WHERE pm.project_id = $1
ORDER BY
  CASE pm.role
    WHEN 'owner' THEN 0
    WHEN 'admin' THEN 1
    WHEN 'editor' THEN 2
    WHEN 'viewer' THEN 3
  END;
```

## קריטריוני הצלחה
- [ ] Profile auto-creation trigger עובד 100% בהרשמה
- [ ] Unique owner constraint נאכף ברמת DB
- [ ] RLS מונע גישה לא מורשית לכל הטבלאות
- [ ] Invite flow: create → accept → member
- [ ] Audit log immutable (no UPDATE/DELETE by users)
- [ ] Helper functions enable efficient RLS policies
- [ ] Migration reversible
- [ ] Expired invitations cleaned up automatically
