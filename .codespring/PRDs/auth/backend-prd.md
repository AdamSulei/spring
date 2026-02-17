# Backend PRD: אימות והרשאות (Authentication & Authorization)

## סקירה כללית
שכבת Backend ל-Auth מספקת אינטגרציה עם Supabase Auth (JWT, OAuth, Email), middleware ל-Next.js (Edge Runtime), API Routes לניהול פרופילים וחברויות בפרויקטים, ושכבת Authorization מבוססת Role.

## Architecture Overview

```
Browser → Next.js Middleware (Edge) → Supabase Auth (JWT verify)
                                   → API Routes → Authorization Layer → Prisma/Supabase
```

### Auth Flow
1. **Email/Password**: Client → Supabase Auth → JWT cookie set → middleware verify
2. **OAuth**: Client → Supabase Auth → Provider (Google/GitHub) → callback → JWT cookie
3. **Session Refresh**: Middleware → Supabase refresh token → new JWT cookie
4. **API Requests**: Cookie → middleware extracts user → injects into request context

## API Endpoints

### 1. Auth (Supabase-managed, wrapper endpoints)

```
POST /api/auth/register
```
**Request:**
```json
{
  "email": "user@example.com",
  "password": "Str0ng!Pass",
  "fullName": "ישראל ישראלי"
}
```
**Behavior:**
- Calls `supabase.auth.signUp()`
- Creates `profiles` record with display_name
- Sends verification email
- Returns success (does NOT return JWT — email verification required)

```
POST /api/auth/login
```
**Request:**
```json
{
  "email": "user@example.com",
  "password": "password",
  "rememberMe": true
}
```
**Behavior:**
- Calls `supabase.auth.signInWithPassword()`
- Sets HTTP-only cookie with JWT
- Returns user profile

```
POST /api/auth/logout
```
**Behavior:**
- Calls `supabase.auth.signOut()`
- Clears auth cookies
- Returns `200 OK`

```
POST /api/auth/forgot-password
```
**Request:** `{ "email": "user@example.com" }`
**Behavior:** Always returns 200 (prevents email enumeration)

```
POST /api/auth/reset-password
```
**Request:** `{ "token": "...", "newPassword": "NewStr0ng!Pass" }`

```
GET /api/auth/callback
```
**Behavior:** OAuth callback handler — exchanges code for session, redirects to dashboard

```
GET /api/auth/me
```
**Response:** Current user profile (from JWT)

### 2. Profile Management

```
GET /api/auth/profile
```
**Response:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "displayName": "ישראל ישראלי",
  "avatarUrl": "https://...",
  "locale": "he",
  "theme": "system",
  "createdAt": "..."
}
```

```
PATCH /api/auth/profile
```
**Request:**
```json
{
  "displayName": "שם חדש",
  "locale": "he",
  "theme": "dark"
}
```

```
POST /api/auth/profile/avatar
```
**Request:** `multipart/form-data` with `file` field (max 2MB, jpg/png/webp)
**Behavior:**
- Resize to 256x256 server-side (sharp)
- Upload to Supabase Storage `avatars/{userId}.webp`
- Update profile `avatar_url`
- Returns new URL

```
POST /api/auth/change-password
```
**Request:**
```json
{
  "currentPassword": "OldPass!123",
  "newPassword": "NewPass!456"
}
```
**Behavior:** Verify current password → update via Supabase Auth

```
DELETE /api/auth/account
```
**Behavior:**
- Verify confirmation (require password re-entry)
- Soft delete: mark profile as deleted
- Revoke all sessions
- Schedule data cleanup (30 days grace period)

### 3. Project Members Management

```
GET /api/projects/:projectId/members
```
**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "displayName": "ישראל ישראלי",
      "email": "user@example.com",
      "avatarUrl": "https://...",
      "role": "editor",
      "invitedAt": "...",
      "acceptedAt": "..."
    }
  ]
}
```

```
POST /api/projects/:projectId/members/invite
```
**Request:**
```json
{
  "email": "newmember@example.com",
  "role": "editor"
}
```
**Behavior:**
- Check if user exists in system
- If exists: create `project_members` record (pending)
- If not: send invite email with signup link + project invite token
- Prevent duplicate invitations

```
PATCH /api/projects/:projectId/members/:memberId
```
**Request:** `{ "role": "admin" }`
**Authorization:** Only admin/owner can change roles; cannot change owner role

```
DELETE /api/projects/:projectId/members/:memberId
```
**Authorization:** admin/owner only; owner cannot be removed

```
POST /api/projects/:projectId/members/transfer-ownership
```
**Request:** `{ "newOwnerId": "uuid" }`
**Authorization:** Owner only
**Behavior:**
- Current owner → admin
- Target member → owner
- Transaction-based

```
GET /api/projects/:projectId/members/invitations
```
**Response:** Pending invitations list

```
DELETE /api/projects/:projectId/members/invitations/:invitationId
```
**Behavior:** Cancel pending invitation

## Next.js Middleware (Edge Runtime)

```typescript
// src/middleware.ts
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name) => request.cookies.get(name)?.value,
        set: (name, value, options) => response.cookies.set(name, value, options),
        remove: (name, options) => response.cookies.set(name, '', options),
      },
    }
  );

  const { data: { session } } = await supabase.auth.getSession();

  // Protected routes
  const isAuthPage = ['/login', '/register', '/forgot-password'].some(
    path => request.nextUrl.pathname.startsWith(path)
  );
  
  if (!session && !isAuthPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  if (session && isAuthPage) {
    return NextResponse.redirect(new URL('/projects', request.url));
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/auth/callback).*)'],
};
```

## Validation (Zod Schemas)

```typescript
export const registerSchema = z.object({
  email: z.string().email('אימייל לא תקין'),
  password: z.string()
    .min(8, 'סיסמה חייבת להכיל לפחות 8 תווים')
    .regex(/[a-zA-Z]/, 'חייבת להכיל לפחות אות אחת')
    .regex(/[0-9]/, 'חייבת להכיל לפחות ספרה אחת')
    .regex(/[^a-zA-Z0-9]/, 'חייבת להכיל לפחות תו מיוחד אחד'),
  fullName: z.string().min(2, 'שם חייב להכיל לפחות 2 תווים').max(100),
});

export const loginSchema = z.object({
  email: z.string().email('אימייל לא תקין'),
  password: z.string().min(1, 'סיסמה היא שדה חובה'),
  rememberMe: z.boolean().default(false),
});

export const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(100).optional(),
  locale: z.enum(['he', 'en']).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string()
    .min(8)
    .regex(/[a-zA-Z]/)
    .regex(/[0-9]/)
    .regex(/[^a-zA-Z0-9]/),
});

export const inviteMemberSchema = z.object({
  email: z.string().email('אימייל לא תקין'),
  role: z.enum(['viewer', 'editor', 'admin']),
});

export const changeRoleSchema = z.object({
  role: z.enum(['viewer', 'editor', 'admin']),
});
```

## Authorization Service

```typescript
class AuthorizationService {
  async getProjectRole(projectId: string, userId: string): Promise<ProjectRole | null> {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    return member?.role ?? null;
  }

  async requireRole(projectId: string, userId: string, minRole: ProjectRole): Promise<void> {
    const role = await this.getProjectRole(projectId, userId);
    if (!role) throw new ForbiddenError('לא חבר בפרויקט');
    
    const hierarchy = { viewer: 0, editor: 1, admin: 2, owner: 3 };
    if (hierarchy[role] < hierarchy[minRole]) {
      throw new ForbiddenError('אין הרשאה מספקת');
    }
  }

  async requireProjectAccess(projectId: string, userId: string): Promise<void> {
    await this.requireRole(projectId, userId, 'viewer');
  }
}
```

## Security Measures

### Rate Limiting
```typescript
// Per-endpoint rate limits
const rateLimits = {
  'POST /api/auth/login': { windowMs: 15 * 60 * 1000, max: 10 }, // 10 per 15min
  'POST /api/auth/register': { windowMs: 60 * 60 * 1000, max: 5 }, // 5 per hour
  'POST /api/auth/forgot-password': { windowMs: 60 * 60 * 1000, max: 3 }, // 3 per hour
  'POST /api/auth/change-password': { windowMs: 60 * 60 * 1000, max: 5 },
};
```

### Additional Security
- **Password hashing**: Supabase Auth (bcrypt internally)
- **JWT validation**: Edge middleware on every request
- **CORS**: Restricted to app domain
- **Cookie settings**: `HttpOnly`, `Secure`, `SameSite=Lax`
- **Email enumeration prevention**: Same response for existing/non-existing emails
- **Account lockout**: After 10 failed login attempts → 30min lockout
- **Invite token**: JWT with 7-day expiry, single-use

## Error Handling

| קוד | מצב | תגובה |
|-----|------|--------|
| 400 | ולידציה נכשלה | `{ error: "...", details: [...] }` |
| 401 | לא מאומת / token expired | `{ error: "Unauthorized" }` |
| 403 | אין הרשאה (role) | `{ error: "Forbidden", requiredRole: "admin" }` |
| 404 | User/Member לא נמצא | `{ error: "Not found" }` |
| 409 | אימייל קיים / הזמנה כפולה | `{ error: "Already exists" }` |
| 422 | סיסמה חלשה | `{ error: "Password too weak", requirements: [...] }` |
| 429 | Rate limit | `{ error: "Too many requests", retryAfter: 900 }` |

## קריטריוני הצלחה
- [ ] Login/Register flow < 2 שניות (server-side)
- [ ] JWT verification < 10ms (Edge Runtime)
- [ ] OAuth callback → session < 3 שניות
- [ ] Rate limiting פועל ומונע brute force
- [ ] Role-based access enforced on ALL protected endpoints
- [ ] 0 password/token leaks in responses
- [ ] Email verification flow end-to-end
- [ ] Invite flow complete (existing user + new user)
- [ ] Account deletion with grace period
