import jwt from "jsonwebtoken";

const usedAdminPins = new Set();

function checkPinToken(req, scope, ownerId) {
  const token = req.headers["x-pin-token"];
  if (!token) return { error: "PIN verification required" };

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.purpose !== "pin" || payload.scope !== scope || payload.id !== ownerId) {
      throw new Error("Invalid PIN token");
    }
    return { payload };
  } catch {
    return { error: "PIN expired or invalid" };
  }
}

export function requirePin(req, res, next) {
  const { error } = checkPinToken(req, "user", req.user.id);
  if (error) {
    return res.status(403).json({ message: error, code: "PIN_REQUIRED" });
  }
  next();
}

// Admin PIN tokens work exactly once
export function requireAdminPin(req, res, next) {
  const { payload, error } = checkPinToken(req, "admin", req.admin.id);
  if (error) {
    return res.status(403).json({ message: error, code: "PIN_REQUIRED" });
  }
  if (usedAdminPins.has(payload.jti)) {
    return res
      .status(403)
      .json({ message: "PIN already used. Enter your PIN again.", code: "PIN_REQUIRED" });
  }
  usedAdminPins.add(payload.jti);
  setTimeout(() => usedAdminPins.delete(payload.jti), 2 * 60 * 1000);
  next();
}