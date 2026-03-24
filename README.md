# Nova Stack SAAS V2

A modern Agent-as-a-Service platform built with NestJS (backend) and Next.js (frontend).

## 🚀 Features

- **User Authentication**: JWT-based authentication with refresh tokens
- **AI Agents Management**: Create, configure, and manage AI agents
- **Provider Integration**: Support for OpenAI, Anthropic, Gemini, and OpenRouter
- **Channel Integration**: Connect agents to Telegram, websites, and more
- **Real-time Messaging**: Chat with your AI agents
- **Dashboard**: Visual analytics and overview
- **Settings**: Profile and security management
- **Email Verification**: User verification with email tokens
- **Password Reset**: Secure password reset flow
- **Request Caching**: Redis-based caching with custom decorators
- **Error Tracking**: Sentry integration for error monitoring
- **Testing**: Unit and E2E tests with Jest
- **Production Monitoring**: Health checks, metrics, and structured logging
- **API Documentation**: Swagger/OpenAPI documentation

## 📁 Project Structure

```
Nova stack SAAS V2/
├── backend/                 # NestJS backend API
│   └── src/
│       ├── auth/           # Authentication module
│       │   ├── guards/     # JWT and rate limit guards
│       │   ├── strategies/ # Passport JWT strategy
│       │   ├── decorators/ # Custom decorators (CurrentUser)
│       │   ├── dto/        # Data transfer objects
│       │   ├── __tests__/  # Unit and E2E tests
│       │   └── ...
│       ├── agents/         # AI Agents management
│       ├── channels/       # Channel integrations
│       ├── conversations/  # Chat conversations
│       ├── dashboard/      # Dashboard analytics
│       ├── database/        # Database service & init
│       ├── messaging/      # Messaging service
│       ├── models/         # AI models management
│       ├── providers/      # AI provider integrations
│       ├── cache/          # Redis caching
│       ├── email/          # Email service
│       ├── logging/        # Winston logging
│       ├── health/         # Health checks
│       ├── metrics/        # Metrics collection
│       ├── common/         # Shared filters, pipes
│       └── test/           # Test utilities
│
├── frontend/               # Next.js frontend
│   └── app/
│       ├── (auth)/         # Auth pages (login, register, forgot-password, reset-password)
│       └── dashboard/      # Protected dashboard pages
│           ├── page.tsx           # Main dashboard
│           ├── agents/            # Agents management
│           ├── settings/          # Account settings
│           ├── test-chat/         # Chat testing
│           └── integrations/      # Channel integrations
│
├── database/
│   └── migrations/         # Database migrations
│
└── .env                   # Environment configuration
```

## 🛠️ Technology Stack

### Backend
- **NestJS** - Progressive Node.js framework
- **Passport.js** - Authentication middleware
- **JWT** - JSON Web Tokens for auth
- **PostgreSQL** - Database (via pg)
- **Redis** - Caching layer
- **bcryptjs** - Password hashing
- **Winston** - Structured logging
- **Bull** - Queue processing
- **Nodemailer** - Email sending
- **Sentry** - Error tracking
- **Jest** - Testing framework
- **Swagger** - API documentation

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Lucide React** - Icons
- **Sentry** - Error tracking

## ⚙️ Setup & Installation

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis (optional, for caching)
- npm or yarn

### Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/novastack"

# JWT
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"
REFRESH_TOKEN_EXPIRES_IN="30d"

# Backend
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"

# Redis (optional)
REDIS_HOST=localhost
REDIS_PORT=6379

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Sentry (optional)
SENTRY_DSN="https://xxx@sentry.io/xxx"

# AI Providers (optional)
OPENROUTER_API_KEY="your-key"
OPENAI_API_KEY="your-key"
ANTHROPIC_API_KEY="your-key"
GEMINI_API_KEY="your-key"
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_SENTRY_DSN="https://xxx@sentry.io/xxx"
```

### Installation

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Running the Application

```bash
# Start backend (from backend directory)
npm run start:dev

# Start frontend (from frontend directory)
npm run dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api
- API Docs: http://localhost:3001/api/docs

## 🔐 Authentication Flow

1. **Login/Register**: User submits credentials to `/api/auth/login` or `/api/auth/register`
2. **Token Generation**: Backend creates JWT access token + refresh token
3. **Token Storage**: Frontend stores tokens in localStorage (`nova_token`, `nova_refresh_token`)
4. **Protected Requests**: Frontend adds `Authorization: Bearer <token>` header
5. **Token Validation**: Backend's JWT Strategy validates token and fetches user from database
6. **Token Refresh**: Use `/api/auth/refresh` with refresh token to get new access token

**Important**: The JWT Strategy returns the full user object from the database (with `id`, `email`, `name`, etc.), NOT the JWT payload. When using `@CurrentUser()`, use `user.id` instead of `user.sub`.

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout and revoke refresh token |
| POST | `/api/auth/verify-email` | Verify email with token |
| POST | `/api/auth/resend-verification` | Resend verification email |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password with token |

### Profile
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Get current user profile |
| PATCH | `/api/profile` | Update profile |
| PATCH | `/api/profile/password` | Change password |
| PATCH | `/api/profile/avatar` | Update avatar |

### Agents
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/agents` | List all agents |
| POST | `/api/agents` | Create agent |
| GET | `/api/agents/:id` | Get agent |
| PATCH | `/api/agents/:id` | Update agent |
| DELETE | `/api/agents/:id` | Delete agent |
| POST | `/api/agents/:id/generate-token` | Generate agent API token |

### Providers & Models
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/providers` | List providers |
| GET | `/api/models?provider=x` | List models for provider |

### Channels
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/channels` | List channels |
| POST | `/api/channels` | Create channel |
| PATCH | `/api/channels/:id` | Update channel |
| PATCH | `/api/channels/:id/toggle` | Toggle channel |
| DELETE | `/api/channels/:id` | Delete channel |

### Messaging
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/messaging/send` | Send message to agent |
| GET | `/api/messaging/conversations/:conversationId` | Get conversation messages |

### Conversations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations` | List conversations |
| GET | `/api/conversations/:id` | Get conversation |
| GET | `/api/conversations/:id/messages` | Get messages |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/overview` | Get dashboard stats |

### Health & Metrics (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Overall health status |
| GET | `/api/health/db` | Database health |
| GET | `/api/health/redis` | Redis health |
| GET | `/api/health/ready` | Readiness check |
| GET | `/api/metrics` | Application metrics |
| GET | `/api/metrics/summary` | Metrics summary |
| POST | `/api/metrics/reset` | Reset metrics |

## 🏗️ Architecture

### Request Flow
```
Client → JWT Auth Guard → Controller → Service → Database
                                    ↓
                               Cache (Redis)
```

### Caching
The application uses Redis for caching with custom decorators:
- `@CacheKey('unique-key')` - Set cache key
- `@CacheTTL(60)` - Set TTL in seconds

### Error Handling
- Global HTTP Exception Filter
- Validation Pipe for DTOs
- Sentry integration for error tracking

### Logging
- Winston structured logging
- Daily log rotation
- JSON format in production
- Slow request detection (>3s)

## 🧪 Testing

### Backend Tests
```bash
# Run unit tests
npm run test

# Run e2e tests
npm run test:e2e

# Run tests with coverage
npm run test:cov
```

### Frontend Tests
```bash
# Run tests
npm test

# Run tests in watch mode
npm test -- --watch
```

## 🚀 Deployment

### Production Build

```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

### Docker (Optional)

Create `docker-compose.yml`:
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: novastack
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
  
  redis:
    image: redis:7
    ports:
      - "6379:6379"
  
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres:5432/novastack
    depends_on:
      - postgres
      - redis
  
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:3001/api
```

## 🐛 Debugging

### Common Issues

#### 401 Unauthorized on Protected Routes
If you get 401 errors after login:
1. Check browser's localStorage has `nova_token`
2. Verify token is being sent in Authorization header
3. Check backend logs for JWT validation errors
4. Ensure JWT_SECRET matches between sessions
5. **Most Common Fix**: Use `user.id` instead of `user.sub` when using `@CurrentUser()` decorator

**The Fix**:
```typescript
// Wrong (causes 401):
@CurrentUser() user: { sub: string }
this.profileService.getProfile(user.sub)

// Correct:
@CurrentUser() user: any
this.profileService.getProfile(user.id)
```

#### Port Already in Use
```bash
# Find process using port 3001
netstat -ano | findstr :3001
# Kill the process
taskkill /PID <PID> /F
```

## 📝 License

MIT License
