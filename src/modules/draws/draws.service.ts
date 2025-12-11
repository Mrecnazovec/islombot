import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectBot } from 'nestjs-telegraf';
import { Telegraf } from 'telegraf';
import { Repository } from 'typeorm';
import { CodesService } from '../codes/codes.service';
import { Code } from '../codes/entities/code.entity';
import { UsersService } from '../users/users.service';
import { CreateDrawDto } from './dto/create-draw.dto';
import { DrawEntry } from './entities/draw-entry.entity';
import { Draw } from './entities/draw.entity';

@Injectable()
export class DrawsService {
  constructor(
    @InjectRepository(Draw)
    private readonly drawRepository: Repository<Draw>,
    @InjectRepository(DrawEntry)
    private readonly entryRepository: Repository<DrawEntry>,
    private readonly codesService: CodesService,
    private readonly usersService: UsersService,
    @InjectBot() private readonly bot: Telegraf,
  ) {}

  async create(dto: CreateDrawDto): Promise<Draw> {
    const entity = this.drawRepository.create({
      ...dto,
      scheduledAt: new Date(dto.scheduledAt),
      isCompleted: false,
    });
    return this.drawRepository.save(entity);
  }

  async findAll(): Promise<Draw[]> {
    return this.drawRepository.find({ order: { scheduledAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Draw> {
    const draw = await this.drawRepository.findOne({ where: { id } });
    if (!draw) throw new NotFoundException('Draw not found');
    return draw;
  }

  async runDraw(drawId: string): Promise<{ winners: DrawEntry[] }> {
    const draw = await this.findOne(drawId);
    if (draw.isCompleted) {
      return { winners: [] };
    }

    const candidates = await this.codesService.findValidNotInDraw();
    if (!candidates.length) {
      draw.isCompleted = true;
      draw.executedAt = new Date();
      await this.drawRepository.save(draw);
      return { winners: [] };
    }

    const shuffled = [...candidates].sort(() => Math.random() - 0.5);
    const winnersCount = draw.winnersCount;
    const winnerCodes = shuffled.slice(0, Math.min(winnersCount, shuffled.length));

    const entries: DrawEntry[] = [];
    for (const code of candidates) {
      const isWinner = winnerCodes.some((c) => c.id === code.id);
      entries.push(
        this.entryRepository.create({
          drawId: draw.id,
          codeId: code.id,
          isWinner,
        }),
      );
    }
    await this.entryRepository.save(entries);

    draw.isCompleted = true;
    draw.executedAt = new Date();
    await this.drawRepository.save(draw);

    await this.notifyParticipants(draw, winnerCodes);
    return { winners: entries.filter((e) => e.isWinner) };
  }

  @Cron(process.env.DRAW_CRON || '0 1 * * *')
  async handleScheduledDraw() {
    const now = new Date();
    const pendingDraw = await this.drawRepository.findOne({
      where: { isCompleted: false },
      order: { scheduledAt: 'ASC' },
    });
    if (pendingDraw && pendingDraw.scheduledAt <= now) {
      await this.runDraw(pendingDraw.id);
    }
  }

  private async notifyParticipants(draw: Draw, winnerCodes: Code[]) {
    for (const code of winnerCodes) {
      const user = code.user || (await this.usersService.findById(code.userId));
      if (!user) continue;
      await this.bot.telegram.sendMessage(
        user.telegramId,
        `Поздравляем! Ваш код ${code.value} выиграл в розыгрыше ${draw.name}. Мы свяжемся с вами для вручения приза.`,
      );
    }
  }
}
