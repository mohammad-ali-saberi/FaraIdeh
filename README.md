# FaraIdeh

<div align="center">
  <img src="https://s6.uupload.ir/files/logo_k380.png" alt="FaraIdeh Logo" width="200"/>

### Transforming Ideas into Real Digital Experiences

[![Next.js](https://img.shields.io/badge/Next.js-15.5-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.1-61dafb?style=flat-square&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.1-38bdf8?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.16-2d3748?style=flat-square&logo=prisma)](https://www.prisma.io/)

[🌐 Website](https://fara-ideh.ir) • [📧 Contact Us](https://fara-ideh.ir/contact) • [📝 Blog](https://fara-ideh.ir/blogs)

</div>

---

## 📖 Table of Contents

- [About the Project](#-about-the-project)
- [Preview](#-preview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Installation & Setup](#-installation--setup)
- [Project Structure](#-project-structure)
- [Available Scripts](#-available-scripts)
- [Environment Variables](#-environment-variables)
- [Database Models](#-database-models)
- [Contributing](#-contributing)
- [Engineering Handbook](#engineering-handbook)
- [Development Team](#-development-team)
- [Important Links](#-important-links)

---

## 🎯 About the Project

**FaraIdeh** is a modern and multipurpose digital platform that operates as a creative and agile team, providing software development services, UI/UX design, content management, and startup launches.

### 💡 Our Vision

At FaraIdeh, we believe every idea can be transformed into a lasting digital experience. From problem discovery to design, development, and support, we stand by you to build products that truly **work** and **stay memorable**.

### 🚀 What We Offer

- **Website Design & Development**: Modern, fast, and scalable solutions
- **Startup Launch**: From idea to MVP and product growth
- **Mobile App Design**: Native and smooth user experiences
- **Instagram Page Management**: Content strategy and organic growth
- **UI/UX Design**: Beautiful and functional user interfaces
- **Content Management**: Engaging and strategic content production and management

This project includes a Content Management System (CMS), professional blog, project showcase, team management, ordering system, and advanced admin panel.

---

## 📸 Preview

![Homepage](<https://s6.uupload.ir/files/screenshot_(81)_22bw.png>)
![Services](<https://s6.uupload.ir/files/screenshot_(82)_r4yd.png>)
![Login](<https://s6.uupload.ir/files/screenshot_(84)_pcb3.png>)
![Admin Panel](<https://s6.uupload.ir/files/screenshot_(83)_74gt.png>)

---

## ✨ Key Features

### 🎨 User Interface

- Modern and responsive design with Tailwind CSS 4
- Smooth animations with Swiper
- Optimized Persian fonts (IRANYekan, YekanBakh)
- Full RTL support

### 📝 Blog System

- Advanced Markdown editor with live preview
- Category and tag system
- Smart view counter (IP-based)
- SEO-friendly with optimized slugs

### 💼 Project Management

- Showcase projects with cover images
- Filter projects by category
- Track view count for each project
- Active/inactive status management

### 👥 Team Management

- Display team members with complete information
- Social media links (GitHub, LinkedIn, Instagram)
- Resume upload and management
- Resume download counter

### 🎯 Ordering System

- Multi-step order form
- Service category selection
- Multiple user registration in one order
- Order management panel

### 🏆 Achievements

- Display awards and certificates
- Categorize by year
- Image gallery

### 📊 Admin Panel

- Comprehensive statistical dashboard
- Complete content management (CRUD operations)
- Secure authentication with JWT
- Aboutpage slider management
- View feedback and contact messages
- Newsletter management
- Page view statistics

### 🔒 Security

- JWT and bcrypt authentication
- Admin route protection
- Password hashing
- Role-based access control

### 🎨 User Experience

- Fast loading with Turbopack
- Image lazy loading
- Toast notifications with Sonner
- Advanced error handling
- Loading states and skeleton screens

---

## 🛠 Tech Stack

### Frontend

- **Next.js 15.5** - React Framework with App Router
- **React 19.1** - UI Library
- **TypeScript 5.9** - Type Safety
- **Tailwind CSS 4.1** - Utility-First CSS Framework
- **Swiper 12** - Modern and responsive slider

### Backend & Database

- **Prisma 6.16** - Modern ORM
- **PostgreSQL** - Relational database
- **Server Actions** - Server-side mutations and application data access
- **Jose** - JWT Authentication

### Utility Libraries

- **@uiw/react-md-editor** - Markdown editor
- **react-markdown** - Markdown renderer
- **remark-gfm** - GitHub Flavored Markdown support
- **zod** - Data validation
- **bcryptjs** - Password hashing
- **sonner** - Toast notifications

### DevOps & Quality

- **ESLint** - Linting
- **Prettier** - Code formatting
- **Husky** - Git hooks
- **lint-staged** - Pre-commit checks
- **Commitlint** - Conventional commits
- **TypeScript** - Type checking

---

## 🚀 Installation & Setup

### Prerequisites

- **Node.js** supported LTS (Node 22 recommended; see the development guide)
- **pnpm** (required package manager for the checked-in lockfile)
- **PostgreSQL** (local or disposable development database)
- **Git**

### Installation Steps

```bash
# 1. Clone the repository
git clone https://github.com/mohammad-ali-saberi/FaraIdeh.git

# 2. Navigate to project directory
cd FaraIdeh

# 3. Switch to the integration branch and install dependencies
git switch develop
pnpm install --frozen-lockfile

# 4. Copy environment file
cp .env.example .env

# 5. Configure environment variables
# Edit .env with a development PostgreSQL URL and a unique JWT secret

# 6. Run database migration
pnpm exec prisma migrate dev
pnpm exec prisma generate

# 7. (Optional) Set SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD, then seed
pnpm exec prisma db seed

# 8. Start development server
pnpm dev
```

The project will be available at [http://localhost:3000](http://localhost:3000).

---

## 📁 Project Structure

```
FaraIdeh/
├── docs/                     # Engineering handbook and decisions
├── .github/                  # Pull request template
├── prisma/                   # PostgreSQL schema, migrations, seed
├── public/                    # Directly served static assets
├── src/
│   ├── app/                   # Next.js App Router, route groups, actions, API
│   ├── assets/                # Local fonts and images
│   ├── components/            # Shared UI, dashboard components, icons
│   ├── views/                 # Page-specific UI (global/auth/dashboard)
│   ├── features/              # Domain logic and validation
│   ├── libs/                  # Prisma, auth, cache and site configuration
│   ├── types/                 # Shared TypeScript contracts
│   └── utils/                 # Shared helpers
├── .husky/                    # Local Git hooks
├── .env.example               # Safe environment template
├── next.config.ts
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── CONTRIBUTING.md
├── SECURITY.md
└── README.md
```

See [architecture](docs/architecture.md) for directory responsibilities, data boundaries and implementation conventions. Tailwind v4 theme tokens are in src/app/globals.css.

---

## 🎮 Available Scripts

```bash
# Run development server with Turbopack
pnpm dev

# Build for production
pnpm build

# Run production build
pnpm start

# Lint code with ESLint
pnpm lint

# Format code with Prettier
pnpm format

# Type check with TypeScript
pnpm typecheck

# Database management with Prisma
pnpm exec prisma studio       # Inspect local database
pnpm exec prisma migrate dev  # Local development only
pnpm exec prisma generate     # Generate Prisma Client
pnpm exec prisma db seed      # Optional local admin bootstrap
```

---

## 🔐 Environment Variables

Copy [.env.example](.env.example) to .env and replace the placeholder PostgreSQL URL and JWT secret with development-only values. For local admin bootstrap, set the seed variables before running the seed command. Environment scopes and setup are documented in [Development setup](docs/development.md).

> Never commit actual secrets or connect local/preview development to production data.

---

## 🗄️ Database Models

### Core Models

#### **User** - System Administrators

```prisma
model User {
  id        Int      @id @default(autoincrement())
  username  String   @unique
  email     String?  @unique
  password  String   // Hashed with bcrypt
  fullName  String
  role      String   @default("admin")
  isActive  Boolean  @default(true)
  lastLogin DateTime?
}
```

#### **Blogs** - Blog Articles

```prisma
model Blogs {
  id                 Int      @id @default(autoincrement())
  slug               String   @unique
  title              String
  excerpt            String?
  content            String   // Markdown format
  contentType        String   @default("markdown")
  published          Boolean  @default(false)
  category           String
  author             String
  featuredImage      String?
  readingTimeMinutes Int      @default(1)
  labels             Json     @default("[]")
  views              Int      @default(0)
}
```

#### **Project** - Portfolio Projects

```prisma
model Project {
  id            Int      @id @default(autoincrement())
  photos        Json     // Array of image URLs
  viewCount     Int      @default(0)
  name          String
  description   String
  year          Int
  category      String
  projectLink   String?
  requesterName String?
  technologies  Json     // Array of tech stack
  isActive      Boolean  @default(true)
}
```

#### **TeamMember** - Team Members

```prisma
model TeamMember {
  id            Int      @id @default(autoincrement())
  photo         String
  firstName     String
  lastName      String
  jobTitles     Json     // Array of job titles
  githubLink    String?
  linkedinLink  String?
  instagramLink String?
  resumeFile    String?
  viewCount     Int      @default(0)
}
```

#### **Order** - Orders

```prisma
model Order {
  id          Int      @id @default(autoincrement())
  category    Json     // Selected service categories
  users       Json     // Array of user info
  description String
}
```

Other models: `Achievement`, `Contact`, `Slider`, `Newsletter`, `PageView`, `BlogView`, `SocialMedia`, `TermsPage`

For complete details, refer to `prisma/schema.prisma` file.

---

## 🤝 Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for branches, Conventional Commits, local checks, PRs and maintainer-approved merges. Normal work targets develop, not main. Check existing issues before reporting bugs, and use [private security reporting](SECURITY.md) for vulnerabilities.

This repository is public for visibility; it does not include an open-source license. Obtain the owner's permission before using or redistributing code or assets.

---

## Engineering Handbook

Start with the [documentation index](docs/README.md). The guides cover:

- [Git and GitHub workflow](CONTRIBUTING.md)
- [FaraIdeh design system](docs/design-system.md)
- [Development setup and environment](docs/development.md)
- [Architecture and implementation conventions](docs/architecture.md)
- [Quality gates and testing plan](docs/quality.md)
- [Deployment and release runbook](docs/deployment.md)
- [Security policy](SECURITY.md)
- [Architecture decision records](docs/adr/README.md)

---

## 👨‍💻 Development Team

<table>
  <tr>
    <td align="center">
      <img src="https://github.com/mohammad-ali-saberi.png" width="100px;" alt="MohammadAli Saberi"/><br />
      <sub><b>MohammadAli Saberi</b></sub><br />
      <sub>Full-Stack Developer & Project Manager</sub><br />
      <a href="https://github.com/mohammad-ali-saberi">GitHub</a> •
      <a href="https://linkedin.com/in/mohammad-ali-saberi">LinkedIn</a>
    </td>
  </tr>
</table>

---

## 🔗 Important Links

- **🌐 Official Website**: [fara-ideh.ir](https://fara-ideh.ir)
- **📦 Repository**: [github.com/mohammad-ali-saberi/FaraIdeh](https://github.com/mohammad-ali-saberi/FaraIdeh)
- **💼 LinkedIn**: [mohammad-ali-saberi](https://linkedin.com/in/mohammad-ali-saberi)
- **📸 Instagram**: [@mohammad_ali_saberi87](https://www.instagram.com/mohammad_ali_saberi87)
- **💬 Telegram**: [@FaraidehSupport](https://t.me/FaraidehSupport)
- **📝 Blog**: [fara-ideh.ir/blogs](https://fara-ideh.ir/blogs)
- **💼 Projects**: [fara-ideh.ir/projects](https://fara-ideh.ir/projects)

---

## 🌟 Support This Project

If you found this project useful:

- ⭐ Give this repository a **Star**
- 🔄 **Share** it with others
- 🐛 Report bugs
- 💡 Suggest new ideas

---

<div align="center">

### Made with ❤️ by FaraIdeh Team

**[⬆ Back to top](#faraideh)**

</div>
