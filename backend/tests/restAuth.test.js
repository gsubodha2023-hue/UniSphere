const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("../models/User", () => ({
  findById: jest.fn(),
}));

const User = require("../models/User");
const { protect } = require("../middleware/authMiddleware");
const generateToken = require("../utils/generateToken");

const SECRET = "isolated-rest-auth-test-secret";
const USER_ID = "507f1f77bcf86cd799439011";

const originalSecret = process.env.JWT_SECRET;
const originalExpire = process.env.JWT_EXPIRE;

const app = express();

app.get("/protected", protect, (req, res) => {
  res.json({ userId: req.user._id });
});

app.use((err, req, res, next) => {
  const status = res.statusCode === 200
    ? 500
    : res.statusCode;

  res.status(status).json({
    message: err.message,
  });
});

const tokenFor = (
  payload = { id: USER_ID },
  options = { expiresIn: "1h" },
  secret = SECRET
) => jwt.sign(payload, secret, options);

const authenticatedRequest = (token) =>
  request(app)
    .get("/protected")
    .set("Authorization", `Bearer ${token}`);

beforeEach(() => {
  process.env.JWT_SECRET = SECRET;
  process.env.JWT_EXPIRE = "7d";

  jest.resetAllMocks();

  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue({
      _id: USER_ID,
    }),
  });
});

afterAll(() => {
  if (originalSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalSecret;
  }

  if (originalExpire === undefined) {
    delete process.env.JWT_EXPIRE;
  } else {
    process.env.JWT_EXPIRE = originalExpire;
  }
});

test("TC17: Accept valid REST JWT", async () => {
  const response = await authenticatedRequest(tokenFor());

  expect(response.status).toBe(200);
  expect(response.body.userId).toBe(USER_ID);
  expect(User.findById).toHaveBeenCalledWith(USER_ID);
});

test("TC18: Reject missing Authorization header", async () => {
  const response = await request(app).get("/protected");

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC19: Reject malformed Bearer header", async () => {
  const response = await request(app)
    .get("/protected")
    .set("Authorization", `BearerInvalid ${tokenFor()}`);

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC20: Reject invalid JWT", async () => {
  const response = await authenticatedRequest("invalid-token");

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC21: Reject expired JWT", async () => {
  const token = tokenFor(
    { id: USER_ID },
    { expiresIn: -60 }
  );

  const response = await authenticatedRequest(token);

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC22: Reject JWT with invalid user ID", async () => {
  const token = tokenFor({ id: "invalid-id" });

  const response = await authenticatedRequest(token);

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC23: Reject JWT without expiration claim", async () => {
  const token = tokenFor({ id: USER_ID }, {});

  const response = await authenticatedRequest(token);

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC24: Reject nonexistent user", async () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(null),
  });

  const response = await authenticatedRequest(tokenFor());

  expect(response.status).toBe(401);
});

test("TC25: Reject JWT signed with wrong secret", async () => {
  const token = tokenFor(
    { id: USER_ID },
    { expiresIn: "1h" },
    "incorrect-secret"
  );

  const response = await authenticatedRequest(token);

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC26: Reject unsupported JWT algorithm", async () => {
  const token = tokenFor(
    { id: USER_ID },
    {
      algorithm: "HS384",
      expiresIn: "1h",
    }
  );

  const response = await authenticatedRequest(token);

  expect(response.status).toBe(401);
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC27: Handle database lookup failure", async () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockRejectedValue(
      new Error("Database unavailable")
    ),
  });

  const response = await authenticatedRequest(tokenFor());

  expect(response.status).toBe(500);
});

test("TC28: Exclude password from database query", async () => {
  const select = jest.fn().mockResolvedValue({
    _id: USER_ID,
  });

  User.findById.mockReturnValue({ select });

  const response = await authenticatedRequest(tokenFor());

  expect(response.status).toBe(200);
  expect(select).toHaveBeenCalledWith("-password");
});

test("TC29: Generate valid HS256 token with expiration", () => {
  const token = generateToken(USER_ID);

  const decoded = jwt.verify(token, SECRET, {
    algorithms: ["HS256"],
  });

  expect(decoded.id).toBe(USER_ID);
  expect(decoded.exp).toBeGreaterThan(decoded.iat);
  expect(decoded.exp - decoded.iat).toBe(7 * 24 * 60 * 60);
});

test("TC30: Accept application-generated JWT", async () => {
  const response = await authenticatedRequest(
    generateToken(USER_ID)
  );

  expect(response.status).toBe(200);
  expect(response.body.userId).toBe(USER_ID);
});
