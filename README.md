# BERS.mn Backend

Minimal Express.js + PostgreSQL API for the news site.

## Setup

1. Create Postgres database:

```bash
createdb bers_news
```

2. Copy env and install:

```bash
cp .env.example .env
npm install
```

3. Init schema + seed:

```bash
npm run db:init
```

4. Start:

```bash
npm run dev
```

API: `http://localhost:4000`

## Auth

Default admin after `npm run db:init`:

- Email: `admin@bers.mn`
- Password: `admin123`

Roles:
- `admin` — мэдээ + хэрэглэгч удирдлага
- `publisher` — зөвхөн мэдээ

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/logout` | Logout |
| GET/POST/DELETE | `/api/users` | Users (admin only) |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/categories` | All categories |
| GET | `/api/categories/:slug` | One category |
| GET | `/api/news` | All news (`?category=slug&limit=10`) |
| GET | `/api/news/popular?limit=5` | Popular / latest |
| GET | `/api/news/:slug` | One article |
| POST | `/api/news` | Create article |

### Create news body

```json
{
  "slug": "my-article",
  "categorySlug": "law-policy",
  "title": "Гарчиг",
  "summary": "Товч",
  "content": "Дэлгэрэнгүй",
  "author": "Нэр",
  "image": "https://...",
  "date": "2026-07-24"
}
```
