import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    // Reset the store by creating unique keys for each test
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("מאשר בקשה ראשונה", () => {
    const result = checkRateLimit("test-first-1", {
      maxRequests: 5,
      windowSeconds: 60,
    });
    expect(result.success).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it("סופר בקשות בחלון זמן", () => {
    const key = "test-counting-" + Date.now();
    const opts = { maxRequests: 3, windowSeconds: 60 };

    const r1 = checkRateLimit(key, opts);
    expect(r1.success).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit(key, opts);
    expect(r2.success).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(key, opts);
    expect(r3.success).toBe(true);
    expect(r3.remaining).toBe(0);

    // 4th request should be blocked
    const r4 = checkRateLimit(key, opts);
    expect(r4.success).toBe(false);
    expect(r4.remaining).toBe(0);
  });

  it("מאפס אחרי תום חלון הזמן", () => {
    const key = "test-reset-" + Date.now();
    const opts = { maxRequests: 1, windowSeconds: 10 };

    const r1 = checkRateLimit(key, opts);
    expect(r1.success).toBe(true);

    const r2 = checkRateLimit(key, opts);
    expect(r2.success).toBe(false);

    // Advance time past the window
    jest.advanceTimersByTime(11_000);

    const r3 = checkRateLimit(key, opts);
    expect(r3.success).toBe(true);
  });
});

describe("getClientIp", () => {
  // יצירת mock request עם headers בלבד (Request אינו זמין ב-jsdom)
  const makeReq = (headers: Record<string, string> = {}): Request => {
    const h = new Headers(headers);
    return { headers: h } as unknown as Request;
  };

  it("מחלץ IP מ-x-forwarded-for", () => {
    const req = makeReq({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
    expect(getClientIp(req)).toBe("1.2.3.4");
  });

  it("מחלץ IP מ-x-real-ip", () => {
    const req = makeReq({ "x-real-ip": "10.0.0.1" });
    expect(getClientIp(req)).toBe("10.0.0.1");
  });

  it("מחזיר 'unknown' כשאין header", () => {
    const req = makeReq();
    expect(getClientIp(req)).toBe("unknown");
  });
});

describe("RATE_LIMITS presets", () => {
  it("מגדיר presets לאימות", () => {
    expect(RATE_LIMITS.auth.maxRequests).toBe(10);
    expect(RATE_LIMITS.auth.windowSeconds).toBe(15 * 60);
  });

  it("מגדיר presets לAPI", () => {
    expect(RATE_LIMITS.api.maxRequests).toBe(60);
    expect(RATE_LIMITS.api.windowSeconds).toBe(60);
  });

  it("מגדיר presets לחיפוש", () => {
    expect(RATE_LIMITS.search.maxRequests).toBe(20);
    expect(RATE_LIMITS.search.windowSeconds).toBe(60);
  });
});
