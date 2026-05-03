# V Mitra — AI Election Assistant

## Overview

V Mitra ("Voter Friend") is a full-stack AI-powered Election Assistant web app for India, designed to help illiterate and first-time voters understand and participate in elections.

## App Name

**V Mitra** — Voter Friend

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/v-mitra)
- **Backend**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: Gemini via Replit AI Integrations (@workspace/integrations-gemini-ai)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Maps**: Leaflet + react-leaflet (OpenStreetMap)

## Features

- **AI Chat**: Gemini-powered chatbot for election Q&A in multiple Indian languages
- **Voice Input/Output**: Browser SpeechRecognition + SpeechSynthesis
- **Multilingual**: English, Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi
- **Map**: Leaflet map with election booths, govt offices, voter ID centers
- **Voting Guide**: Step-by-step guide with TTS (Text-to-Speech) support
- **Notifications**: Smart election alerts with TTS
- **Candidates**: State-wise candidate info with AI explanations
- **User Auth**: JWT-based authentication (token in localStorage as 'vmitra_token')
- **Profile**: Full user profile with voter ID status, auto-fill support
- **Agentic AI**: Step-by-step guided Voter ID application and complaint filing
- **Election Office Calls**: National helpline 1950 + state-wise helplines

## Database Schema

- **users**: id, appUserId, fullName, email, phone, passwordHash, age, address, state, language, voterIdStatus, voterIdNumber, profileImageUrl
- **conversations**: id, title, userId, createdAt
- **messages**: id, conversationId, role, content, createdAt
- **notifications**: id, userId, message, type, isRead, createdAt
- **applications**: id, userId, type, data (jsonb), status, createdAt
- **candidates**: id, name, party, symbol, state, constituency, description

## API Routes

- `POST /api/auth/signup` — Register user
- `POST /api/auth/login` — Login
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Get current user (Bearer token)
- `GET/PUT /api/users/profile` — User profile
- `GET/POST /api/gemini/conversations` — Chat conversations
- `GET/DELETE /api/gemini/conversations/:id` — Conversation detail/delete
- `GET/POST /api/gemini/conversations/:id/messages` — Messages (POST = SSE stream)
- `POST /api/chat/agent` — Agentic AI (SSE stream)
- `GET/POST /api/notifications` — Notifications
- `PUT /api/notifications/:id/read` — Mark notification read
- `GET/POST /api/applications` — Voter ID / complaint applications
- `POST /api/applications/:id/submit` — Submit application
- `GET /api/candidates` — Candidates (query: ?state=)
- `GET /api/candidates/:id` — Candidate detail

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Authentication

- JWT tokens stored in localStorage as `vmitra_token`
- All protected routes need `Authorization: Bearer {token}` header
- Simple base64 token (dev only — not production-grade)

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string
- `AI_INTEGRATIONS_GEMINI_BASE_URL` — Gemini API proxy URL (auto-provisioned)
- `AI_INTEGRATIONS_GEMINI_API_KEY` — Gemini API key (auto-provisioned)
- `SESSION_SECRET` — Session secret

## SSE Streaming (Chat)

Both `/api/gemini/conversations/:id/messages` (POST) and `/api/chat/agent` (POST) return SSE streams.
Consume via `fetch` + `ReadableStream`, NOT via generated hooks.
Format: `data: {"content": "..."}` chunks, terminated by `data: {"done": true}`.
