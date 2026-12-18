
# Library Management System – Frontend

A responsive web application for the Library Management System, built with **React, TypeScript, and Vite**.

The frontend integrates with the ASP.NET Core backend API to provide authentication, book management, borrowing, and returning functionality.

## Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS v4
- Axios
- React Router DOM
- JWT Authentication

## Features

### Authentication
- User login.
- JWT token storage.
- Protected routes.
- Logout functionality.

### Book Search
- Browse available books.
- Search books by title, author, ISBN, and category.
- Automatic search after entering at least 3 characters.
- Pagination.
- View book details.

### Book Management

Available to Admin and Moderator:

- Add books.
- Edit book information.
- Manage book availability.
- View deleted books.
- Restore deleted books.

Admin-only functionality:

- Delete books.

### Borrowing Management
- Borrow multiple books.
- View personal borrowing history.
- View borrowing and due dates.
- Select multiple borrowed books for return.
- Return multiple books in one request.

### Responsive UI
- Sidebar navigation.
- Responsive hamburger menu.
- Login page.
- Book Search page.
- My Borrowing / Return page.

## Requirements

- Node.js
- npm
- Running Library Management Backend API

## Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/library-management-frontend.git
cd library-management-frontend
```

Install dependencies:

```bash
npm install
```

## Environment Configuration

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://localhost:5026/api/v1
```

The frontend uses this value to connect to the backend API.

## Run the Application

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## Build for Production

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Project Structure

```text
library-management-frontend/
├── src/
│   ├── api/
│   │   ├── axios.tsx
│   │   ├── authApi.tsx
│   │   ├── bookApi.tsx
│   │   └── borrowApi.tsx
│   │
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── BooksPage.tsx
│   │   └── MyBorrowingPage.tsx
│   │
│   ├── types/
│   │   ├── auth.tsx
│   │   ├── book.tsx
│   │   └── borrow.tsx
│   │
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## API Integration

The frontend communicates with the backend through Axios.

API base URL:

```text
http://localhost:5026/api/v1
```

JWT authentication is provided through the HTTP Authorization header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## User Roles

| Feature | EndUser | Moderator | Admin |
|---|:---:|:---:|:---:|
| Browse books | ✓ | ✓ | ✓ |
| Search books | ✓ | ✓ | ✓ |
| Borrow books | ✓ | ✓ | ✓ |
| Return books | ✓ | ✓ | ✓ |
| Create books | | ✓ | ✓ |
| Edit books | | ✓ | ✓ |
| Delete books | | | ✓ |
| Restore books | | ✓ | ✓ |
