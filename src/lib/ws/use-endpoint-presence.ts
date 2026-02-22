import { useEffect, useMemo, useRef, useState } from "react";

interface PresenceUser {
  user_id: string;
  email: string;
  editing_field: string | null;
  last_seen: string;
}

type PresenceMessage =
  | { type: "presence"; payload: PresenceUser }
  | { type: "presence:leave"; payload: { user_id: string } };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPresenceMessage(value: unknown): value is PresenceMessage {
  if (!isRecord(value)) {
    return false;
  }

  if (value.type === "presence" && isRecord(value.payload)) {
    return typeof value.payload.user_id === "string" && typeof value.payload.email === "string";
  }

  if (value.type === "presence:leave" && isRecord(value.payload)) {
    return typeof value.payload.user_id === "string";
  }

  return false;
}

function buildWebSocketUrl(endpointId: string, token: string): string {
  const configured = import.meta.env.VITE_WS_URL as string | undefined;
  if (configured) {
    return `${configured.replace(/\/$/, "")}/ws/endpoints/${endpointId}?token=${encodeURIComponent(token)}`;
  }

  const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:8000/api/v1";
  const wsBase = apiUrl.replace(/^http/, "ws");
  return `${wsBase.replace(/\/$/, "")}/ws/endpoints/${endpointId}?token=${encodeURIComponent(token)}`;
}

export function useEndpointPresence(endpointId: string | undefined, token: string | undefined) {
  const socketRef = useRef<WebSocket | null>(null);
  const [peers, setPeers] = useState<Record<string, PresenceUser>>({});
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!endpointId || !token) {
      return;
    }

    const socket = new WebSocket(buildWebSocketUrl(endpointId, token));
    socketRef.current = socket;

    socket.onopen = () => {
      setConnected(true);
      socket.send(JSON.stringify({ type: "presence", editing_field: null }));
    };

    socket.onclose = () => {
      setConnected(false);
    };

    socket.onmessage = (event: MessageEvent<string>) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(event.data);
      } catch {
        return;
      }

      if (!isPresenceMessage(parsed)) {
        return;
      }

      if (parsed.type === "presence") {
        setPeers((prev) => ({ ...prev, [parsed.payload.user_id]: parsed.payload }));
      }

      if (parsed.type === "presence:leave") {
        setPeers((prev) => {
          const next = { ...prev };
          delete next[parsed.payload.user_id];
          return next;
        });
      }
    };

    return () => {
      socket.close();
      socketRef.current = null;
      setPeers({});
    };
  }, [endpointId, token]);

  const sendPresence = (editingField: string | null): void => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    socketRef.current.send(JSON.stringify({ type: "presence", editing_field: editingField }));
  };

  const sendEdit = (editingField: string, data: Record<string, unknown>): void => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    socketRef.current.send(JSON.stringify({ type: "edit", editing_field: editingField, data }));
  };

  return {
    connected,
    peers: useMemo(() => Object.values(peers), [peers]),
    sendPresence,
    sendEdit
  };
}
