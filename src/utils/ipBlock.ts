type Listener = () => void;

let blockedMessage: string | null = null;
const listeners = new Set<Listener>();

export const IP_BLOCKED_DEFAULT_MESSAGE = "Access denied. Your IP is not whitelisted.";

export const setIpBlocked = (message: string) => {
  if (blockedMessage === message) return;
  blockedMessage = message;
  listeners.forEach((l) => l());
};

export const getIpBlocked = () => blockedMessage;

export const subscribeIpBlocked = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const isIpBlockedResponse = (data: unknown): data is { message?: string } =>
  !!data &&
  typeof data === "object" &&
  (data as { code?: unknown }).code === "NET_ERROR" &&
  (data as { success?: unknown }).success === false;
