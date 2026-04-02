import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { AuditLog } from '../models/AuditLog';
import { logger } from '../utils/logger';

export function auditLog(action: string, resourceType: string) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    const originalJson = res.json.bind(res);

    res.json = function (body: unknown) {
      const resourceId = (req.params.id || (body as any)?.data?._id || (body as any)?.data?.id || '') as string;

      AuditLog.create({
        user_id: req.user?.id || undefined,
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        details: {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          body: sanitizeBody(req.body),
        },
        ip_address: req.ip,
        user_agent: req.get('user-agent') || '',
      }).catch((err) => {
        logger.error('Failed to write audit log', { error: err.message, action, resourceType });
      });

      return originalJson(body);
    };

    next();
  };
}

function sanitizeBody(body: Record<string, unknown>): Record<string, unknown> {
  if (!body) return {};
  const sanitized = { ...body };
  const sensitiveFields = ['password', 'currentPassword', 'newPassword', 'ssn', 'documentNumber', 'token'];
  for (const field of sensitiveFields) {
    if (sanitized[field]) sanitized[field] = '[REDACTED]';
  }
  return sanitized;
}
