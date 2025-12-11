import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCodeDto } from './dto/create-code.dto';
import { Code } from './entities/code.entity';

@Injectable()
export class CodesService {
  constructor(
    @InjectRepository(Code)
    private readonly codeRepository: Repository<Code>,
  ) {}

  async exists(value: string): Promise<boolean> {
    const count = await this.codeRepository.count({ where: { value } });
    return count > 0;
  }

  async create(dto: CreateCodeDto): Promise<Code> {
    const entity = this.codeRepository.create(dto);
    return this.codeRepository.save(entity);
  }

  async findByUser(userId: string): Promise<Code[]> {
    return this.codeRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findValidNotInDraw(): Promise<Code[]> {
    // Select codes that have not been used in a draw entry. DrawEntry keeps FK.
    return this.codeRepository
      .createQueryBuilder('code')
      .leftJoin('draw_entries', 'de', 'de."codeId" = code.id')
      .leftJoinAndSelect('code.user', 'user')
      .where('code.isValid = :isValid', { isValid: true })
      .andWhere('de.id IS NULL')
      .getMany();
  }

  async findByIds(ids: string[]): Promise<Code[]> {
    if (!ids.length) return [];
    return this.codeRepository.findBy(ids.map((id) => ({ id })));
  }
}
