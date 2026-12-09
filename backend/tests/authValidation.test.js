const express = require("express");
const request = require("supertest");

jest.mock("../controllers/authController", () => ({
  register: jest.fn((req, res) =>
    res.status(201).json({
      name: req.body.name,
      email: req.body.email,
      year: req.body.year,
    })
  ),

  login: jest.fn((req, res) =>
    res.status(200).json({
      email: req.body.email,
    })
  ),

  getProfile: jest.fn((req, res) =>
    res.status(200).json({})
  ),

  updateProfile: jest.fn((req, res) =>
    res.status(200).json(req.body)
  ),
}));

jest.mock("../middleware/authMiddleware", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: "507f1f77bcf86cd799439011",
    };
    next();
  },
}));

const controller = require("../controllers/authController");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", require("../routes/authRoutes"));
app.use("/api/users", require("../routes/userRoutes"));

const validUser = {
  name: "Test Student",
  email: "student@example.com",
  password: "TestPassword123",
  university: "University of Ruhuna",
};

const register = (data) =>
  request(app).post("/api/auth/register").send(data);

const login = (data) =>
  request(app).post("/api/auth/login").send(data);

const profile = (data) =>
  request(app).put("/api/users/profile").send(data);

beforeEach(() => {
  jest.clearAllMocks();
});

test("TC31: Accept valid registration", async () => {
  const response = await register(validUser);

  expect(response.status).toBe(201);
  expect(controller.register).toHaveBeenCalledTimes(1);
});

test("TC32: Reject missing name", async () => {
  const { name, ...data } = validUser;

  const response = await register(data);

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC33: Reject whitespace-only name", async () => {
  const response = await register({
    ...validUser,
    name: "   ",
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC34: Reject invalid email", async () => {
  const response = await register({
    ...validUser,
    email: "invalid-email",
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC35: Normalize email and name", async () => {
  const response = await register({
    ...validUser,
    name: "  Test Student  ",
    email: "  STUDENT@EXAMPLE.COM  ",
  });

  expect(response.status).toBe(201);
  expect(response.body.name).toBe("Test Student");
  expect(response.body.email).toBe("student@example.com");
});

test("TC36: Reject short registration password", async () => {
  const response = await register({
    ...validUser,
    password: "123",
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC37: Reject password exceeding bcrypt byte limit", async () => {
  const response = await register({
    ...validUser,
    password: "a".repeat(73),
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC38: Reject oversized multibyte password", async () => {
  const response = await register({
    ...validUser,
    password: "😀".repeat(19),
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC39: Reject object-valued registration email", async () => {
  const response = await register({
    ...validUser,
    email: { $ne: null },
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC40: Reject object-valued registration password", async () => {
  const response = await register({
    ...validUser,
    password: { $ne: null },
  });

  expect(response.status).toBe(400);
  expect(controller.register).not.toHaveBeenCalled();
});

test("TC41: Accept valid login input", async () => {
  const response = await login({
    email: validUser.email,
    password: validUser.password,
  });

  expect(response.status).toBe(200);
  expect(controller.login).toHaveBeenCalledTimes(1);
});

test("TC42: Reject object-valued login email", async () => {
  const response = await login({
    email: { $ne: null },
    password: validUser.password,
  });

  expect(response.status).toBe(400);
  expect(controller.login).not.toHaveBeenCalled();
});

test("TC43: Reject object-valued login password", async () => {
  const response = await login({
    email: validUser.email,
    password: { $ne: null },
  });

  expect(response.status).toBe(400);
  expect(controller.login).not.toHaveBeenCalled();
});

test("TC44: Reject array-valued login email", async () => {
  const response = await login({
    email: [validUser.email],
    password: validUser.password,
  });

  expect(response.status).toBe(400);
  expect(controller.login).not.toHaveBeenCalled();
});

test("TC45: Reject empty login password", async () => {
  const response = await login({
    email: validUser.email,
    password: "",
  });

  expect(response.status).toBe(400);
  expect(controller.login).not.toHaveBeenCalled();
});

test("TC46: Reject nested URL-encoded login input", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .type("form")
    .send("email%5B%24ne%5D=x&password=TestPassword123");

  expect(response.status).toBe(400);
  expect(controller.login).not.toHaveBeenCalled();
});

test("TC47: Accept valid profile update", async () => {
  const response = await profile({
    name: "Updated Student",
    university: "University of Ruhuna",
    degree: "Computer Engineering",
    year: 3,
    theme: "dark",
  });

  expect(response.status).toBe(200);
  expect(controller.updateProfile).toHaveBeenCalledTimes(1);
});

test("TC48: Convert frontend year string to integer", async () => {
  const response = await profile({
    year: "3",
  });

  expect(response.status).toBe(200);
  expect(response.body.year).toBe(3);
});

test("TC49: Reject invalid academic year", async () => {
  const response = await profile({
    year: 8,
  });

  expect(response.status).toBe(400);
  expect(controller.updateProfile).not.toHaveBeenCalled();
});

test("TC50: Reject invalid theme", async () => {
  const response = await profile({
    theme: "invalid-theme",
  });

  expect(response.status).toBe(400);
  expect(controller.updateProfile).not.toHaveBeenCalled();
});

test("TC51: Reject object-valued profile field", async () => {
  const response = await profile({
    university: { $ne: null },
  });

  expect(response.status).toBe(400);
  expect(controller.updateProfile).not.toHaveBeenCalled();
});

test("TC52: Reject oversized profile image value", async () => {
  const response = await profile({
    profileImage: "x".repeat(2049),
  });

  expect(response.status).toBe(400);
  expect(controller.updateProfile).not.toHaveBeenCalled();
});

test("TC53: Reject invalid profile password", async () => {
  const response = await profile({
    password: "123",
  });

  expect(response.status).toBe(400);
  expect(controller.updateProfile).not.toHaveBeenCalled();
});

test("TC54: Do not expose password in validation errors", async () => {
  const password = "a".repeat(73);

  const response = await register({
    ...validUser,
    password,
  });

  expect(response.status).toBe(400);
  expect(JSON.stringify(response.body)).not.toContain(password);
  expect(controller.register).not.toHaveBeenCalled();
});
