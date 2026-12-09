const express = require("express");
const request = require("supertest");

jest.mock("../models/Task", () => ({
  exists: jest.fn(),
}));

jest.mock("../models/PomodoroSession", () => ({
  create: jest.fn(),
  find: jest.fn(),
}));

const Task = require("../models/Task");
const PomodoroSession = require("../models/PomodoroSession");

const {
  logSession,
  getAnalytics,
} = require("../controllers/pomodoroController");

const USER_ID = "507f1f77bcf86cd799439011";
const TASK_ID = "507f1f77bcf86cd799439012";

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  req.user = { _id: USER_ID };
  next();
});

app.post("/api/pomodoro", logSession);
app.get("/api/pomodoro/analytics", getAnalytics);

app.use((err, req, res, next) => {
  res.status(500).json({
    message: "Internal server error",
  });
});

beforeEach(() => {
  jest.resetAllMocks();

  Task.exists.mockResolvedValue({
    _id: TASK_ID,
  });

  PomodoroSession.create.mockImplementation(
    async (data) => ({
      _id: "507f1f77bcf86cd799439013",
      ...data,
    })
  );

  PomodoroSession.find.mockReturnValue({
    sort: jest.fn().mockResolvedValue([]),
  });
});

const log = (data = {}) =>
  request(app)
    .post("/api/pomodoro")
    .send({
      durationMinutes: 25,
      type: "focus",
      ...data,
    });

test("TC76: Allow session without linked task", async () => {
  const response = await log();

  expect(response.status).toBe(201);
  expect(response.body.task).toBeNull();
  expect(Task.exists).not.toHaveBeenCalled();
});

test("TC77: Allow task owned by authenticated user", async () => {
  const response = await log({ task: TASK_ID });

  expect(response.status).toBe(201);

  expect(Task.exists).toHaveBeenCalledWith({
    _id: TASK_ID,
    user: USER_ID,
  });
});

test("TC78: Reject task not owned by user", async () => {
  Task.exists.mockResolvedValue(null);

  const response = await log({ task: TASK_ID });

  expect(response.status).toBe(404);
  expect(PomodoroSession.create)
    .not.toHaveBeenCalled();
});

test("TC79: Reject invalid task ID", async () => {
  const response = await log({
    task: "invalid-id",
  });

  expect(response.status).toBe(400);
  expect(Task.exists).not.toHaveBeenCalled();
});

test("TC80: Reject object-valued task ID", async () => {
  const response = await log({
    task: { $ne: null },
  });

  expect(response.status).toBe(400);
  expect(Task.exists).not.toHaveBeenCalled();
});

test("TC81: Reject negative duration", async () => {
  expect(
    (await log({ durationMinutes: -5 })).status
  ).toBe(400);
});

test("TC82: Reject zero duration", async () => {
  expect(
    (await log({ durationMinutes: 0 })).status
  ).toBe(400);
});

test("TC83: Reject string duration", async () => {
  expect(
    (await log({ durationMinutes: "25" })).status
  ).toBe(400);
});

test("TC84: Reject excessive duration", async () => {
  expect(
    (await log({ durationMinutes: 1441 })).status
  ).toBe(400);
});

test("TC85: Reject invalid session type", async () => {
  expect(
    (await log({ type: "invalid" })).status
  ).toBe(400);
});

test("TC86: Prevent session owner override", async () => {
  const response = await log({
    user: "507f1f77bcf86cd799439099",
  });

  expect(response.status).toBe(201);
  expect(response.body.user).toBe(USER_ID);
});

test("TC87: Allow valid analytics request", async () => {
  const response = await request(app)
    .get("/api/pomodoro/analytics?days=7");

  expect(response.status).toBe(200);

  expect(PomodoroSession.find)
    .toHaveBeenCalledWith(
      expect.objectContaining({
        user: USER_ID,
        type: "focus",
      })
    );
});

test("TC88: Reject invalid analytics days", async () => {
  const response = await request(app)
    .get("/api/pomodoro/analytics?days=abc");

  expect(response.status).toBe(400);
  expect(PomodoroSession.find)
    .not.toHaveBeenCalled();
});

test("TC89: Reject excessive analytics range", async () => {
  const response = await request(app)
    .get("/api/pomodoro/analytics?days=366");

  expect(response.status).toBe(400);
});

test("TC90: Reject object-valued analytics days", async () => {
  const response = await request(app)
    .get("/api/pomodoro/analytics?days[$ne]=7");

  expect(response.status).toBe(400);
  expect(PomodoroSession.find)
    .not.toHaveBeenCalled();
});
