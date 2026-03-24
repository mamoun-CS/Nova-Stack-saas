import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: 'chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Join a conversation room
   * Client sends: { conversationId: string, token: string }
   */
  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; token: string },
  ) {
    const { conversationId, token } = data;
    
    // Join the room
    client.join(`conversation:${conversationId}`);
    this.logger.log(`Client ${client.id} joined conversation ${conversationId}`);
    
    // Confirm join
    return { event: 'joined', data: { conversationId } };
  }

  /**
   * Leave a conversation room
   */
  @SubscribeMessage('leaveConversation')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const { conversationId } = data;
    client.leave(`conversation:${conversationId}`);
    this.logger.log(`Client ${client.id} left conversation ${conversationId}`);
    
    return { event: 'left', data: { conversationId } };
  }

  /**
   * Handle typing indicator
   */
  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; userId: string; isTyping: boolean },
  ) {
    // Broadcast to others in the conversation
    client.to(`conversation:${data.conversationId}`).emit('typing', {
      userId: data.userId,
      isTyping: data.isTyping,
    });
    
    return { event: 'typingAck', data: { received: true } };
  }

  /**
   * Handle new message from client
   */
  @SubscribeMessage('message')
  handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; message: any },
  ) {
    // Broadcast to all in the conversation including sender
    this.server.to(`conversation:${data.conversationId}`).emit('newMessage', {
      message: data.message,
      timestamp: new Date().toISOString(),
    });
    
    return { event: 'messageAck', data: { received: true } };
  }

  /**
   * Server-side method to emit a new message to a conversation
   * Can be called from other services
   */
  emitMessage(conversationId: string, message: any) {
    this.server.to(`conversation:${conversationId}`).emit('newMessage', {
      message,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Emit typing indicator from server
   */
  emitTyping(conversationId: string, userId: string, isTyping: boolean) {
    this.server.to(`conversation:${conversationId}`).emit('typing', {
      userId,
      isTyping,
    });
  }

  /**
   * Emit agent status update
   */
  emitAgentStatus(conversationId: string, agentId: string, status: string) {
    this.server.to(`conversation:${conversationId}`).emit('agentStatus', {
      agentId,
      status,
    });
  }
}