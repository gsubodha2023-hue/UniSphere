const jwt = require("jsonwebtoken");

jest.mock("../models/User", () => ({
  findById: jest.fn(),
}));

const User = require("../models/User");
const authenticateSocket = require(
  "../middleware/socketAuthMiddleware"
);

const SECRET = "local-test-secret-not-for-production";
const USER_ID = "507f1f77bcf86cd799439011";

const createToken = (id = USER_ID, expiresIn = "1h") =>
  jwt.sign({ id }, SECRET, { expiresIn });

const createSocket = (token) => ({
  handshake: {
    auth: { token },
  },
  data: {},
});

beforeEach(() => {
  jest.clearAllMocks();

  process.env.JWT_SECRET = SECRET;

  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue({
      _id: USER_ID,
    }),
  });
});

test("TC01: Accept valid JWT", async () => {
  const socket = createSocket(createToken());
  const next = jest.fn();

  await authenticateSocket(socket, next);

  expect(next).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith();
  expect(socket.data.userId).toBe(USER_ID);
  expect(socket.data.expiresAt).toBeGreaterThan(Date.now());
});

test("TC02: Reject missing JWT", async () => {
  const next = jest.fn();

  await authenticateSocket(createSocket(undefined), next);

  expect(next).toHaveBeenCalledWith(expect.any(Error));
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC03: Reject invalid JWT", async () => {
  const next = jest.fn();

  await authenticateSocket(createSocket("invalid-token"), next);

  expect(next).toHaveBeenCalledWith(expect.any(Error));
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC04: Reject expired JWT", async () => {
  const next = jest.fn();

  await authenticateSocket(
    createSocket(createToken(USER_ID, -60)),
    next
  );

  expect(next).toHaveBeenCalledWith(expect.any(Error));
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC05: Reject invalid user ID", async () => {
  const next = jest.fn();

  await authenticateSocket(
    createSocket(createToken("invalid-user-id")),
    next
  );

  expect(next).toHaveBeenCalledWith(expect.any(Error));
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC06: Reject nonexistent user", async () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue(null),
  });

  const next = jest.fn();

  await authenticateSocket(createSocket(createToken()), next);

  expect(next).toHaveBeenCalledWith(expect.any(Error));
});

test("TC07: Reject JWT signed with wrong secret", async () => {
  const token = jwt.sign(
    { id: USER_ID },
    "different-test-secret",
    { expiresIn: "1h" }
  );

  const next = jest.fn();

  await authenticateSocket(createSocket(token), next);

  expect(next).toHaveBeenCalledWith(expect.any(Error));
  expect(User.findById).not.toHaveBeenCalled();
});

test("TC08: Reject database lookup failure", async () => {
  User.findById.mockReturnValue({
    select: jest.fn().mockRejectedValue(
      new Error("Database unavailable")
    ),
  });

  const next = jest.fn();

  await authenticateSocket(createSocket(createToken()), next);

  expect(next).toHaveBeenCalledWith(expect.any(Error));
});

test("TC09: Reject unsupported JWT algorithm", async () => {
  const token = jwt.sign(
    { id: USER_ID },
    SECRET,
    {
      algorithm: "HS384",
      expiresIn: "1h",
    }
  );

  const next = jest.fn();

  await authenticateSocket(createSocket(token), next);

  expect(next).toHaveBeenCalledWith(expect.any(Error));
  expect(User.findById).not.toHaveBeenCalled();
});
