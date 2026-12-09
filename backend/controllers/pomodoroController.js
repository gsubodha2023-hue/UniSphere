const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const PomodoroSession = require("../models/PomodoroSession");
const Task = require("../models/Task");

// Log a completed pomodoro session
const logSession = asyncHandler(async (req, res) => {
  const {
    task = null,
    durationMinutes,
    type = "focus",
  } = req.body;

  if (
    typeof durationMinutes !== "number" ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > 1440
  ) {
    return res.status(400).json({
      message: "Duration must be an integer between 1 and 1440 minutes",
    });
  }

  if (!["focus", "break"].includes(type)) {
    return res.status(400).json({
      message: "Invalid session type",
    });
  }

  if (task !== null) {
    if (
      typeof task !== "string" ||
      !mongoose.isObjectIdOrHexString(task)
    ) {
      return res.status(400).json({
        message: "Invalid task ID",
      });
    }

    const ownedTask = await Task.exists({
      _id: task,
      user: req.user._id,
    });

    if (!ownedTask) {
      return res.status(404).json({
        message: "Task not found",
      });
    }
  }

  const session = await PomodoroSession.create({
    user: req.user._id,
    task,
    durationMinutes,
    type,
  });

  return res.status(201).json(session);
});

// Get productivity analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const { days = "7" } = req.query;

  if (
    typeof days !== "string" ||
    !/^[0-9]{1,3}$/.test(days) ||
    Number(days) < 1 ||
    Number(days) > 365
  ) {
    return res.status(400).json({
      message: "Days must be an integer between 1 and 365",
    });
  }

  const since = new Date();
  since.setDate(since.getDate() - Number(days));

  const sessions = await PomodoroSession.find({
    user: req.user._id,
    type: "focus",
    completedAt: { $gte: since },
  }).sort({ completedAt: 1 });

  const totalMinutes = sessions.reduce(
    (sum, session) => sum + session.durationMinutes,
    0
  );

  const totalSessions = sessions.length;

  const byDay = {};

  sessions.forEach((session) => {
    const key = session.completedAt
      .toISOString()
      .slice(0, 10);

    byDay[key] =
      (byDay[key] || 0) + session.durationMinutes;
  });

  return res.json({
    totalMinutes,
    totalSessions,
    byDay,
    sessions,
  });
});

module.exports = { logSession, getAnalytics };
