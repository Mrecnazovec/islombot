import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateDrawDto } from '../dto/create-draw.dto';
import { DrawsService } from '../draws.service';

@Controller('admin/draws')
export class DrawsAdminController {
  constructor(private readonly drawsService: DrawsService) {}

  @Post()
  async create(
    @Body() dto: CreateDrawDto,
    @Headers('x-admin-token') token: string,
  ) {
    this.validateAdmin(token);
    return this.drawsService.create(dto);
  }

  @Get()
  async list(@Headers('x-admin-token') token: string) {
    this.validateAdmin(token);
    return this.drawsService.findAll();
  }

  @Post(':id/run')
  async run(
    @Param('id') id: string,
    @Headers('x-admin-token') token: string,
  ) {
    this.validateAdmin(token);
    return this.drawsService.runDraw(id);
  }

  private validateAdmin(token: string) {
    const expected = process.env.ADMIN_TOKEN || 'changeme-admin-token';
    if (!token || token !== expected) {
      throw new UnauthorizedException();
    }
  }
}
