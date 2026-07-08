import { useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "@/_core/hooks/useAuth";

export interface SocketEvents {
  "lead:created": (data: any) => void;
  "lead:updated": (data: any) => void;
  "lead:deleted": (data: any) => void;
  "lead:moved": (data: any) => void;
  "observation:created": (data: any) => void;
  "observation:deleted": (data: any) => void;
  "list:created": (data: any) => void;
  "list:updated": (data: any) => void;
  "list:deleted": (data: any) => void;
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Obter franchiseId do localStorage
    const franchiseData = localStorage.getItem("franchise");
    const franchiseId = franchiseData ? JSON.parse(franchiseData).franchiseId : null;

    if (!franchiseId) return;

    // Conectar ao Socket.IO
    const socket = io(window.location.origin, {
      auth: {
        userId: user.id,
        franchiseId,
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on("connect", () => {
      console.log("[Socket] Conectado ao servidor");
    });

    socket.on("disconnect", () => {
      console.log("[Socket] Desconectado do servidor");
    });

    socket.on("connect_error", (error) => {
      console.error("[Socket] Erro de conexão:", error);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const emit = useCallback(
    (event: keyof SocketEvents, data: any) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit(event, data);
      }
    },
    []
  );

  const on = useCallback(
    (event: keyof SocketEvents, callback: (data: any) => void) => {
      if (socketRef.current) {
        socketRef.current.on(event, callback);
        return () => {
          socketRef.current?.off(event, callback);
        };
      }
      return undefined;
    },
    []
  );

  return {
    socket: socketRef.current,
    emit,
    on,
    isConnected: socketRef.current?.connected ?? false,
  };
}
