import jwt from "jsonwebtoken";
import { Admin } from "./models.js";

export const asyncHandler = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

export const protect = asyncHandler(async (req, res, next) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    res.status(401);
    throw new Error("Authentication required.");
  }

  const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
  const admin = await Admin.findById(payload.id).select("-password");

  if (!admin) {
    res.status(401);
    throw new Error("Admin account no longer exists.");
  }

  req.admin = admin;
  next();
});

export const errorHandler = (error, req, res, next) => {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: error.message || "Something went wrong.",
    stack: process.env.NODE_ENV === "production" ? undefined : error.stack
  });
};
