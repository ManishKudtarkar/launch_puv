import {
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSponsorDto {
  @ApiProperty({
    example: 'Google',
  })
  @IsString()
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({
    example: 'https://example.com/google-logo.png',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(https?:\/\/.+|data:image\/.+;base64,.+)$/, {
    message: 'logoUrl must be a valid URL or a base64 image data URI',
  })
  logoUrl?: string;

  @ApiPropertyOptional({
    example: 'Technology partner supporting innovation and developer programs.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;

  @ApiPropertyOptional({
    example: 'https://google.com',
  })
  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @ApiPropertyOptional({
    example: 'Gold',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sponsorshipLevel?: string;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  displayOrder?: number;
}
