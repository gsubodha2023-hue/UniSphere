const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (typeof token !== "string" || !token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      typeof decoded.id !== "string" ||
      !mongoose.isObjectIdOrHexString(decoded.id) ||
      !Number.isFinite(decoded.exp)
    ) {
      return next(new Error("Invalid authentication"));
    }

    const user = await User.findById(decoded.id).select("_id");

    if (!user || decoded.exp * 1000 <= Date.now()) {
      return next(new Error("Invalid authentication"));
    }

    socket.data.userId = user._id.toString();
    socket.data.expiresAt = decoded.exp * 1000;

    return next();
  } catch (error) {
    return next(new Error("Invalid or expired authentication"));
  }
};

module.exports = authenticateSocket;
