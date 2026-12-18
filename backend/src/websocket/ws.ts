
import WebSocket from "ws";
import type { IncomingMessage } from "http";
import * as http from "http";
import { verifyToken } from "../utils/jwt";
import { parse } from "cookie";
import { environment } from "../config/environment";
import { areUsersConnected } from "../modules/contacts/contacts.service";
import User from "../config/database";

// Store multiple WebSocket connections for each user.
export const userSocket = new Map<string, Set<WebSocket>>();

interface WSMessage {
  type: string;
  userId?: string;
  offer?: unknown;
  answer?: unknown;
  candidate?: unknown;
  name?: string;
}

interface CallSession {
  callerId: string;
  calleeId: string;
  callerSocket: WebSocket;
  calleeSocket?: WebSocket;
}

const callSessions = new Map<string, CallSession>();

function getCallKey(callerId: string, calleeId: string): string {
  return `${callerId}:${calleeId}`;
}

function sendMessage(
  ws: WebSocket,
  data: Record<string, unknown>
): boolean {
  if (ws.readyState !== WebSocket.OPEN) return false;

  try {
    ws.send(JSON.stringify(data));
    return true;
  } catch (error) {
    console.error("WebSocket send failed:", error);
    return false;
  }
}

// Exported for backend modules that need to deliver events to a user's devices.
export function sendToUser(
  userId: string,
  data: Record<string, unknown>
): number {
  const sockets = userSocket.get(userId);

  if (!sockets) return 0;

  let delivered = 0;

  for (const socket of sockets) {
    if (sendMessage(socket, data)) delivered++;
  }

  return delivered;
}

function isUserOnline(userId: string): boolean {
  const sockets = userSocket.get(userId);

  if (!sockets) return false;

  for (const socket of sockets) {
    if (socket.readyState === WebSocket.OPEN) return true;
  }

  return false;
}

function removeSocket(userId: string, ws: WebSocket): void {
  const sockets = userSocket.get(userId);

  if (!sockets) return;

  sockets.delete(ws);

  if (sockets.size === 0) {
    userSocket.delete(userId);
    console.log(`All devices disconnected for user: ${userId}`);
  } else {
    console.log(
      `One device disconnected for user: ${userId}. Remaining devices: ${sockets.size}`
    );
  }
}

function closeSocket(
  ws: WebSocket,
  code: number,
  reason: string
): void {
  if (
    ws.readyState === WebSocket.OPEN ||
    ws.readyState === WebSocket.CONNECTING
  ) {
    ws.close(code, reason);
  }
}

// Close every active WebSocket connection belonging to a user.
// This will be used after password changes to revoke existing sessions.
export function revokeUserSockets(userId: string): void {
  const sockets = userSocket.get(userId);

  if (!sockets) return;

  for (const socket of sockets) {
    sendMessage(socket, {
      type: "auth-error",
      message: "Your session has expired. Please log in again.",
    });

    closeSocket(socket, 1008, "Session revoked");
  }
}

export function WS_SERVER(server: http.Server) {
  const wss = new WebSocket.Server({ server });

  wss.on(
    "connection",
    async (ws: WebSocket, req: IncomingMessage) => {
      // STEP 1: Validate browser origin.
      const origin = req.headers.origin;

      if (
        !origin ||
        !environment.allowedOrigins.includes(origin)
      ) {
        console.warn(
          `Rejected WebSocket connection from origin: ${origin ?? "missing"}`
        );

        closeSocket(ws, 1008, "Origin not allowed");
        return;
      }

      let authenticatedUserId: string | undefined;

      // STEP 2: Authenticate using JWT and validate token version.
      try {
        const cookies = req.headers.cookie;

        if (!cookies) {
          sendMessage(ws, {
            type: "auth-error",
            message: "No authentication cookie provided",
          });

          closeSocket(ws, 1008, "Unauthorized");
          return;
        }

        const token = parse(cookies).token;

        if (!token) {
          sendMessage(ws, {
            type: "auth-error",
            message: "Authentication token not found",
          });

          closeSocket(ws, 1008, "Unauthorized");
          return;
        }

        const decoded = verifyToken(token);

        if (!decoded.id) {
          sendMessage(ws, {
            type: "auth-error",
            message: "Invalid authentication token",
          });

          closeSocket(ws, 1008, "Invalid token");
          return;
        }

        // Verify that the user still exists in MongoDB.
        const user = await User.findById(decoded.id)
          .select("tokenVersion")
          .lean();

        if (!user) {
          sendMessage(ws, {
            type: "auth-error",
            message: "User account not found",
          });

          closeSocket(ws, 1008, "Unauthorized");
          return;
        }

        // Compare JWT version with the current database version.
        const currentTokenVersion = user.tokenVersion ?? 0;

        if (decoded.tokenVersion !== currentTokenVersion) {
          sendMessage(ws, {
            type: "auth-error",
            message: "Session expired. Please log in again.",
          });

          closeSocket(ws, 1008, "Session revoked");
          return;
        }

        authenticatedUserId = decoded.id;
      } catch (error) {
        console.error("WebSocket authentication failed:", error);

        sendMessage(ws, {
          type: "auth-error",
          message: "Authentication failed",
        });

        closeSocket(ws, 1008, "Unauthorized");
        return;
      }

      if (!authenticatedUserId) return;

      // Sender identity comes exclusively from the JWT.
      const userId = authenticatedUserId;

      // STEP 3: Register the user's device.
      let sockets = userSocket.get(userId);

      if (!sockets) {
        sockets = new Set<WebSocket>();
        userSocket.set(userId, sockets);
      }

      sockets.add(ws);

      console.log(
        `WebSocket connected: ${userId}. Active devices: ${sockets.size}`
      );

      sendMessage(ws, {
        type: "connected",
        userId,
      });

      // STEP 4: Handle incoming messages.
      ws.on("message", async (message: WebSocket.RawData) => {
        try {
          if (userSocket.get(userId)?.has(ws) !== true) {
            return;
          }

          const data = JSON.parse(
            message.toString()
          ) as WSMessage;

          const { type, userId: targetUserId } = data;

          if (
            !type ||
            typeof type !== "string" ||
            !targetUserId ||
            typeof targetUserId !== "string" ||
            targetUserId.length > 100
          ) {
            sendMessage(ws, {
              type: "error",
              message: "Invalid WebSocket message",
            });
            return;
          }

          if (targetUserId === userId) {
            sendMessage(ws, {
              type: "error",
              message: "Invalid target user",
            });
            return;
          }

          switch (type) {
            // OUTGOING CALL
            case "offer": {
              if (!data.offer) {
                sendMessage(ws, {
                  type: "error",
                  message: "Missing call offer",
                });
                return;
              }

              const authorized = await areUsersConnected(
                userId,
                targetUserId
              );

              if (!authorized) {
                sendMessage(ws, {
                  type: "error",
                  message: "You can only call accepted contacts",
                });
                return;
              }

              if (!isUserOnline(targetUserId)) {
                sendMessage(ws, {
                  type: "call-rejected",
                  message: "User is offline",
                  userId: targetUserId,
                });
                return;
              }

              const callKey = getCallKey(userId, targetUserId);

              if (callSessions.has(callKey)) {
                sendMessage(ws, {
                  type: "error",
                  message: "A call with this user is already active",
                });
                return;
              }

              callSessions.set(callKey, {
                callerId: userId,
                calleeId: targetUserId,
                callerSocket: ws,
              });

              sendToUser(targetUserId, {
                type: "offer",
                offer: data.offer,
                userId,
                name: data.name,
              });

              break;
            }

            // INCOMING CALL ANSWER
            case "answer": {
              if (!data.answer) {
                sendMessage(ws, {
                  type: "error",
                  message: "Missing call answer",
                });
                return;
              }

              const authorized = await areUsersConnected(
                userId,
                targetUserId
              );

              if (!authorized) {
                sendMessage(ws, {
                  type: "error",
                  message: "Unauthorized call participant",
                });
                return;
              }

              const callKey = getCallKey(targetUserId, userId);
              const session = callSessions.get(callKey);

              if (!session) {
                sendMessage(ws, {
                  type: "error",
                  message: "Call session not found or already ended",
                });
                return;
              }

              if (session.calleeSocket) {
                sendMessage(ws, {
                  type: "call-already-answered",
                  message: "This call was answered on another device",
                });
                return;
              }

              session.calleeSocket = ws;

              sendMessage(session.callerSocket, {
                type: "answer",
                answer: data.answer,
                userId,
              });

              break;
            }

            // ICE CANDIDATE EXCHANGE
            case "ICEcandidate": {
              if (!data.candidate) return;

              const outgoingKey = getCallKey(userId, targetUserId);
              const outgoingSession = callSessions.get(outgoingKey);

              if (outgoingSession?.callerSocket === ws) {
                if (outgoingSession.calleeSocket) {
                  sendMessage(outgoingSession.calleeSocket, {
                    type: "ICEcandidate",
                    candidate: data.candidate,
                    userId,
                  });
                }

                return;
              }

              const incomingKey = getCallKey(targetUserId, userId);
              const incomingSession = callSessions.get(incomingKey);

              if (incomingSession?.calleeSocket === ws) {
                sendMessage(incomingSession.callerSocket, {
                  type: "ICEcandidate",
                  candidate: data.candidate,
                  userId,
                });
              }

              break;
            }

            // CALL REJECTED OR ENDED
            case "call-rejected":
            case "call-ended": {
              const outgoingKey = getCallKey(userId, targetUserId);
              const incomingKey = getCallKey(targetUserId, userId);

              const outgoingSession = callSessions.get(outgoingKey);
              const incomingSession = callSessions.get(incomingKey);

              if (outgoingSession?.callerSocket === ws) {
                if (outgoingSession.calleeSocket) {
                  sendMessage(outgoingSession.calleeSocket, {
                    type,
                    userId,
                  });
                } else {
                  sendToUser(targetUserId, {
                    type,
                    userId,
                  });
                }

                callSessions.delete(outgoingKey);
                break;
              }

              if (incomingSession?.calleeSocket === ws) {
                sendMessage(incomingSession.callerSocket, {
                  type,
                  userId,
                });

                callSessions.delete(incomingKey);
              }

              break;
            }

            default: {
              sendMessage(ws, {
                type: "error",
                message: `Unsupported message type: ${type}`,
              });
            }
          }
        } catch (error) {
          console.error("WebSocket message error:", error);

          sendMessage(ws, {
            type: "error",
            message: "Unable to process WebSocket message",
          });
        }
      });

      // STEP 5: Handle device disconnection.
      ws.on("close", () => {
        removeSocket(userId, ws);

        for (const [callKey, session] of callSessions.entries()) {
          if (session.callerSocket === ws) {
            if (session.calleeSocket) {
              sendMessage(session.calleeSocket, {
                type: "call-ended",
                userId,
              });
            } else {
              sendToUser(session.calleeId, {
                type: "call-ended",
                userId,
              });
            }

            callSessions.delete(callKey);
          } else if (session.calleeSocket === ws) {
            sendMessage(session.callerSocket, {
              type: "call-ended",
              userId,
            });

            callSessions.delete(callKey);
          }
        }
      });

      ws.on("error", (error) => {
        console.error(
          `WebSocket error for user ${userId}:`,
          error.message
        );
      });
    }
  );

  wss.on("error", (error) => {
    console.error("WebSocket server error:", error);
  });

  return wss;
}
