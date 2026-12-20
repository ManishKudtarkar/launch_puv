import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CompleteGoogleRegistrationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName!: string;

  /**
   * For `regular`: enrollment number (>= 10 digits).
   * For `fresher`: UG number matching YYUGXXXXXX (e.g. 26UG123456).
   */
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  identifier!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  department?: string;
}
