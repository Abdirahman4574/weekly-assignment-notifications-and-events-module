import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { Community, CommunityDocument } from '../../communities/schemas/community.schema';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { PlatformEvent, PlatformEventDocument } from './schemas/event.schema';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(PlatformEvent.name)
    private readonly eventModel: Model<PlatformEventDocument>,
    @InjectModel(Community.name)
    private readonly communityModel: Model<CommunityDocument>,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateEventDto) {
    if (dto.communityId) {
      const community = await this.communityModel.findById(dto.communityId).select('_id').exec();
      if (!community) throw new NotFoundException('Community not found.');
    }
    return this.eventModel.create({
      ...dto,
      startsAt: new Date(dto.startsAt),
      endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
      communityId: dto.communityId ?? null,
      createdBy: user.sub,
    });
  }

  findAll(query: QueryEventsDto) {
    const filter: Record<string, any> = {};
    if (query.communityId) filter.communityId = query.communityId;
    if (query.search?.trim()) {
      const expression = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [
        { title: expression },
        { description: expression },
        { location: expression },
      ];
    }
    return this.eventModel.find(filter).sort({ startsAt: 1, createdAt: -1 }).lean().exec();
  }

  async findOne(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Event not found.');
    const event = await this.eventModel.findById(id).populate('communityId', 'name').lean().exec();
    if (!event) throw new NotFoundException('Event not found.');
    return event;
  }

  async update(id: string, user: AuthenticatedUser, dto: UpdateEventDto) {
    const event = await this.eventModel.findById(id).exec();
    if (!event) throw new NotFoundException('Event not found.');
    if (String(event.createdBy) !== user.sub) {
      throw new ForbiddenException('Only the event creator can edit this event.');
    }
    if (dto.communityId) {
      const community = await this.communityModel.findById(dto.communityId).select('_id').exec();
      if (!community) throw new NotFoundException('Community not found.');
    }
    const update: Record<string, any> = { ...dto };
    if (dto.startsAt) update.startsAt = new Date(dto.startsAt);
    if (dto.endsAt) update.endsAt = new Date(dto.endsAt);
    return this.eventModel
      .findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true })
      .lean()
      .exec();
  }

  async remove(id: string, user: AuthenticatedUser) {
    const event = await this.eventModel.findById(id).exec();
    if (!event) throw new NotFoundException('Event not found.');
    if (String(event.createdBy) !== user.sub) {
      throw new ForbiddenException('Only the event creator can delete this event.');
    }
    await event.deleteOne();
    return { message: 'Event deleted successfully.' };
  }
}
