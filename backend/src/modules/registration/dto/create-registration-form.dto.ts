import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SelectedRegistrationFieldDto {
  @ApiProperty({
    example: 'TEAM_NAME',
  })
  @IsString()
  key!: string;

  @ApiProperty({
    example: true,
  })
  @IsBoolean()
  required!: boolean;

  @ApiPropertyOptional({ example: 'T-Shirt Size' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  label?: string;

  @ApiPropertyOptional({ example: 'DROPDOWN' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  inputType?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isCustom?: boolean;

  @ApiPropertyOptional({ type: [String], example: ['S', 'M', 'L', 'XL'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  options?: string[];
}

export class CreateRegistrationFormDto {
  @ApiProperty({
    type: [SelectedRegistrationFieldDto],
    example: [
      {
        key: 'TEAM_NAME',
        required: true,
      },
      {
        key: 'TEAM_SIZE',
        required: true,
      },
      {
        key: 'PROJECT_TITLE',
        required: true,
      },
      {
        key: 'GITHUB',
        required: false,
      },
    ],
  })
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => SelectedRegistrationFieldDto)
  selectedFields!: SelectedRegistrationFieldDto[];
}
