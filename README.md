# Connectify The World

A real-time social networking and communication platform that helps users connect, chat, and communicate through audio and video calls.

**Repository Owner:** Madhav Bagal
**GitHub:** [bagalmadhav](https://github.com/bagalmadhav)

## Project Overview

Connectify is a full-stack web application designed to bring people together through online communication.

Users can create accounts, discover other users, send and manage connection requests, exchange real-time messages, receive notifications, and communicate through audio and video calls.

## Key Features

- **User Authentication:** Secure registration, login, and session management using JWT and HTTP-only cookies.
- **User Discovery:** Find other users using their email addresses.
- **Connection Management:** Send, accept, reject, and manage connection requests.
- **Real-Time Messaging:** Exchange messages using WebSocket communication.
- **Audio and Video Calling:** WebRTC-based communication with WebSocket signaling.
- **Notifications:** Receive updates about relevant application activities.
- **Responsive Interface:** Access the application through a modern web interface.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type-safe application development |
| Vite | Frontend build tooling |
| Node.js | Backend runtime |
| Express.js | Backend API development |
| MongoDB Atlas | Database hosting |
| WebSocket | Real-time communication and signaling |
| WebRTC | Audio and video communication |
| JWT | Authentication |
| Tailwind CSS | User interface styling |
| Docker | Container support |
| Cloudflare Pages | Frontend hosting and same-origin proxy |
| Render | Backend hosting |

## Application Architecture

The application uses a separate frontend, backend, and database architecture.

1. **Cloudflare Pages:** Hosts the React frontend and provides same-origin Pages Functions for API and WebSocket proxying.
2. **Render:** Runs the Node.js and Express.js backend, including API endpoints and the WebSocket server.
3. **MongoDB Atlas:** Stores application data such as user accounts, connections, and conversations.

The same-origin proxy helps maintain authentication across desktop and mobile browsers by routing frontend requests through the frontend domain.

## Deployment

**Frontend:**
https://connectifytheworld.pages.dev

**Backend:**
https://connectify-backend-gd0k.onrender.com

**Source Code:**
https://github.com/bagalmadhav/ConnectifyTheWorld

## Project Structure

```text
ConnectifyTheWorld/
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ package.json
â”‚   â””â”€â”€ ...
â”œâ”€â”€ connectify/
â”‚   â”œâ”€â”€ functions/
â”‚   â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ public/
â”‚   â””â”€â”€ package.json
â”œâ”€â”€ images/
â”œâ”€â”€ .github/
â””â”€â”€ README.md
```

## Screenshots

View the application screenshots in the [images directory](https://github.com/bagalmadhav/ConnectifyTheWorld/tree/main/images).

## Local Development

Clone the repository:

```bash
git clone https://github.com/bagalmadhav/ConnectifyTheWorld.git
cd ConnectifyTheWorld
```

Install and run the frontend and backend using their respective package scripts.

Configure the required environment variables before starting the backend. Refer to the backend environment example file for the required configuration.

## Author

**Madhav Bagal**

GitHub: https://github.com/bagalmadhav

---

*Connectify The World â€” Bringing people closer through technology.*
