import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { CreateNotificationService } from './services/create-notification.service';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly createNotificationService: CreateNotificationService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({
    description: 'Notification event was published to RabbitMQ.',
  })
  create(@Body() dto: CreateNotificationDto) {
    return this.createNotificationService.execute(dto);
  }
}
