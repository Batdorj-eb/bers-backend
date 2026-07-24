import {
  getBearerToken,
  getUserByToken,
  ROLES,
} from "../lib/auth.js";

export async function requireAuth(req, res, next) {
  try {
    const token = getBearerToken(req);
    const user = await getUserByToken(token);
    if (!user) {
      return res.status(401).json({ data: null, error: "Нэвтрэх шаардлагатай" });
    }
    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ data: null, error: "Auth алдаа" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ data: null, error: "Эрх хүрэхгүй байна" });
    }
    next();
  };
}

/** Auth + role check (use with spread: router.post('/', ...requireAdmin, handler)) */
export const requireAdmin = [requireAuth, requireRole(ROLES.ADMIN)];
export const requireStaff = [
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.PUBLISHER),
];
