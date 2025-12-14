# FileMaker Admin Console

A modern web-based administration console for FileMaker Server built with Next.js, TypeScript, and Tailwind CSS.

## Features

- 🔐 **Authentication** - Secure login with Basic Authentication
- 📊 **Dashboard** - Overview of server status, databases, and clients
- 💾 **Database Management** - View and manage FileMaker databases
- 👥 **Client Management** - Monitor and manage connected clients
- ⚙️ **Server Configuration** - View server information and status
- 🎨 **Modern UI** - Clean, responsive interface built with Tailwind CSS

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- FileMaker Server with Admin API enabled

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd FileMaker-Admin-Console
```

2. Install dependencies:
```bash
npm install
```

3. Configure the API base URL (optional):
Create a `.env.local` file:
```
NEXT_PUBLIC_API_BASE_URL=https://your-filemaker-server.com
```

**Note**: For FileMaker Server 19+, the Admin API is typically accessible via HTTPS on port 443. For older versions, you may need to use port 16000 (e.g., `http://your-server:16000`).

By default, the app will use `https://klauslarsen.app`.

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
FileMaker-Admin-Console/
├── app/                    # Next.js app directory
│   ├── dashboard/          # Dashboard page
│   ├── databases/          # Database management
│   ├── clients/            # Client management
│   ├── server/             # Server information
│   ├── settings/           # Settings page
│   ├── login/              # Login page
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Home page (redirects)
├── components/             # React components
│   └── Layout.tsx         # Main layout with sidebar
├── lib/                    # Utilities and API client
│   ├── api-client.ts      # API client implementation
│   ├── store.ts           # Zustand state management
│   └── utils.ts           # Utility functions
└── public/                 # Static assets
```

## API Integration

The application integrates with the FileMaker Server Admin API. The API client (`lib/api-client.ts`) handles:

- Authentication (Basic Auth and Bearer tokens)
- API request/response handling
- Error handling and token management
- Automatic token refresh

## Technologies Used

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **Zustand** - Lightweight state management
- **React Hook Form** - Form handling
- **Zod** - Schema validation
- **Axios** - HTTP client
- **Lucide React** - Icon library

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## License

This project is for use with FileMaker Server and follows FileMaker's licensing terms.
