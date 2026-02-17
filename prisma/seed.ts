/**
 * Prisma Seed Script
 * Creates demo data for development.
 * 
 * Usage:
 *   npx ts-node prisma/seed.ts
 *   # or with env var:
 *   SEED_USER_EMAIL=user@example.com npx ts-node prisma/seed.ts
 * 
 * Prerequisites:
 *   - At least one user must exist in auth.users (via Supabase Auth signup)
 *   - DATABASE_URL and DIRECT_URL must be set in .env
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 מתחיל seed...\n");

  // Step 1: Find an existing user to use as the owner
  const targetEmail = process.env.SEED_USER_EMAIL;

  let userId: string;

  if (targetEmail) {
    // Look up user by email
    const result = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM auth.users WHERE email = ${targetEmail} LIMIT 1
    `;
    if (result.length === 0) {
      console.error(`❌ משתמש עם אימייל ${targetEmail} לא נמצא. צור משתמש קודם דרך Supabase Auth.`);
      process.exit(1);
    }
    userId = result[0].id;
    console.log(`✅ נמצא משתמש: ${targetEmail} (${userId})`);
  } else {
    // Use the first available user
    const result = await prisma.$queryRaw<{ id: string; email: string }[]>`
      SELECT id, email FROM auth.users ORDER BY created_at ASC LIMIT 1
    `;
    if (result.length === 0) {
      console.error("❌ אין משתמשים במערכת. צור משתמש קודם דרך Supabase Auth.");
      process.exit(1);
    }
    userId = result[0].id;
    console.log(`✅ משתמש ראשון: ${result[0].email} (${userId})`);
  }

  // Step 2: Create/update profile
  const profile = await prisma.profiles.upsert({
    where: { id: userId },
    create: {
      id: userId,
      display_name: "מפתח דמו",
      locale: "he",
      theme: "system",
    },
    update: {},
  });
  console.log(`✅ פרופיל: ${profile.display_name}`);

  // Step 3: Create demo project
  const project = await prisma.projects.create({
    data: {
      name: "פרויקט דמו - CodeSpring",
      description: "פרויקט לדוגמה עם נתוני דמו לפיתוח ובדיקות",
      created_by: userId,
    },
  });
  console.log(`✅ פרויקט: ${project.name} (${project.id})`);

  // Step 4: Add creator as owner
  await prisma.project_members.create({
    data: {
      project_id: project.id,
      user_id: userId,
      role: "owner",
      accepted_at: new Date(),
    },
  });
  console.log("✅ בעלות על פרויקט נוספה");

  // Step 5: Create features
  const featuresData = [
    {
      title: "מערכת אימות",
      description: "הרשמה, התחברות, שחזור סיסמה, OAuth",
      status: "completed",
      priority: "high",
      progress: 100,
      tags: ["auth", "security"],
      estimated_effort: "1w",
      order_index: 0,
    },
    {
      title: "לוח קנבן",
      description: "ניהול משימות בתצוגת קנבן עם גרירה ושחרור",
      status: "in_progress",
      priority: "high",
      progress: 75,
      tags: ["kanban", "tasks", "dnd"],
      estimated_effort: "2w",
      order_index: 1,
    },
    {
      title: "ניהול מפות חשיבה",
      description: "יצירה ועריכת מפות חשיבה אינטראקטיביות",
      status: "in_progress",
      priority: "medium",
      progress: 50,
      tags: ["mindmap", "visualization"],
      estimated_effort: "2w",
      order_index: 2,
    },
    {
      title: "ניהול מסמכי PRD",
      description: "עורך Markdown, ניהול גרסאות, ייצוא",
      status: "in_progress",
      priority: "medium",
      progress: 80,
      tags: ["prd", "docs", "markdown"],
      estimated_effort: "1w",
      order_index: 3,
    },
    {
      title: "דשבורד וסטטיסטיקות",
      description: "מסך ראשי עם סטטיסטיקות הפרויקט",
      status: "completed",
      priority: "low",
      progress: 100,
      tags: ["dashboard", "stats"],
      estimated_effort: "3d",
      order_index: 4,
    },
    {
      title: "ניהול משתמשים והרשאות",
      description: "RBAC, הזמנות, שינוי תפקידים",
      status: "planning",
      priority: "high",
      progress: 30,
      tags: ["rbac", "users", "admin"],
      estimated_effort: "1w",
      order_index: 5,
    },
  ];

  const features = [];
  for (const f of featuresData) {
    const feature = await prisma.features.create({
      data: {
        project_id: project.id,
        created_by: userId,
        ...f,
      },
    });
    features.push(feature);
  }
  console.log(`✅ ${features.length} פיצ'רים נוצרו`);

  // Step 6: Create tasks
  const tasksData = [
    // Auth tasks
    { feature: 0, title: "הרשמה עם אימייל וסיסמה", status: "done", priority: "high", position: 0 },
    { feature: 0, title: "התחברות עם אימייל וסיסמה", status: "done", priority: "high", position: 1 },
    { feature: 0, title: "שחזור סיסמה", status: "done", priority: "medium", position: 2 },
    { feature: 0, title: "התחברות עם Google OAuth", status: "todo", priority: "medium", position: 3 },
    { feature: 0, title: "התחברות עם GitHub OAuth", status: "todo", priority: "low", position: 4 },

    // Kanban tasks
    { feature: 1, title: "תצוגת לוח קנבן בסיסית", status: "done", priority: "high", position: 0 },
    { feature: 1, title: "גרירה ושחרור של משימות", status: "done", priority: "high", position: 1 },
    { feature: 1, title: "יצירת משימה חדשה", status: "done", priority: "high", position: 2 },
    { feature: 1, title: "עריכת משימה קיימת", status: "done", priority: "high", position: 3 },
    { feature: 1, title: "סינון לפי סטטוס ופיצ'ר", status: "in_progress", priority: "medium", position: 4 },
    { feature: 1, title: "חיפוש משימות", status: "todo", priority: "low", position: 5 },

    // Mindmap tasks
    { feature: 2, title: "מסך מפות חשיבה בסיסי", status: "done", priority: "high", position: 0 },
    { feature: 2, title: "הוספת צמתים ועריכתם", status: "done", priority: "high", position: 1 },
    { feature: 2, title: "חיבור צמתים בקשתות", status: "in_progress", priority: "high", position: 2 },
    { feature: 2, title: "גרירה ומיקום צמתים", status: "in_progress", priority: "medium", position: 3 },
    { feature: 2, title: "צביעה וסגנון צמתים", status: "todo", priority: "low", position: 4 },

    // PRD tasks
    { feature: 3, title: "עורך Markdown", status: "done", priority: "high", position: 0 },
    { feature: 3, title: "ניהול גרסאות PRD", status: "done", priority: "high", position: 1 },
    { feature: 3, title: "ייצוא PRD כ-Markdown", status: "done", priority: "medium", position: 2 },
    { feature: 3, title: "שמירה אוטומטית", status: "done", priority: "medium", position: 3 },
    { feature: 3, title: "תבניות PRD", status: "in_progress", priority: "low", position: 4 },

    // Dashboard tasks
    { feature: 4, title: "כרטיסי סטטיסטיקות", status: "done", priority: "medium", position: 0 },
    { feature: 4, title: "תצוגת פרויקטים אחרונים", status: "done", priority: "medium", position: 1 },

    // Users & RBAC tasks
    { feature: 5, title: "רשימת חברי פרויקט", status: "done", priority: "high", position: 0 },
    { feature: 5, title: "הזמנת משתמשים", status: "done", priority: "high", position: 1 },
    { feature: 5, title: "שינוי תפקידים", status: "done", priority: "high", position: 2 },
    { feature: 5, title: "חיפוש וסינון חברים", status: "done", priority: "medium", position: 3 },
    { feature: 5, title: "ניהול הרשאות API", status: "in_progress", priority: "high", position: 4 },
  ];

  let taskCount = 0;
  for (const t of tasksData) {
    await prisma.tasks.create({
      data: {
        project_id: project.id,
        feature_id: features[t.feature].id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        position: t.position,
        created_by: userId,
      },
    });
    taskCount++;
  }
  console.log(`✅ ${taskCount} משימות נוצרו`);

  // Step 7: Create PRDs
  const prdsData = [
    {
      feature: 0,
      name: "מפרט מערכת אימות",
      prd_type: "feature",
      status: "approved",
      content: `# מפרט מערכת אימות

## סקירה כללית
מערכת האימות מספקת הרשמה, התחברות, ושחזור סיסמה למשתמשי הפלטפורמה.

## דרישות פונקציונליות

### הרשמה
- הרשמה באמצעות אימייל וסיסמה
- אימות אימייל
- תנאי שימוש

### התחברות
- התחברות עם אימייל/סיסמה
- התחברות עם Google OAuth
- התחברות עם GitHub OAuth
- זכור אותי (Remember me)

### שחזור סיסמה
- שליחת קישור לאיפוס סיסמה
- דף איפוס סיסמה
- תוקף קישור: 1 שעה

## דרישות אבטחה
- סיסמה: מינימום 6 תווים
- Rate limiting על ניסיונות התחברות
- CSRF protection
- Secure cookies

## סטטוס
✅ הרשמה והתחברות בסיסיות הושלמו
🔄 OAuth בהגדרה
`,
    },
    {
      feature: 1,
      name: "מפרט לוח קנבן",
      prd_type: "feature",
      status: "review",
      content: `# מפרט לוח קנבן

## סקירה כללית
לוח קנבן לניהול משימות עם תמיכה בגרירה ושחרור.

## עמודות
1. **לעשות (Todo)** - משימות שטרם התחילו
2. **בביצוע (In Progress)** - משימות בעבודה
3. **בהמתנה (On Hold)** - משימות מושהות
4. **הושלם (Done)** - משימות שהסתיימו

## פיצ'רים
- גרירה ושחרור בין עמודות
- יצירה ועריכת משימות בדיאלוג
- סינון לפי פיצ'ר, סטטוס, עדיפות
- הערכת זמן למשימה
- שיוך משימה לפיצ'ר

## UX
- RTL מלא
- אנימציות חלקות
- Responsive למובייל
`,
    },
    {
      feature: 2,
      name: "מפרט מפות חשיבה",
      prd_type: "feature",
      status: "draft",
      content: `# מפרט מפות חשיבה

## סקירה כללית
מערכת ליצירה ועריכת מפות חשיבה אינטראקטיביות לתכנון פרויקטים.

## מרכיבים
- **צמתים (Nodes)**: כותרת, תוכן, סוג, צבע
- **קשתות (Edges)**: חיבורים בין צמתים עם תוויות
- **תגיות (Tags)**: סיווג צמתים

## אינטראקציות
- גרירת צמתים על הקנבס
- Zoom in/out
- יצירה/עריכה/מחיקה של צמתים
- חיבור וניתוק קשתות

## טכנולוגיה
- ReactFlow לרינדור
- Prisma לשאילתות מורכבות
- ltree להיררכיה
`,
    },
  ];

  for (const p of prdsData) {
    const prd = await prisma.prds.create({
      data: {
        project_id: project.id,
        feature_id: features[p.feature].id,
        name: p.name,
        prd_type: p.prd_type,
        content: p.content,
        status: p.status,
        version: 1,
        created_by: userId,
      },
    });

    // Create initial version
    await prisma.prd_versions.create({
      data: {
        prd_id: prd.id,
        version: 1,
        content: p.content,
        change_summary: "גרסה ראשונית",
        created_by: userId,
      },
    });
  }
  console.log(`✅ ${prdsData.length} מסמכי PRD נוצרו (עם גרסה ראשונית)`);

  // Step 8: Create a mindmap
  const mindmap = await prisma.mindmaps.create({
    data: {
      project_id: project.id,
      name: "ארכיטקטורת הפרויקט",
      description: "מפת חשיבה של ארכיטקטורת הפרויקט",
      layout: "freeform",
      orientation: "auto",
      created_by: userId,
    },
  });

  // Create mindmap nodes
  const rootNode = await prisma.mindmap_nodes.create({
    data: {
      mindmap_id: mindmap.id,
      type: "root",
      title: "CodeSpring",
      content: "פלטפורמת ניהול פרויקטים",
      position: { x: 400, y: 50 },
      created_by: userId,
      order_index: 0,
    },
  });

  const childNodes = [
    { type: "category", title: "Frontend", content: "Next.js 14 + React 18", position: { x: 100, y: 200 } },
    { type: "category", title: "Backend", content: "API Routes + Supabase", position: { x: 400, y: 200 } },
    { type: "category", title: "Database", content: "PostgreSQL + Prisma", position: { x: 700, y: 200 } },
  ];

  const createdChildren = [];
  for (let i = 0; i < childNodes.length; i++) {
    const node = await prisma.mindmap_nodes.create({
      data: {
        mindmap_id: mindmap.id,
        parent_id: rootNode.id,
        type: childNodes[i].type,
        title: childNodes[i].title,
        content: childNodes[i].content,
        position: childNodes[i].position,
        order_index: i,
        created_by: userId,
      },
    });
    createdChildren.push(node);

    // Create edge from root to child
    await prisma.mindmap_edges.create({
      data: {
        mindmap_id: mindmap.id,
        source_node_id: rootNode.id,
        target_node_id: node.id,
        type: "default",
      },
    });
  }

  // Add leaf nodes under Frontend
  const frontendLeaves = [
    { title: "React Components", content: "Radix UI + Tailwind CSS" },
    { title: "State Management", content: "Zustand + Context" },
    { title: "i18n", content: "react-i18next (עברית)" },
  ];

  for (let i = 0; i < frontendLeaves.length; i++) {
    const leaf = await prisma.mindmap_nodes.create({
      data: {
        mindmap_id: mindmap.id,
        parent_id: createdChildren[0].id,
        type: "leaf",
        title: frontendLeaves[i].title,
        content: frontendLeaves[i].content,
        position: { x: 50 + i * 150, y: 350 },
        order_index: i,
        created_by: userId,
      },
    });

    await prisma.mindmap_edges.create({
      data: {
        mindmap_id: mindmap.id,
        source_node_id: createdChildren[0].id,
        target_node_id: leaf.id,
        type: "default",
      },
    });
  }

  console.log(`✅ מפת חשיבה "${mindmap.name}" נוצרה עם ${3 + frontendLeaves.length + 1} צמתים`);

  // Step 9: Insert global PRD templates via raw SQL (table not in Prisma schema)
  try {
    await prisma.$executeRaw`
      INSERT INTO public.prd_templates (name, description, prd_type, content, is_global, created_by)
      VALUES 
        ('תבנית פיצ''ר בסיסית', 'תבנית מינימלית לתיאור פיצ''ר', 'feature', 
         '# שם הפיצ''ר

## סקירה כללית
[תאר את הפיצ''ר בקצרה]

## דרישות פונקציונליות
- [ ] דרישה 1
- [ ] דרישה 2

## דרישות טכניות
- [פרט דרישות טכניות]

## קריטריונים להצלחה
- [הגדר קריטריונים]', 
         true, ${userId}::uuid),

        ('תבנית API', 'תבנית לתיעוד API endpoints', 'api',
         '# API: [שם ה-API]

## Endpoints

### GET /api/[resource]
**תיאור**: [תאר]
**הרשאות**: [viewer/editor/admin]
**פרמטרים**:
| פרמטר | סוג | חובה | תיאור |
|--------|------|------|--------|
| | | | |

**תגובה**:
\`\`\`json
{
  "data": []
}
\`\`\`

### POST /api/[resource]
**תיאור**: [תאר]
**גוף בקשה**:
\`\`\`json
{}
\`\`\`',
         true, ${userId}::uuid),

        ('תבנית באג/תיקון', 'תבנית לתיעוד באג ותיקון', 'bugfix',
         '# באג: [כותרת הבאג]

## תיאור הבעיה
[תאר את הבעיה]

## צעדים לשחזור
1. [צעד 1]
2. [צעד 2]

## התנהגות צפויה
[מה היה צריך לקרות]

## התנהגות בפועל
[מה קרה בפועל]

## פתרון מוצע
[תאר את הפתרון]

## בדיקות
- [ ] בדיקה 1
- [ ] בדיקה 2',
         true, ${userId}::uuid)
      ON CONFLICT DO NOTHING
    `;
    console.log("✅ 3 תבניות PRD גלובליות נוצרו");
  } catch (e) {
    console.log("⚠️ לא ניתן ליצור תבניות PRD (ייתכן שהטבלה לא קיימת):", (e as Error).message);
  }

  // Summary
  console.log("\n🎉 Seed הושלם בהצלחה!");
  console.log("━".repeat(40));
  console.log(`📦 פרויקט: ${project.name}`);
  console.log(`👤 בעלים: ${profile.display_name}`);
  console.log(`🧩 ${features.length} פיצ'רים`);
  console.log(`📋 ${taskCount} משימות`);
  console.log(`📄 ${prdsData.length} מסמכי PRD`);
  console.log(`🗺️ 1 מפת חשיבה`);
  console.log("━".repeat(40));
}

main()
  .catch((e) => {
    console.error("❌ Seed נכשל:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
