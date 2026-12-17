export const MEMBERSHIP_JOINED_EVENT = 'membership.joined';

export interface MembershipJoinedPayload {
  communityId: string;
  communityName: string;
  userId: string;
  userEmail: string;
}
