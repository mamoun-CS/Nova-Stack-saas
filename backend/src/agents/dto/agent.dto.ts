import {
  IsString,
  IsOptional,
  IsObject,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateAgentDto {
  @ApiProperty({ example: 'Customer Support Bot' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Handles customer inquiries 24/7' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Answer support questions helpfully' })
  @IsString()
  @IsOptional()
  purpose?: string;

  @ApiPropertyOptional({ example: 'You are a helpful customer support agent...' })
  @IsString()
  @IsOptional()
  systemPrompt?: string;

  @ApiProperty({ example: 'openrouter', enum: ['openrouter', 'openai', 'anthropic', 'gemini', 'custom'] })
  @IsString()
  provider: string;

  @ApiProperty({ example: 'openai/gpt-4o' })
  @IsString()
  modelId: string;

  @ApiPropertyOptional({ example: { temperature: 0.7, max_tokens: 1024 } })
  @IsObject()
  @IsOptional()
  config?: Record<string, any>;
}

export class UpdateAgentDto extends PartialType(CreateAgentDto) {}
