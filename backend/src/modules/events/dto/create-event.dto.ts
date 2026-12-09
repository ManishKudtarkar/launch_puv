import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Matches,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EventMode } from '../../../generated/prisma/enums';
import { EventDayLabelDto } from './event-day-label.dto';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsString()
  // Allow both regular https:// URLs and base64 data URIs (for uploaded banner images)
  @Matches(/^(https?:\/\/.+|data:image\/.+;base64,.+)$/, {
    message: 'bannerUrl must be a valid URL or a base64 image data URI',
  })
  bannerUrl?: string;

  @IsDateString()
  eventDate!: string;

  /**
   * Inclusive start date of the event (ISO-8601 date string).
   * For single-day events this should equal endDate.
   */
  @IsDateString()
  startDate!: string;

  /**
   * Inclusive end date of the event (ISO-8601 date string).
   * For single-day events this should equal startDate.
   */
  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsDateString()
  startTime?: string;

  @IsOptional()
  @IsDateString()
  endTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  venue?: string;

  @IsOptional()
  @IsEnum(EventMode)
  eventMode?: EventMode;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  coordinatorName?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(200)
  coordinatorEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  coordinatorPhone?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  basicRules?: string;

  @IsOptional()
  @ValidateIf((o) => o.eventMode === 'ONLINE' || o.eventMode === 'HYBRID')
  @IsUrl()
  @MaxLength(500)
  meetingLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  buildingName?: string;

  @IsOptional()
  @IsDateString()
  registrationDeadline?: string;

  @IsOptional()
  @IsInt()
  @IsIn([1, 2])
  maxScansPerTicket?: number;

  @IsOptional()
  @IsUUID()
  communityId?: string;

  @IsOptional()
  @IsUUID()
  clubId?: string;

  @IsOptional()
  @IsString()
  ticketReleaseMode?: string;

  @IsOptional()
  ticketReleaseHours?: number;

  @IsOptional()
  @IsDateString()
  ticketReleaseCustomDate?: string;

  @IsOptional()
  scannedFieldsConfig?: string[];

  /**
   * Optional per-day custom titles for multi-day events.
   * If omitted, days are auto-generated with generic labels ("Day 1", "Day 2" …).
   */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EventDayLabelDto)
  dayLabels?: EventDayLabelDto[];
}

