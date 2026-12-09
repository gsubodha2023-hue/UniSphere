const { rateLimit } = require("express-rate-limit");

const createLimiter = ({
  windowMs,
  limit,
  keyGenerator,
  message,
}) => {
  return rateLimit({
    windowMs,
    limit,
    keyGenerator,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
    passOnStoreError: false,
  });
};

const createAuthLimiters = () => {
  const loginGlobalLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    keyGenerator: () => "global-login",
    message: "Too many login requests. Try again later.",
  });

  const loginAccountLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => req.body.email,
    message: "Too many login attempts. Try again later.",
  });

  const registerGlobalLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 100,
    keyGenerator: () => "global-register",
    message: "Too many registration requests. Try again later.",
  });

  const registerAccountLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    keyGenerator: (req) => req.body.email,
    message: "Too many registration attempts. Try again later.",
  });

  return {
    loginGlobalLimiter,
    loginAccountLimiter,
    registerGlobalLimiter,
    registerAccountLimiter,
  };
};

module.exports = { createAuthLimiters };
