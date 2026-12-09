const express = require("express");
const request = require("supertest");

jest.mock("../controllers/authController", () => ({
  login: jest.fn((req, res) => {
    res.status(200).json({ success: true });
  }),
  register: jest.fn((req, res) => {
    res.status(201).json({ success: true });
  }),
}));

let app;
let controllers;

beforeEach(() => {
  jest.resetModules();

  controllers = require("../controllers/authController");

  app = express();
  app.use(express.json());

  app.use(
    "/api/auth",
    require("../routes/authRoutes")
  );

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });
});

const login = (email = "student@example.com") =>
  request(app)
    .post("/api/auth/login")
    .send({
      email,
      password: "TestPassword123",
    });

const register = (email = "student@example.com") =>
  request(app)
    .post("/api/auth/register")
    .send({
      name: "Test Student",
      email,
      password: "TestPassword123",
    });

test("TC64: Allow login within account limit", async () => {
  for (let i = 0; i < 10; i++) {
    const response = await login();
    expect(response.status).toBe(200);
  }

  expect(controllers.login).toHaveBeenCalledTimes(10);
});

test("TC65: Block login exceeding account limit", async () => {
  for (let i = 0; i < 10; i++) {
    await login();
  }

  const response = await login();

  expect(response.status).toBe(429);
  expect(response.body.message).toBeDefined();
  expect(response.headers["retry-after"]).toBeDefined();
  expect(controllers.login).toHaveBeenCalledTimes(10);
});

test("TC66: Apply limit to normalized email", async () => {
  for (let i = 0; i < 10; i++) {
    await login("STUDENT@EXAMPLE.COM");
  }

  const response = await login(" student@example.com ");

  expect(response.status).toBe(429);
});

test("TC67: Maintain separate account limits", async () => {
  for (let i = 0; i < 10; i++) {
    await login();
  }

  expect((await login()).status).toBe(429);

  const response = await login("another@example.com");

  expect(response.status).toBe(200);
});

test("TC68: Allow registration within limit", async () => {
  for (let i = 0; i < 5; i++) {
    expect((await register()).status).toBe(201);
  }
});

test("TC69: Block excessive registration", async () => {
  for (let i = 0; i < 5; i++) {
    await register();
  }

  expect((await register()).status).toBe(429);
  expect(controllers.register).toHaveBeenCalledTimes(5);
});

test("TC70: Keep login and registration limits separate", async () => {
  for (let i = 0; i < 10; i++) {
    await login();
  }

  expect((await login()).status).toBe(429);
  expect((await register()).status).toBe(201);
});

test("TC71: Reject invalid input before controller", async () => {
  const response = await login("invalid-email");

  expect(response.status).toBe(400);
  expect(controllers.login).not.toHaveBeenCalled();
});

test("TC72: Enforce global login request limit", async () => {
  for (let i = 0; i < 300; i++) {
    const response = await login(`student${i}@example.com`);
    expect(response.status).toBe(200);
  }

  const response = await login("new@example.com");

  expect(response.status).toBe(429);
  expect(controllers.login).toHaveBeenCalledTimes(300);
}, 30000);

test("TC73: Enforce global registration limit", async () => {
  for (let i = 0; i < 100; i++) {
    const response = await register(`student${i}@example.com`);
    expect(response.status).toBe(201);
  }

  const response = await register("new@example.com");

  expect(response.status).toBe(429);
  expect(controllers.register).toHaveBeenCalledTimes(100);
}, 30000);

test("TC74: Count invalid requests in global limit", async () => {
  for (let i = 0; i < 300; i++) {
    const response = await login("invalid-email");
    expect(response.status).toBe(400);
  }

  expect((await login()).status).toBe(429);
  expect(controllers.login).not.toHaveBeenCalled();
}, 30000);

test("TC75: Keep health endpoint available", async () => {
  for (let i = 0; i < 10; i++) {
    await login();
  }

  expect((await login()).status).toBe(429);

  const response = await request(app).get("/api/health");

  expect(response.status).toBe(200);
  expect(response.body.status).toBe("ok");
});
