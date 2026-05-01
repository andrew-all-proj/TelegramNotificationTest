import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateNotificationDto {
  @ApiProperty({ example: '123456789' })
  @IsString()
  @IsNotEmpty()
  chatId!: string;

  @ApiProperty({ example: 'Hello from producer service' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  message!: string;
}
