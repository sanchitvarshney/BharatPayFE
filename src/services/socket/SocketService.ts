import { showToast } from "@/utils/toasterContext";
import { getToken } from "@/utils/tokenUtills";
import { io, Socket } from "socket.io-client";

interface ISocketService {
  socket: Socket | null;
  connect: () => void;
  disconnect: () => void;
  on: <T>(event: string, callback: (data: T) => void) => void;
  off: (event: string) => void;
  emit: <T>(event: string, data: T) => void;
  isConnected: () => boolean;
}

class SocketService implements ISocketService {
  socket: Socket | null = null;
  isLoading = false;
  constructor(private url: string) {}

  connect() {
    if (this.socket?.connected) return;
    this.isLoading = true; 
    this.socket = io(this.url, {
      transports: ["websocket"],
      auth: { authorization: getToken() },
    });

    this.socket.on("connect", () => {
      console.log("Socket connected:", this.socket?.id)
      this.isLoading = false;
    });
    this.socket.on("disconnect", () => {
      console.log("Socket disconnected")
      this.isLoading = false;
    });

    this.socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      this.isLoading = false; 
    });
    // The server also sends confirmations (e.g. "Request Sent Successfully") on this event,
    // so pick the toast colour from the payload instead of always showing an error.
    this.socket.on("error_msg", (payload: unknown) => {
      const isObject = !!payload && typeof payload === "object";
      const obj = (isObject ? payload : {}) as Record<string, unknown>;
      const message = String(
        isObject ? obj.message ?? obj.msg ?? JSON.stringify(payload) : payload ?? "",
      );
      const isSuccess =
        typeof obj.success === "boolean"
          ? obj.success
          : /\bsuccess(ful(ly)?)?\b/i.test(message);
      showToast(message, isSuccess ? "success" : "error");
    });
  
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }

  on<T>(event: string, callback: (data: T) => void) {
    this.socket?.on(event, callback);
  }

  off(event: string) {
    this.socket?.off(event);
  }

  emit<T>(event: string, data: T) {
    this.socket?.emit(event, data);
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
  refreshConnection() {
    console.log("Refreshing socket connection...");
    this.disconnect();
    this.connect();
  }
}

export const socketService = new SocketService(import.meta.env.VITE_SOKET_URL);
