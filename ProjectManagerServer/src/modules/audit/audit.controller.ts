import { Request, Response } from 'express';
import { AuditDateRange, AuditService } from './audit.service.js';
import { EntityType } from '../../models/audit.model.js';
import { successResponse, errorResponse } from '../../utils/response.js';

function parseDateRange(query: Request['query']): { dateRange?: AuditDateRange; error?: string } {
  const startValue = query.startDate;
  const endValue = query.endDate;
  if ((startValue !== undefined && typeof startValue !== 'string') ||
      (endValue !== undefined && typeof endValue !== 'string')) {
    return { error: 'startDate and endDate must each be a single ISO 8601 date string' };
  }

  const startDate = typeof startValue === 'string' ? new Date(startValue) : undefined;
  const endDate = typeof endValue === 'string' ? new Date(endValue) : undefined;
  if ((startDate && Number.isNaN(startDate.getTime())) ||
      (endDate && Number.isNaN(endDate.getTime()))) {
    return { error: 'startDate and endDate must be valid ISO 8601 dates' };
  }
  if (startDate && endDate && startDate > endDate) {
    return { error: 'startDate must be earlier than or equal to endDate' };
  }

  return { dateRange: { startDate, endDate } };
}

export class AuditController {
  private auditService: AuditService;

  constructor() {
    this.auditService = new AuditService();
  }

  async getEntityHistory(req: Request, res: Response): Promise<void> {
    try {
      const { entityType, entityId } = req.params;
      const { limit = 50, skip = 0 } = req.query as { limit?: string; skip?: string };
      const parsedDates = parseDateRange(req.query);
      if (parsedDates.error) return errorResponse(res, parsedDates.error, 'BAD_REQUEST', 400);

      if (!Object.values(EntityType).includes(entityType as EntityType)) {
        return errorResponse(res, 'Invalid entity type', 'BAD_REQUEST', 400);
      }

      const history = await this.auditService.getEntityHistory(
        entityType as EntityType,
        entityId,
        parseInt(limit.toString()),
        parseInt(skip.toString()),
        parsedDates.dateRange
      );

      successResponse(res, history);
    } catch (err) {
      errorResponse(res, 'Error fetching entity history');
    }
  }

  async getUserActivity(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { limit = 50, skip = 0 } = req.query as { limit?: string; skip?: string };
      const parsedDates = parseDateRange(req.query);
      if (parsedDates.error) return errorResponse(res, parsedDates.error, 'BAD_REQUEST', 400);

      const activity = await this.auditService.getUserActivity(
        userId as any, // Will be converted to ObjectId in service
        parseInt(limit.toString()),
        parseInt(skip.toString()),
        parsedDates.dateRange
      );

      successResponse(res, activity);
    } catch (err) {
      errorResponse(res, 'Error fetching user activity');
    }
  }

  async getRecentActivity(req: Request, res: Response): Promise<void> {
    try {
      const { limit = 100 } = req.query as { limit?: string };
      const parsedDates = parseDateRange(req.query);
      if (parsedDates.error) return errorResponse(res, parsedDates.error, 'BAD_REQUEST', 400);

      const activity = await this.auditService.getRecentActivity(
        parseInt(limit.toString()),
        parsedDates.dateRange
      );

      successResponse(res, activity);
    } catch (err) {
      errorResponse(res, 'Error fetching recent activity');
    }
  }
}
