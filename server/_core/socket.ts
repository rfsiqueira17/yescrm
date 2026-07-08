import { Server as SocketIOServer } from "socket.io";
import type { Server as HTTPServer } from "http";
import type { TrpcContext } from "./context";

export interface SocketContext {
  userId: number;
  franchiseId: number;
  socketId: string;
}

// Armazena conexões ativas por franquia
const franchiseConnections = new Map<number, Set<string>>();

export function initializeSocket(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NODE_ENV === "production" ? undefined : "*",
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  // Middleware de autenticação
  io.use((socket, next) => {
    const franchiseId = socket.handshake.auth.franchiseId;
    const userId = socket.handshake.auth.userId;

    if (!franchiseId || !userId) {
      return next(new Error("Autenticação falhou"));
    }

    socket.data.franchiseId = franchiseId;
    socket.data.userId = userId;
    socket.data.socketId = socket.id;

    next();
  });

  io.on("connection", (socket) => {
    const franchiseId = socket.data.franchiseId as number;

    // Adiciona socket à sala da franquia
    socket.join(`franchise:${franchiseId}`);

    // Registra conexão
    if (!franchiseConnections.has(franchiseId)) {
      franchiseConnections.set(franchiseId, new Set());
    }
    franchiseConnections.get(franchiseId)!.add(socket.id);

    console.log(
      `[Socket] Usuário ${socket.data.userId} conectado na franquia ${franchiseId}`
    );

    // Eventos de leads
    socket.on("lead:create", (data) => {
      io.to(`franchise:${franchiseId}`).emit("lead:created", data);
    });

    socket.on("lead:update", (data) => {
      io.to(`franchise:${franchiseId}`).emit("lead:updated", data);
    });

    socket.on("lead:delete", (data) => {
      io.to(`franchise:${franchiseId}`).emit("lead:deleted", data);
    });

    socket.on("lead:move", (data) => {
      io.to(`franchise:${franchiseId}`).emit("lead:moved", data);
    });

    // Eventos de observações
    socket.on("observation:create", (data) => {
      io.to(`franchise:${franchiseId}`).emit("observation:created", data);
    });

    socket.on("observation:delete", (data) => {
      io.to(`franchise:${franchiseId}`).emit("observation:deleted", data);
    });

    // Eventos de listas
    socket.on("list:create", (data) => {
      io.to(`franchise:${franchiseId}`).emit("list:created", data);
    });

    socket.on("list:update", (data) => {
      io.to(`franchise:${franchiseId}`).emit("list:updated", data);
    });

    socket.on("list:delete", (data) => {
      io.to(`franchise:${franchiseId}`).emit("list:deleted", data);
    });

    // Desconexão
    socket.on("disconnect", () => {
      const connections = franchiseConnections.get(franchiseId);
      if (connections) {
        connections.delete(socket.id);
        if (connections.size === 0) {
          franchiseConnections.delete(franchiseId);
        }
      }
      console.log(
        `[Socket] Usuário ${socket.data.userId} desconectado da franquia ${franchiseId}`
      );
    });
  });

  return io;
}

export function getActiveConnections(franchiseId: number): number {
  return franchiseConnections.get(franchiseId)?.size ?? 0;
}
