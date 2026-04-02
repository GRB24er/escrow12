# EscrowGuard - Enterprise Escrow Platform

A full-stack, enterprise-grade escrow platform for secure online transactions between buyers and sellers.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   React SPA  │────▶│  Express API │────▶│ PostgreSQL  │
│  (Vite/TS)   │     │  (Node/TS)   │────▶│   Redis     │
│  Tailwind    │◀────│  WebSocket   │     │   Stripe    │
└─────────────┘     └──────────────┘     └─────────────┘
       │                    │
       │              ┌─────┴─────┐
       └──────────────│   Nginx   │
                      └───────────┘
```

## Tech Stack

| Layer     | Technology                                        |
|-----------|---------------------------------------------------|
| Frontend  | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Zustand |
| Backend   | Node.js 22, Express, TypeScript, WebSocket         |
| Database  | MongoDB with Mongoose ODM                          |
| Cache     | Redis 7 (sessions, rate limiting, blacklisting)    |
| Payments  | Stripe (PaymentIntents, webhooks, refunds)          |
| DevOps    | Nginx, GitHub Actions CI                            |

## Features

### Transaction Management
- **8 transaction types**: General, Real Estate, Vehicle, Domain Name, Freelance, Merchandise, Services, Milestone
- **State machine workflow**: Draft → Funding → Funded → Shipped → Received → Inspection → Approved → Completed
- **Milestone-based payments** for phased projects
- **Configurable inspection periods** (1-30 days)
- **Secure messaging** between transaction parties
- **Auto-calculated 3.5% escrow fees**

### Security
- **AES-256-GCM encryption** for sensitive data at rest
- **bcrypt password hashing** (12 rounds)
- **JWT authentication** with access/refresh token rotation
- **Token blacklisting** via Redis on logout
- **Account lockout** after 5 failed login attempts (30-min cooldown)
- **Rate limiting** (general, auth, payment tiers)
- **Helmet.js security headers** (CSP, HSTS, X-Frame-Options)
- **Input validation** with Joi schemas
- **HPP** (HTTP Parameter Pollution) protection
- **CORS** configuration with credentials
- **SQL injection prevention** (parameterized queries throughout)
- **Comprehensive audit logging** for all sensitive operations

### KYC Verification
- Document submission (passport, driver's license, national ID)
- Encrypted document number storage
- Hashed SSN storage (PBKDF2)
- Admin verification/rejection workflow

### Dispute Resolution
- Category-based disputes (item not received, not as described, quality, fraud, etc.)
- Evidence submission with attachments
- Arbiter assignment by admin
- Resolution options: full buyer refund, seller payment, split
- Internal admin/arbiter messaging

### Admin Dashboard
- Platform-wide statistics
- User management (lock/unlock accounts)
- Transaction monitoring
- Dispute management
- Revenue analytics with charts
- Full audit log access

### Real-time
- WebSocket notifications for transaction updates
- Live notification count in header
- Auto-reconnect on connection loss

## Getting Started

### Prerequisites
- Node.js 22+
- MongoDB 7+
- Redis 7+
- Stripe account (for payments)

### Local Development

```bash
# Install dependencies
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..

# Set up database
cp .env.example backend/.env
# Start MongoDB and Redis locally
cd backend && npm run db:seed

# Run development servers
npm run dev
# Backend: http://localhost:4000
# Frontend: http://localhost:3000
```

### Default Accounts (after seeding)

| Role    | Email                       | Password     |
|---------|-----------------------------|--------------|
| Admin   | admin@escrow-platform.com   | Admin@123456 |
| Arbiter | arbiter@escrow-platform.com | Admin@123456 |
| Buyer   | buyer@test.com              | User@123456  |
| Seller  | seller@test.com             | User@123456  |

## API Endpoints

### Authentication
| Method | Endpoint                    | Description          |
|--------|-----------------------------|----------------------|
| POST   | /api/v1/auth/register       | Register new user    |
| POST   | /api/v1/auth/login          | Login                |
| POST   | /api/v1/auth/refresh-token  | Refresh tokens       |
| POST   | /api/v1/auth/logout         | Logout               |
| GET    | /api/v1/auth/verify-email/:token | Verify email    |
| POST   | /api/v1/auth/forgot-password | Request reset       |
| POST   | /api/v1/auth/reset-password  | Reset password      |

### Users
| Method | Endpoint                    | Description          |
|--------|-----------------------------|----------------------|
| GET    | /api/v1/users/me            | Get profile          |
| PUT    | /api/v1/users/me            | Update profile       |
| PUT    | /api/v1/users/me/password   | Change password      |
| GET    | /api/v1/users/me/dashboard  | Dashboard stats      |

### Transactions
| Method | Endpoint                         | Description           |
|--------|----------------------------------|-----------------------|
| POST   | /api/v1/transactions             | Create transaction    |
| GET    | /api/v1/transactions             | List transactions     |
| GET    | /api/v1/transactions/:id         | Get transaction       |
| PUT    | /api/v1/transactions/:id/status  | Update status         |
| POST   | /api/v1/transactions/:id/approve | Approve transaction   |
| POST   | /api/v1/transactions/:id/cancel  | Cancel transaction    |
| GET    | /api/v1/transactions/:id/messages| Get messages          |
| POST   | /api/v1/transactions/:id/messages| Send message          |

### Disputes
| Method | Endpoint                        | Description           |
|--------|--------------------------------|-----------------------|
| POST   | /api/v1/disputes               | Open dispute          |
| GET    | /api/v1/disputes               | List disputes         |
| GET    | /api/v1/disputes/:id           | Get dispute           |
| POST   | /api/v1/disputes/:id/messages  | Add message/evidence  |
| PUT    | /api/v1/disputes/:id/assign    | Assign arbiter        |
| PUT    | /api/v1/disputes/:id/resolve   | Resolve dispute       |
| PUT    | /api/v1/disputes/:id/escalate  | Escalate dispute      |

### Payments
| Method | Endpoint                              | Description           |
|--------|--------------------------------------|-----------------------|
| POST   | /api/v1/payments/create-intent       | Create payment intent |
| POST   | /api/v1/payments/webhook             | Stripe webhook        |
| GET    | /api/v1/payments/ledger/:txnId       | Payment ledger        |
| POST   | /api/v1/payments/:txnId/release      | Release funds         |
| POST   | /api/v1/payments/:txnId/refund       | Refund payment        |

### KYC
| Method | Endpoint                    | Description           |
|--------|-----------------------------|----------------------|
| POST   | /api/v1/kyc/submit          | Submit KYC           |
| GET    | /api/v1/kyc/status          | Get KYC status       |
| PUT    | /api/v1/kyc/:id/verify      | Verify (admin)       |
| PUT    | /api/v1/kyc/:id/reject      | Reject (admin)       |
| GET    | /api/v1/kyc/all             | List all (admin)     |

### Admin
| Method | Endpoint                         | Description           |
|--------|----------------------------------|-----------------------|
| GET    | /api/v1/admin/dashboard          | Platform stats        |
| GET    | /api/v1/admin/users              | List users            |
| PUT    | /api/v1/admin/users/:id/lock     | Lock user             |
| PUT    | /api/v1/admin/users/:id/unlock   | Unlock user           |
| GET    | /api/v1/admin/transactions       | All transactions      |
| GET    | /api/v1/admin/audit-logs         | Audit logs            |
| GET    | /api/v1/admin/disputes           | All disputes          |
| GET    | /api/v1/admin/revenue            | Revenue stats         |

## Environment Variables

See `.env.example` for all required configuration variables.

## License

MIT
