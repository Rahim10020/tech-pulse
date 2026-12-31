# PixelPulse

> A modern blog platform for developers, technology enthusiasts, and content creators.

PixelPulse is a full-stack web application for publishing, discovering, and discussing technology content. It provides a polished reading experience alongside tools for authors and administrators to manage articles, categories, users, media, and community interactions.

![PixelPulse home page](./public/acceuil.png)
![PixelPulse article page](./public/detail.png)

## Live demo

Visit the deployed application on Vercel: [PixelPulse Blog](https://pixelpulse-blog.vercel.app/)

## Features

### Reading and discovery

- Browse and read technology articles.
- Search for articles quickly.
- Filter content by category.
- View article details with rich formatting, links, images, tables, and code-oriented content.
- Track popular or recent content through the blog interface.

### Publishing

- Create and edit articles with the Tiptap rich-text editor.
- Add images, links, tables, and formatted content.
- Organize articles with categories.
- Upload and process media securely.
- Manage author profiles and published contributions.

### Community

- Comment on articles and interact with readers.
- Authenticate users with NextAuth.
- Send email notifications through Nodemailer where configured.

### Administration and security

- Manage users, articles, categories, and application settings.
- Configure an administrator account with the setup script (`ADMIN_EMAIL=you@example.com npm run setup-admin`).
- Protect sensitive routes and API endpoints.
- Apply rate limiting and request slow-down controls.
- Sanitize uploaded filenames and validate uploaded file types.
- Secure authentication tokens with JWT and `jose`.

## Tech stack

- [Next.js 15](https://nextjs.org/) with React 19
- [TypeScript](https://www.typescriptlang.org/)
- [Prisma](https://www.prisma.io/) with [PostgreSQL](https://www.postgresql.org/)
- [NextAuth.js](https://authjs.dev/) for authentication
- [Tiptap](https://tiptap.dev/) for rich-text editing
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) for media storage
- [Sharp](https://sharp.pixelplumbing.com/) for image processing
- [Jest](https://jestjs.io/) and Testing Library for unit and integration tests
- [Playwright](https://playwright.dev/) for end-to-end tests
- [Vercel Analytics](https://vercel.com/analytics) for analytics

## Requirements

- Node.js 22 or a compatible current Node.js release
- npm
- PostgreSQL database
- A configured environment file
- Optional: Vercel Blob, email, and analytics accounts for the related features

## Getting started

1. Clone the repository:

   ```bash
   git clone https://github.com/Rahim10020/tech-pulse.git
   cd tech-pulse
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local environment file:

   ```bash
   cp .env.example .env.local
   ```

   If `.env.example` is not available in your checkout, create `.env.local` and configure the variables required by the Prisma, authentication, storage, and email integrations.

4. Configure the database connection and application secrets.

5. Generate the Prisma client:

   ```bash
   npx prisma generate
   ```

6. Apply the database schema or migrations as appropriate for your environment:

   ```bash
   npx prisma migrate dev
   ```

7. Start the development server:

   ```bash
   npm run dev
   ```

8. Open [http://localhost:3000](http://localhost:3000).

## Environment variables

The exact variables depend on the enabled integrations. Typical configuration includes:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `AUTH_SECRET` or `NEXTAUTH_SECRET` | Secret used to sign authentication data |
| `AUTH_URL` or `NEXTAUTH_URL` | Base URL of the application |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for media uploads |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `EMAIL_FROM` | Sender address for application emails |
| `NEXT_PUBLIC_VERCEL_ANALYTICS_ID` | Optional analytics configuration |

Never commit `.env.local`, database credentials, authentication secrets, or storage tokens. Review the environment variable usage in the application before deploying.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Generate Prisma Client and create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run type-check` | Run TypeScript without emitting files |
| `npm test` | Run Jest tests |
| `npm run test:watch` | Run Jest in watch mode |
| `npm run test:coverage` | Run Jest with coverage reporting |
| `npm run test:integration` | Run integration tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run test:e2e:ui` | Open the Playwright test UI |
| `npm run test:ci` | Run the CI test and coverage command |
| `npm run db:init-settings` | Initialize application settings |
| `npm run setup-admin` | Configure an administrator account (needs `ADMIN_EMAIL`) |
| `npm run create-categories` | Create the default article categories |
| `npm run generate-jwt` | Generate a JWT secret |
| `npm run migrate-singleton` | Run the singleton migration utility |

## Database workflow

Prisma is used to access the PostgreSQL database. During development, use Prisma migrations when changing the schema:

```bash
npx prisma migrate dev --name describe-your-change
npx prisma generate
```

Before a production deployment, apply committed migrations with:

```bash
npx prisma migrate deploy
```

The production build also runs `prisma generate` automatically.

## Project organization

The application follows the standard Next.js structure. The main areas include:

```text
app/ or src/app/      # Pages, layouts, API routes, and server actions
components/           # Reusable React components
lib/                  # Authentication, database, storage, email, and utilities
prisma/               # Prisma schema and migrations
public/               # Static assets and screenshots
scripts/              # Setup and maintenance scripts
__tests__/            # Automated tests
```

The exact locations may vary slightly as the application evolves. Follow the existing project structure when adding new features.

## Deployment

PixelPulse can be deployed to Vercel or another platform that supports Next.js:

1. Provision a PostgreSQL database.
2. Configure the production environment variables.
3. Configure Vercel Blob if media uploads are enabled.
4. Run Prisma migrations with `npx prisma migrate deploy`.
5. Build the application with `npm run build`.
6. Start the application with `npm run start` when using a self-hosted deployment.
7. Configure the production authentication URL and email provider.

For Vercel deployments, make sure all required secrets are configured in the project settings for the relevant environments.

## Testing

Run the main checks locally before opening a pull request:

```bash
npm run type-check
npm test
npm run test:e2e
npm run build
```

Playwright may require browser binaries to be installed the first time:

```bash
npx playwright install
```

## Contributing

1. Create a feature branch from the default branch.
2. Keep changes focused and document behavior that affects users or deployment.
3. Add or update tests for new functionality and bug fixes.
4. Run type-checking, tests, and a production build before submitting a pull request.
5. Do not commit secrets, generated credentials, or local environment files.

## License

No license has been specified for this repository yet.

**Last updated:** October 1, 2026
