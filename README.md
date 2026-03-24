# Nova Stack SAAS V2

A modern Agent-as-a-Service platform built with NestJS (backend) and Next.js (frontend).

## 🚀 Features

- **User Authentication**: JWT-based authentication with login/register
- **AI Agents Management**: Create, configure, and manage AI agents
- **Provider Integration**: Support for OpenAI, Anthropic, Gemini, and OpenRouter
- **Channel Integration**: Connect agents to Telegram, websites, and more
- **Real-time Messaging**: Chat with your AI agents
- **Dashboard**: Visual analytics and overview
- **Settings**: Profile and security management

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
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts
│       │   ├── profile.controller.ts
│       │   └── profile.service.ts
│       ├── agents/         # AI Agents management
│       ├── channels/       # Channel integrations
│       ├── conversations/  # Chat conversations
│       ├── dashboard/     # Dashboard analytics
│       ├── database/      # Database service & init
│       ├── messaging/     # Messaging service
│       ├── models/        # AI models management
│       └── providers/     # AI provider integrations
│
├── frontend/               # Next.js frontend
│   └── app/
│       ├── (auth)/        # Auth pages (login, register)
│       │   ├── login/
│       │   └── register/
│       └── dashboard/     # Protected dashboard pages
│           ├── page.tsx           # Main dashboard
│           ├── agents/           # Agents management
│           ├── settings/         # Account settings
│           ├── test-chat/       # Chat testing
│           └── integrations/     # Channel integrations
│
├── database/
│   └── init.sql           # Database schema
│
└── .env                   # Environment configuration
```

## 🛠️ Technology Stack

### Backend
- **NestJS** - Progressive Node.js framework
- **Passport.js** - Authentication middleware
- **JWT** - JSON Web Tokens for auth
- **PostgreSQL** - Database (via pg)
- **bcryptjs** - Password hashing
- **Swagger** - API documentation

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Lucide React** - Icons

## ⚙️ Setup & Installation

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/novastack"

# JWT
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"

# Backend
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"

# AI Providers (optional)
OPENROUTER_API_KEY="your-key"
OPENAI_API_KEY="your-key"
ANTHROPIC_API_KEY="your-key"
GEMINI_API_KEY="your-key"
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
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
2. **Token Generation**: Backend creates JWT with user `sub` (id), `email`, and `role`
3. **Token Storage**: Frontend stores token in localStorage (`nova_token`)
4. **Protected Requests**: Frontend adds `Authorization: Bearer <token>` header
5. **Token Validation**: Backend's JWT Strategy validates token and fetches user from database
6. **Route Access**: `@CurrentUser()` decorator provides the full user object to controllers

**Important**: The JWT Strategy returns the full user object from the database (with `id`, `email`, `name`, etc.), NOT the JWT payload. When using `@CurrentUser()`, use `user.id` instead of `user.sub`.

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |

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
| DELETE | `/api/channels/:id` | Delete channel |

### Messaging
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/messaging/send` | Send message to agent |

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

## 🔧 Key Components

### Backend - JWT Strategy (`backend/src/auth/strategies/jwt.strategy.ts`)

Validates JWT tokens and loads user from database.

```typescript
async validate(payload: { sub: string; email: string; role: string }) {
  const user = await this.authService.validateUser(payload.sub);
  if (!user) {
    throw new UnauthorizedException('User not found');
  }
  return user; // Full user object with id, email, name, etc.
}
```

### Backend - CurrentUser Decorator (`backend/src/auth/decorators/current-user.decorator.ts`)

Extracts user from request for use in controllers.

```typescript
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
```

### Backend - JwtAuthGuard (`backend/src/auth/guards/jwt-auth.guard.ts`)

Protects routes requiring authentication.

### Frontend - API Interceptor (`frontend/lib/api.ts`)

Automatically adds JWT token to requests.

```typescript
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nova_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});
```

### Frontend - Auth Module (`frontend/lib/auth.ts`)

Handles auth state in localStorage.

### Frontend - Dashboard Layout (`frontend/app/dashboard/layout.tsx`)

Protects dashboard routes, redirects to login if no token.

## Database Schema

### Users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  phone VARCHAR(50),
  avatar_url TEXT,
  role VARCHAR(50) DEFAULT 'user',
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Agents
```sql
CREATE TABLE agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  provider VARCHAR(100) NOT NULL,
  model VARCHAR(100) NOT NULL,
  instructions TEXT,
  status VARCHAR(50) DEFAULT 'DRAFT',
  api_key TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Providers & Models
```sql
CREATE TABLE providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  api_key_required BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID REFERENCES providers(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Channels
```sql
CREATE TABLE channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  config JSONB,
  enabled BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Conversations & Messages
```sql
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  channel_id UUID REFERENCES channels(id) ON DELETE SET NULL,
  title VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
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
