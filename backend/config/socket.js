const { Server } = require("socket.io");
const authenticateSocket = require("../middleware/socketAuthMiddleware");

const configureSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
    },
  });

  // Socket.IO: rooms per user for targeted notifications
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    let expiryTimer;

    const enforceExpiry = () => {
      const remaining = socket.data.expiresAt - Date.now();

      if (remaining <= 0) {
        socket.disconnect(true);
        return;
      }

      expiryTimer = setTimeout(
        enforceExpiry,
        Math.min(remaining, 2147483647)
      );
    };

    socket.once("disconnect", () => {
      clearTimeout(expiryTimer);
    });

    enforceExpiry();

    if (socket.connected) {
      socket.join(socket.data.userId);
    }
  });

  return io;
};

module.exports = configureSocket;
