const express = require("express");
const request = require("supertest");

const {
  notFound,
  errorHandler,
} = require("../middleware/errorMiddleware");

const originalEnv = process.env.NODE_ENV;

const app = express();

app.use(express.json({ limit: "1kb" }));

app.post("/json", (req, res) => {
  res.json({ success: true });
});

app.get("/internal-error", (req, res, next) => {
  next(new Error("Private database connection details"));
});

app.get("/unauthorized", (req, res, next) => {
  res.status(401);
  next(new Error("Private authentication details"));
});

app.get("/duplicate", (req, res, next) => {
  const error = new Error("Private duplicate field value");
  error.code = 11000;
  next(error);
});

app.get("/validation", (req, res, next) => {
  const error = new Error("Private validation details");
  error.name = "ValidationError";
  next(error);
});

app.get("/invalid-id", (req, res, next) => {
  const error = new Error("Private ObjectId value");
  error.name = "CastError";
  error.kind = "ObjectId";
  next(error);
});

app.use(notFound);
app.use(errorHandler);

beforeEach(() => {
  process.env.NODE_ENV = "production";

  jest.spyOn(console, "error")
    .mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();

  if (originalEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalEnv;
  }
});

test("TC55: Hide internal production error details", async () => {
  const response = await request(app)
    .get("/internal-error");

  expect(response.status).toBe(500);
  expect(response.body.message)
    .toBe("Internal server error");
  expect(response.body).not.toHaveProperty("stack");
  expect(JSON.stringify(response.body))
    .not.toContain("Private database");
});

test("TC56: Return safe unauthorized response", async () => {
  const response = await request(app)
    .get("/unauthorized");

  expect(response.status).toBe(401);
  expect(response.body.message)
    .toBe("Authentication failed");
  expect(response.body).not.toHaveProperty("stack");
});

test("TC57: Handle duplicate database fields", async () => {
  const response = await request(app)
    .get("/duplicate");

  expect(response.status).toBe(400);
  expect(response.body.message)
    .toBe("Duplicate field value entered");
});

test("TC58: Hide database validation details", async () => {
  const response = await request(app)
    .get("/validation");

  expect(response.status).toBe(400);
  expect(response.body.message)
    .toBe("Invalid field values");
});

test("TC59: Handle invalid ObjectId", async () => {
  const response = await request(app)
    .get("/invalid-id");

  expect(response.status).toBe(404);
  expect(response.body.message)
    .toBe("Resource not found");
});

test("TC60: Handle unknown API routes", async () => {
  const response = await request(app)
    .get("/unknown-route");

  expect(response.status).toBe(404);
  expect(response.body.message)
    .toBe("Resource not found");
});

test("TC61: Reject malformed JSON safely", async () => {
  const response = await request(app)
    .post("/json")
    .set("Content-Type", "application/json")
    .send('{"invalid":');

  expect(response.status).toBe(400);
  expect(response.body.message)
    .toBe("Invalid JSON request body");
  expect(response.body).not.toHaveProperty("stack");
});

test("TC62: Reject oversized request body", async () => {
  const response = await request(app)
    .post("/json")
    .send({ data: "x".repeat(2048) });

  expect(response.status).toBe(413);
  expect(response.body.message)
    .toBe("Request body too large");
});

test("TC63: Preserve development debugging information", async () => {
  process.env.NODE_ENV = "development";

  const response = await request(app)
    .get("/internal-error");

  expect(response.status).toBe(500);
  expect(response.body.message)
    .toBe("Private database connection details");
  expect(response.body.stack).toBeDefined();
});
