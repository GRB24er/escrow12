import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';
import { AuthUser } from '../types';

interface AuthenticatedSocket extends WebSocket {
  userId?: string;
  isAlive?: boolean;
}

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, Set<AuthenticatedSocket>> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;

  initialize(server: HttpServer): void {
    this.wss = new WebSocketServer({
      server,
      path: '/ws',
      maxPayload: 64 * 1024,
    });

    this.wss.on('connection', (ws: AuthenticatedSocket, req) => {
      const url = new URL(req.url || '', `http://${req.headers.host}`);
      const token = url.searchParams.get('token');

      if (!token) {
        ws.close(4001, 'Authentication required');
        return;
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser;
        ws.userId = decoded.id;
        ws.isAlive = true;

        if (!this.clients.has(decoded.id)) {
          this.clients.set(decoded.id, new Set());
        }
        this.clients.get(decoded.id)!.add(ws);

        logger.debug('WebSocket client connected', { userId: decoded.id });

        ws.on('pong', () => {
          ws.isAlive = true;
        });

        ws.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            this.handleMessage(ws, message);
          } catch {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
          }
        });

        ws.on('close', () => {
          if (ws.userId) {
            const userSockets = this.clients.get(ws.userId);
            if (userSockets) {
              userSockets.delete(ws);
              if (userSockets.size === 0) {
                this.clients.delete(ws.userId);
              }
            }
          }
          logger.debug('WebSocket client disconnected', { userId: ws.userId });
        });

        ws.on('error', (err) => {
          logger.error('WebSocket error', { userId: ws.userId, error: err.message });
        });

        ws.send(JSON.stringify({ type: 'connected', message: 'Successfully connected' }));
      } catch {
        ws.close(4001, 'Invalid token');
      }
    });

    // Heartbeat to detect dead connections
    this.heartbeatInterval = setInterval(() => {
      this.wss?.clients.forEach((ws) => {
        const authWs = ws as AuthenticatedSocket;
        if (!authWs.isAlive) {
          authWs.terminate();
          return;
        }
        authWs.isAlive = false;
        authWs.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      if (this.heartbeatInterval) {
        clearInterval(this.heartbeatInterval);
      }
    });

    logger.info('WebSocket server initialized');
  }

  sendToUser(userId: string, data: Record<string, unknown>): void {
    const userSockets = this.clients.get(userId);
    if (!userSockets) return;

    const message = JSON.stringify(data);
    userSockets.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  broadcast(data: Record<string, unknown>, excludeUserId?: string): void {
    const message = JSON.stringify(data);
    this.clients.forEach((sockets, userId) => {
      if (userId === excludeUserId) return;
      sockets.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(message);
        }
      });
    });
  }

  getOnlineUsers(): string[] {
    return Array.from(this.clients.keys());
  }

  isUserOnline(userId: string): boolean {
    return this.clients.has(userId) && (this.clients.get(userId)?.size ?? 0) > 0;
  }

  private handleMessage(ws: AuthenticatedSocket, message: Record<string, unknown>): void {
    switch (message.type) {
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }
}

export const wsManager = new WebSocketManager();
