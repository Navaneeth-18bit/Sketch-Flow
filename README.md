# SketchFlow 🎨🤖

<div align="center">

### AI-Powered Smart Teaching Platform

Transform rough classroom sketches into professional diagrams with AI-generated explanations.

![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js)
![Express](https://img.shields.io/badge/Express.js-000000?logo=express)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-06B6D4?logo=tailwindcss)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite)

</div>

---

# 📖 Overview

SketchFlow is an AI-powered educational platform that enables teachers to convert rough hand-drawn classroom sketches into clean, structured diagrams with automatically generated explanations.

Instead of spending time recreating diagrams digitally after class, teachers can simply sketch naturally, provide a small amount of context, and let AI reconstruct the diagram while generating educational explanations.

---

# ✨ Features

- 🎨 Interactive Drawing Canvas
- 🤖 AI Diagram Reconstruction
- 📖 AI Generated Explanations
- 🖼 Export as SVG / PNG
- 💾 Save Teaching Sessions
- 🔐 JWT Authentication
- ⚡ Real-time Updates
- 📚 Session Management
- 💬 AI Assistant Support
- 🌙 Modern Responsive UI

---

# 🛠 Tech Stack

## Frontend

- React
- Vite
- Tailwind CSS
- Context API
- Perfect Freehand

## Backend

- Node.js
- Express.js

## Database

- Supabase

## Authentication

- JWT Authentication

## AI

- Claude AI
- GPT-4o

## Communication

- REST APIs
- WebSockets

---

# 📂 Project Structure

```
SketchFlow
│
├── Client
│   ├── public
│   ├── src
│   │   ├── assets
│   │   ├── components
│   │   ├── contexts
│   │   ├── types
│   │   ├── utils
│   │   ├── App.jsx
│   │   ├── constants.js
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── Server
│   ├── controllers
│   ├── middleware
│   ├── routes
│   ├── utils
│   ├── Dockerfile
│   ├── swagger.yaml
│   ├── index.js
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

# 🚀 Getting Started

## Clone Repository

```bash
git clone https://github.com/<username>/SketchFlow.git
```

```
cd SketchFlow
```

---

# Install Dependencies

## Client

```bash
cd Client
npm install
```

## Server

```bash
cd ../Server
npm install
```

---

# Environment Variables

Create a `.env` file inside the **Server** directory.

Example

```env
PORT=5000

SUPABASE_URL=

SUPABASE_ANON_KEY=

JWT_SECRET=

CLAUDE_API_KEY=

OPENAI_API_KEY=
```

For the frontend, create `Client/.env` from `Client/.env.example`. The default
`VITE_API_URL=/api` uses the frontend's localhost origin and Vite proxies API
and Socket.IO requests to `http://localhost:5000`. To use a public backend,
set `VITE_API_URL` to its API URL, for example `https://your-backend.example/api`.
The same setting is used for HTTP and Socket.IO connections.

---

# Running the Application

## Start Backend

```bash
cd Server
npm run dev
```

---

## Start Frontend

```bash
cd Client
npm run dev
```

The application will usually be available at

```
Frontend:
http://localhost:5173

Backend:
http://localhost:5000
```

---

# API Documentation

Swagger documentation is included.

```
Server/swagger.yaml
```

After running the backend, open

```
http://localhost:5000/api-docs
```

*(if Swagger middleware is enabled)*

---

# Screenshots

## Landing Page

<img src="screenshots/landing.png" width="900"/>

---

## Drawing Canvas

<img src="screenshots/canvas.png" width="900"/>

---

## AI Analysis

<img src="screenshots/analysis.png" width="900"/>

---

## Generated Diagram

<img src="screenshots/result.png" width="900"/>

---

# Workflow

```
Teacher
     │
     ▼
Draw Diagram
     │
     ▼
Provide Context
     │
     ▼
AI Processing
     │
     ▼
Generate Clean Diagram
     │
     ▼
Generate Explanation
     │
     ▼
Save / Export
```

---

# Future Improvements

- Collaborative Whiteboard
- OCR Support
- Version History
- Classroom Sharing
- AI Quiz Generator
- PDF Export
- Mobile Support
- Multi-language Support

---

# Contributors

| Name | Role |
|------|------|
| Navaneeth Raj | Developer |
| Nidhin M. M | Developer |
| **Swantin Jo Mathew** | Developer |
| Tanmay Suresh | Developer |

Government Model Engineering College

Department of Computer Engineering

---

# Contributing

Contributions are welcome!

1. Fork this repository.

2. Create a new branch.

```bash
git checkout -b feature-name
```

3. Commit changes.

```bash
git commit -m "Added feature"
```

4. Push your branch.

```bash
git push origin feature-name
```

5. Create a Pull Request.

---

# License

This project is licensed under the MIT License.

---

# ⭐ Show your support

If you found this project useful, please consider giving it a ⭐ on GitHub.

```
Made with ❤️ using React, Node.js and AI.
```