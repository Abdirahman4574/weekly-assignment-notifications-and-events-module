import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';
import {
  CommunityRole,
  Membership,
  MembershipDocument,
} from '../../memberships/schemas/membership.schema';
import { NotificationType } from './schemas/notification.schema';
import { NotificationsService } from './notifications.service';

import { MEMBERSHIP_JOINED_EVENT, type MembershipJoinedPayload } from './notification.events';

@Injectable()
export class MembershipJoinedListener {
  private readonly logger = new Logger(MembershipJoinedListener.name);

  constructor(
    @InjectModel(Membership.name)
    private readonly membershipModel: Model<MembershipDocument>,
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent(MEMBERSHIP_JOINED_EVENT, { async: true })
  async handleMembershipJoined(payload: MembershipJoinedPayload): Promise<void> {
    try {
      const admins = await this.membershipModel
        .find({
          communityId: new Types.ObjectId(payload.communityId),
          role: CommunityRole.ADMIN,
          userId: { $ne: new Types.ObjectId(payload.userId) },
        })
        .select('userId')
        .lean()
        .exec();

      await Promise.all(
        admins.map((admin) =>
          this.notificationsService.notify({
            userId: String(admin.userId),
            type: NotificationType.MEMBERSHIP_JOINED,
            title: 'New community member',
            message: `${payload.userEmail} joined ${payload.communityName}.`,
            linkUrl: `/communities/${payload.communityId}`,
            data: {
              communityId: payload.communityId,
              communityName: payload.communityName,
              joiningUserId: payload.userId,
            },
          }),
        ),
      );
    } catch (error) {
      // A notification failure must never undo a successful membership join.
      this.logger.error(
        'Unable to create membership-joined notifications.',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
