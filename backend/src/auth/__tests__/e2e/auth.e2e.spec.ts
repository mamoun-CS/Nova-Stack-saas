import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../../app.module';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let httpServer: any;
  let token: string;
  let refreshToken: string;

  const testUser = {
    email: `test_${Date.now()}@example.com`,
    password: 'Test@123456',
    name: 'Test User',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    
    await app.init();
    httpServer = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/api/auth/register (POST)', () => {
    it('should register a new user', async () => {
      const response = await request(httpServer)
        .post('/api/auth/register')
        .send(testUser)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(testUser.email);
      
      token = response.body.accessToken;
      refreshToken = response.body.refreshToken;
    });

    it('should reject duplicate email', async () => {
      await request(httpServer)
        .post('/api/auth/register')
        .send(testUser)
        .expect(409);
    });

    it('should reject invalid email', async () => {
      await request(httpServer)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Test@123456',
          name: 'Test',
        })
        .expect(400);
    });

    it('should reject weak password', async () => {
      await request(httpServer)
        .post('/api/auth/register')
        .send({
          email: 'new@example.com',
          password: 'weak',
          name: 'Test',
        })
        .expect(400);
    });
  });

  describe('/api/auth/login (POST)', () => {
    it('should login with valid credentials', async () => {
      const response = await request(httpServer)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(201);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      token = response.body.accessToken;
      refreshToken = response.body.refreshToken;
    });

    it('should reject invalid password', async () => {
      await request(httpServer)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'wrong_password',
        })
        .expect(401);
    });

    it('should reject non-existent user', async () => {
      await request(httpServer)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Test@123456',
        })
        .expect(401);
    });
  });

  describe('/api/auth/refresh (POST)', () => {
    it('should refresh token with valid refresh token', async () => {
      const response = await request(httpServer)
        .post('/api/auth/refresh')
        .send({
          refreshToken: refreshToken,
        })
        .expect(201);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body).toHaveProperty('user');
    });

    it('should reject invalid refresh token', async () => {
      await request(httpServer)
        .post('/api/auth/refresh')
        .send({
          refreshToken: 'invalid-token',
        })
        .expect(401);
    });
  });

  describe('/api/auth/logout (POST)', () => {
    it('should logout successfully', async () => {
      const response = await request(httpServer)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .send({
          refreshToken: refreshToken,
        })
        .expect(201);

      expect(response.body.message).toBe('Logged out successfully');
    });

    it('should reject unauthorized logout', async () => {
      await request(httpServer)
        .post('/api/auth/logout')
        .expect(401);
    });
  });

  describe('/api/auth/forgot-password (POST)', () => {
    it('should send password reset email for existing user', async () => {
      const response = await request(httpServer)
        .post('/api/auth/forgot-password')
        .send({
          email: testUser.email,
        })
        .expect(201);

      expect(response.body.message).toContain('If the email exists');
    });

    it('should return generic message for non-existent user', async () => {
      const response = await request(httpServer)
        .post('/api/auth/forgot-password')
        .send({
          email: 'nonexistent@example.com',
        })
        .expect(201);

      expect(response.body.message).toContain('If the email exists');
    });
  });
});
