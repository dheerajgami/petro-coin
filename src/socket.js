import { Server } from "socket.io";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // Allows any origin in development. You can restrict this to allowedOrigins in production.
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("🔌 A new user connected:", socket.id);

    // Join admin_room by default to support unauthenticated socket listeners
    socket.join('admin_room');
    console.log(`User ${socket.id} joined admin_room by default`);

    const { userId, role } = socket.handshake.query || {};

    if (userId) {
      socket.join(`room_${userId}`);
      console.log(`User ${socket.id} joined room_${userId}`);
    }

    if (role === 'admin' || role === 'superadmin') {
      socket.join('admin_room');
      console.log(`User ${socket.id} joined admin_room`);
    } else if (role) {
      socket.join(`role_${role}`);
    }

    // Example of sending a message
    socket.emit("welcome_message", { message: "You are live connected!" });

    socket.on("disconnect", () => {
      console.log("❌ User disconnected:", socket.id);
    });
  });

  return io;
};

export const getIo = () => {
  if (!io) {
    throw new Error("Socket.io has not been initialized!");
  }
  return io;
};
