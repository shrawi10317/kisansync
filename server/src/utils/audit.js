import { AuditLog } from '../models/index.js';

export async function logAudit(req, { action, entityType, entityId, previousValue, newValue }) {
  await AuditLog.create({
    user: req.user._id,
    role: req.user.role,
    action,
    entityType,
    entityId,
    previousValue,
    newValue,
  });
}