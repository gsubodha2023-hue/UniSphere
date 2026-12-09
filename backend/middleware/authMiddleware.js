const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

const protect = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;

  const match =
    typeof authorization === "string"
      ? authorization.match(/^Bearer ([^\s]+)$/i)
      : null;

  if (!match) {
    res.status(401);
    throw new Error("Not authorized, valid Bearer token required");
  }

  let decoded;

  try {
    decoded = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized, token invalid or expired");
  }

  if (
    typeof decoded.id !== "string" ||
    !mongoose.isObjectIdOrHexString(decoded.id) ||
    !Number.isFinite(decoded.exp)
  ) {
    res.status(401);
    throw new Error("Not authorized, invalid token claims");
  }

  const user = await User.findById(decoded.id).select("-password");

  if (!user || decoded.exp * 1000 <= Date.now()) {
    res.status(401);
    throw new Error("Not authorized, invalid or expired authentication");
  }

  req.user = user;

  return next();
});

module.exports = { protect };
