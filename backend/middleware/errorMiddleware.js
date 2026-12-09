const notFound = (req, res, next) => {
  res.status(404);
  next(new Error("Resource not found"));
};

const isErrorStatus = (status) =>
  Number.isInteger(status) &&
  status >= 400 &&
  status <= 599;

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const isProduction =
    process.env.NODE_ENV === "production";

  let statusCode = isErrorStatus(err.status)
    ? err.status
    : isErrorStatus(err.statusCode)
      ? err.statusCode
      : isErrorStatus(res.statusCode)
        ? res.statusCode
        : 500;

  let message = err.message || "Request failed";

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON request body";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body too large";
  } else if (
    err.name === "CastError" &&
    err.kind === "ObjectId"
  ) {
    statusCode = 404;
    message = "Resource not found";
  } else if (err.code === 11000) {
    statusCode = 400;
    message = "Duplicate field value entered";
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Invalid field values";
  } else if (isProduction) {
    const safeMessages = {
      400: "Invalid request",
      401: "Authentication failed",
      403: "Access denied",
      404: "Resource not found",
      413: "Request body too large",
      429: "Too many requests",
    };

    message =
      safeMessages[statusCode] || "Request failed";
  }

  if (statusCode >= 500) {
    console.error("API request failed", {
      status: statusCode,
      method: req.method,
    });

    if (isProduction) {
      message = "Internal server error";
    }
  }

  const response = { message };

  if (!isProduction) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = { notFound, errorHandler };
