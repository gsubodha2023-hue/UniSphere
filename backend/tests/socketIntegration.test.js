const http = require("http");
const jwt = require("jsonwebtoken");
const { io: createClient } = require("socket.io-client");

jest.mock("../models/User", () => ({
  findById: jest.fn(),
}));

const User = require("../models/User");
const configureSocket = require("../config/socket");

const SECRET = "isolated-integration-test-secret";
const USER_A = "507f1f77bcf86cd799439011";
const USER_B = "507f1f77bcf86cd799439012";

let server;
let io;
let url;
let clients;

const tokenFor = (id, expiresIn = "1h") =>
  jwt.sign({ id }, SECRET, { expiresIn });

const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const waitForEvent = (socket, event, timeout = 5000) =>
  new Promise((resolve, reject) => {
    const handler = (data) => {
      clearTimeout(timer);
      resolve(data);
    };

    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timeout waiting for ${event}`));
    }, timeout);

    socket.once(event, handler);
  });

const newClient = (token) => {
  const client = createClient(url, {
    transports: ["websocket"],
    auth: { token },
    autoConnect: false,
    reconnection: false,
    forceNew: true,
    timeout: 3000,
  });

  clients.push(client);
  return client;
};

const connect = async (token) => {
  const client = newClient(token);
  const connected = waitForEvent(client, "connect");

  client.connect();
  await connected;

  return client;
};

beforeEach(async () => {
  process.env.JWT_SECRET = SECRET;

  clients = [];

  User.findById.mockImplementation((id) => ({
    select: jest.fn().mockResolvedValue(
      [USER_A, USER_B].includes(id)
        ? { _id: id }
        : null
    ),
  }));

  server = http.createServer();
  io = configureSocket(server);

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  url = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  clients.forEach((client) => client.disconnect());

  await new Promise((resolve) => io.close(resolve));

  jest.clearAllMocks();
});

test("TC10: Accept authenticated WebSocket connection", async () => {
  const client = await connect(tokenFor(USER_A));

  expect(client.connected).toBe(true);
  expect(client.io.engine.transport.name).toBe("websocket");

  const socket = io.sockets.sockets.get(client.id);

  expect(socket.data.userId).toBe(USER_A);
  expect(socket.rooms.has(USER_A)).toBe(true);
});

test("TC11: Reject unauthenticated WebSocket connection", async () => {
  const client = newClient(undefined);

  const rejected = waitForEvent(client, "connect_error");

  client.connect();

  const error = await rejected;

  expect(error.message).toBe("Authentication required");
  expect(client.connected).toBe(false);
  expect(io.sockets.sockets.size).toBe(0);
});

test("TC12: Prevent unauthorized room joining", async () => {
  const client = await connect(tokenFor(USER_A));

  client.emit("join", USER_B);

  await wait(200);

  const socket = io.sockets.sockets.get(client.id);

  expect(socket.rooms.has(USER_A)).toBe(true);
  expect(socket.rooms.has(USER_B)).toBe(false);
});

test("TC13: Deliver private notification to authorized user", async () => {
  const client = await connect(tokenFor(USER_A));

  const received = waitForEvent(client, "notification");

  const notification = {
    type: "deadline",
    title: "Test reminder",
  };

  io.to(USER_A).emit("notification", notification);

  expect(await received).toEqual(notification);
});

test("TC14: Prevent cross-user notification delivery", async () => {
  const clientA = await connect(tokenFor(USER_A));
  const clientB = await connect(tokenFor(USER_B));

  const receivedByA = jest.fn();

  clientA.on("notification", receivedByA);
  clientA.emit("join", USER_B);

  await wait(200);

  const receivedByB = waitForEvent(clientB, "notification");

  const notification = {
    title: "Private reminder for user B",
  };

  io.to(USER_B).emit("notification", notification);

  expect(await receivedByB).toEqual(notification);

  await wait(200);

  expect(receivedByA).not.toHaveBeenCalled();
});

test("TC15: Disconnect active socket when JWT expires", async () => {
  const client = await connect(tokenFor(USER_A, 3));

  const socketId = client.id;

  const reason = await waitForEvent(
    client,
    "disconnect",
    6000
  );

  expect(reason).toBe("io server disconnect");
  expect(client.connected).toBe(false);
  expect(io.sockets.sockets.has(socketId)).toBe(false);
  expect(io.sockets.adapter.rooms.has(USER_A)).toBe(false);
}, 10000);

test("TC16: Authenticate again after reconnecting", async () => {
  const client = await connect(tokenFor(USER_A));

  const oldId = client.id;

  client.disconnect();

  const connected = waitForEvent(client, "connect");

  client.connect();

  await connected;

  expect(client.connected).toBe(true);
  expect(client.id).not.toBe(oldId);

  const socket = io.sockets.sockets.get(client.id);

  expect(socket.data.userId).toBe(USER_A);
  expect(socket.rooms.has(USER_A)).toBe(true);
  expect(User.findById).toHaveBeenCalledTimes(2);
});
