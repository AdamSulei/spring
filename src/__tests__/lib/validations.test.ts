import {
  createTaskSchema,
  updateTaskSchema,
  createFeatureSchema,
  createProjectSchema,
  createPrdSchema,
  paginationSchema,
  taskFilterSchema,
  createMindmapSchema,
  createNodeSchema,
  createEdgeSchema,
} from "@/lib/validations";

// ============ Task Schemas ============

describe("createTaskSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

  it("מאמת משימה תקינה", () => {
    const result = createTaskSchema.safeParse({
      projectId: validUUID,
      title: "משימה חדשה",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("todo");
      expect(result.data.priority).toBe("medium");
    }
  });

  it("נכשל ללא כותרת", () => {
    const result = createTaskSchema.safeParse({
      projectId: validUUID,
      title: "",
    });
    expect(result.success).toBe(false);
  });

  it("נכשל עם projectId לא תקין", () => {
    const result = createTaskSchema.safeParse({
      projectId: "not-a-uuid",
      title: "משימה",
    });
    expect(result.success).toBe(false);
  });

  it("מקבל כל סטטוסים תקינים", () => {
    const statuses = ["todo", "in_progress", "on_hold", "done"];
    statuses.forEach((status) => {
      const result = createTaskSchema.safeParse({
        projectId: validUUID,
        title: "משימה",
        status,
      });
      expect(result.success).toBe(true);
    });
  });

  it("נכשל עם סטטוס לא תקין", () => {
    const result = createTaskSchema.safeParse({
      projectId: validUUID,
      title: "משימה",
      status: "invalid_status",
    });
    expect(result.success).toBe(false);
  });

  it("מקבל כל עדיפויות תקינות", () => {
    const priorities = ["low", "medium", "high", "urgent"];
    priorities.forEach((priority) => {
      const result = createTaskSchema.safeParse({
        projectId: validUUID,
        title: "משימה",
        priority,
      });
      expect(result.success).toBe(true);
    });
  });

  it("מקבל שדות אופציונליים", () => {
    const result = createTaskSchema.safeParse({
      projectId: validUUID,
      featureId: validUUID,
      assigneeId: validUUID,
      title: "משימה מפורטת",
      description: "תיאור מפורט",
      status: "in_progress",
      priority: "high",
      estimate: "3h",
      position: 5,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.featureId).toBe(validUUID);
      expect(result.data.estimate).toBe("3h");
    }
  });
});

describe("updateTaskSchema", () => {
  it("מקבל עדכון חלקי", () => {
    const result = updateTaskSchema.safeParse({
      title: "כותרת מעודכנת",
    });
    expect(result.success).toBe(true);
  });

  it("מקבל אובייקט ריק", () => {
    const result = updateTaskSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("מקבל featureId null (ביטול שיוך)", () => {
    const result = updateTaskSchema.safeParse({
      featureId: null,
    });
    expect(result.success).toBe(true);
  });
});

// ============ Feature Schemas ============

describe("createFeatureSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

  it("מאמת פיצ'ר תקין", () => {
    const result = createFeatureSchema.safeParse({
      projectId: validUUID,
      title: "פיצ'ר חדש",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("planning");
      expect(result.data.tags).toEqual([]);
    }
  });

  it("נכשל עם שם ארוך מדי", () => {
    const result = createFeatureSchema.safeParse({
      projectId: validUUID,
      title: "א".repeat(201),
    });
    expect(result.success).toBe(false);
  });
});

// ============ Project Schemas ============

describe("createProjectSchema", () => {
  it("מאמת פרויקט תקין", () => {
    const result = createProjectSchema.safeParse({
      name: "פרויקט חדש",
    });
    expect(result.success).toBe(true);
  });

  it("נכשל ללא שם", () => {
    const result = createProjectSchema.safeParse({
      name: "",
    });
    expect(result.success).toBe(false);
  });

  it("מקבל תיאור אופציונלי", () => {
    const result = createProjectSchema.safeParse({
      name: "פרויקט",
      description: "תיאור מפורט",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBe("תיאור מפורט");
    }
  });
});

// ============ PRD Schemas ============

describe("createPrdSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

  it("מאמת PRD תקין", () => {
    const result = createPrdSchema.safeParse({
      projectId: validUUID,
      name: "מסמך דרישות",
      content: "# דרישות\nתוכן המסמך",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.prdType).toBe("general");
      expect(result.data.status).toBe("draft");
    }
  });

  it("נכשל ללא תוכן", () => {
    const result = createPrdSchema.safeParse({
      projectId: validUUID,
      name: "מסמך",
      content: "",
    });
    expect(result.success).toBe(false);
  });

  it("מקבל סוגי PRD תקינים", () => {
    const types = ["frontend", "backend", "database", "general"];
    types.forEach((prdType) => {
      const result = createPrdSchema.safeParse({
        projectId: validUUID,
        name: "מסמך",
        content: "תוכן",
        prdType,
      });
      expect(result.success).toBe(true);
    });
  });

  it("מקבל קישור לפיצ'ר", () => {
    const result = createPrdSchema.safeParse({
      projectId: validUUID,
      featureId: validUUID,
      name: "מסמך",
      content: "תוכן",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.featureId).toBe(validUUID);
    }
  });
});

// ============ Pagination Schemas ============

describe("paginationSchema", () => {
  it("משתמש בערכי ברירת מחדל", () => {
    const result = paginationSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(20);
    }
  });

  it("ממיר מחרוזות למספרים", () => {
    const result = paginationSchema.safeParse({
      page: "3",
      pageSize: "50",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
      expect(result.data.pageSize).toBe(50);
    }
  });

  it("נכשל עם pageSize גדול מ-100", () => {
    const result = paginationSchema.safeParse({
      pageSize: 101,
    });
    expect(result.success).toBe(false);
  });

  it("נכשל עם page שלילי", () => {
    const result = paginationSchema.safeParse({
      page: -1,
    });
    expect(result.success).toBe(false);
  });
});

// ============ Task Filter Schema ============

describe("taskFilterSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

  it("מאמת סינון תקין", () => {
    const result = taskFilterSchema.safeParse({
      projectId: validUUID,
      status: "todo",
      priority: "high",
      search: "חיפוש",
    });
    expect(result.success).toBe(true);
  });

  it("נדרש projectId", () => {
    const result = taskFilterSchema.safeParse({
      status: "todo",
    });
    expect(result.success).toBe(false);
  });
});

// ============ Mindmap Schemas ============

describe("createMindmapSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

  it("מאמת מיינדמפ תקין", () => {
    const result = createMindmapSchema.safeParse({
      projectId: validUUID,
      name: "מפת חשיבה",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.layout).toBe("freeform");
      expect(result.data.orientation).toBe("auto");
    }
  });
});

describe("createNodeSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";

  it("מאמת צומת תקין", () => {
    const result = createNodeSchema.safeParse({
      mindmapId: validUUID,
      type: "primary",
      title: "צומת ראשי",
    });
    expect(result.success).toBe(true);
  });

  it("מקבל position", () => {
    const result = createNodeSchema.safeParse({
      mindmapId: validUUID,
      type: "secondary",
      title: "צומת",
      position: { x: 100, y: 200 },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.position).toEqual({ x: 100, y: 200 });
    }
  });

  it("נכשל עם סוג לא תקין", () => {
    const result = createNodeSchema.safeParse({
      mindmapId: validUUID,
      type: "invalid_type",
      title: "צומת",
    });
    expect(result.success).toBe(false);
  });
});

describe("createEdgeSchema", () => {
  const validUUID = "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
  const validUUID2 = "b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22";

  it("מאמת קשר תקין", () => {
    const result = createEdgeSchema.safeParse({
      mindmapId: validUUID,
      sourceNodeId: validUUID,
      targetNodeId: validUUID2,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe("default");
    }
  });

  it("נכשל ללא sourceNodeId", () => {
    const result = createEdgeSchema.safeParse({
      mindmapId: validUUID,
      targetNodeId: validUUID2,
    });
    expect(result.success).toBe(false);
  });
});
