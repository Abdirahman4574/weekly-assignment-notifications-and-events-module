import { IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';

export class QueryEventsDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsMongoId()
  communityId?: string;
}
