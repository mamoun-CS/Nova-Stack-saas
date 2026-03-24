import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({ example: 'uuid-agent-id' })
  @IsString()
  @IsNotEmpty()
  agentId: string;

  @ApiProperty({ example: 'uuid-channel-id' })
  @IsString()
  @IsNotEmpty()
  channelId: string;

  @ApiProperty({ example: 'Hello agent, how are you?' })
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiProperty({ required: false })
  @IsOptional()
  metadata?: Record<string, any>;
}
