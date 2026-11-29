
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcrypt';

import { PrismaClient } from '@prisma/client';
import { PrismaNeonHTTP } from '@prisma/adapter-neon';

import { GoogleGenAI } from '@google/genai';
import multer from 'multer';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';

// 1. Check that the database connection string exists
if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL not loaded — start with: node --watch --env-file=.env index.js'
  );
}

// 2. Initialize Prisma with the Neon HTTPS adapter
const adapter = new PrismaNeonHTTP(process.env.DATABASE_URL, {});

const prisma = new PrismaClient({ adapter });

// 4. Initialize Gemini AI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// 5. Configure Multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// 6. Middleware: Require login
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({
      error: 'Please log in'
    });
  }

  next();
}

// 3. Initialize Express
const app = express();

// 4. Middleware
app.use(express.json());

app.use(session({
  secret: 'docchat-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    maxAge: 1000 * 60 * 60 * 24
  }
}));

// 5. Route: GET /api/health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server is alive'
  });
});

// 6. Route: POST /api/register
app.post('/api/register', async (req, res) => {
  const { email, name, password } = req.body;
    console.log('Registration request received:', {
    email,
    name,
    passwordReceived: Boolean(password)
  });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword
      }
    });

    req.session.userId = user.id;

    res.status(201).json({
      id: user.id,
      name: user.name
    });

  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        error: 'Email already registered'
      });
    }

    res.status(500).json({
      error: 'Registration failed'
    });
  }
});

// 7. Route: POST /api/login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }
    req.session.userId = user.id;

    res.json({
      id: user.id,
      name: user.name
    });

  } catch (error) {
    res.status(500).json({
      error: 'Login failed'
    });
  }
});

// 8. Route: GET /api/me
app.get('/api/me', async (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.session.userId },
      select: {
        id: true,
        name: true,
        email: true
      }
    });

    if (!user) {
      return res.json({ user: null });
    }

    res.json({ user });

  } catch (error) {
    console.error('Error checking session:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 9. Route: POST /api/logout
app.post('/api/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        error: 'Logout failed'
      });
    }

    res.clearCookie('connect.sid');

    res.json({
      message: 'Logged out successfully'
    });
  });
});
// UPLOAD: receive a file from a logged-in user,
// extract its text, and save it as a Document row
app.post('/api/upload', requireLogin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a file first.' });
    }

    let text = '';

    if (req.file.mimetype === 'application/pdf') {
      const parsed = await pdfParse(req.file.buffer);
      text = parsed.text;
    } else {
      text = req.file.buffer.toString('utf-8');
    }

    const doc = await prisma.document.create({
      data: {
        title: req.file.originalname,
        content: text,
        userId: req.session.userId
      }
    });

    res.json({
      id: doc.id,
      title: doc.title,
      chars: text.length
    });

  } catch (e) {
    console.error('Upload error:', e);

    res.status(400).json({
      error: 'Could not read that file. Try a text-based PDF or a .txt file.'
    });
  }
});
// CHAT: answer questions using ONLY the user's uploaded document
app.post('/api/chat', requireLogin, async (req, res) => {
  const { message, documentId } = req.body;

  if (!message || !documentId) {
    return res.status(400).json({
      error: 'Please provide a message and document ID.'
    });
  }

  try {
    const doc = await prisma.document.findFirst({
      where: {
        id: Number(documentId),
        userId: req.session.userId
      }
    });

    if (!doc) {
      return res.status(404).json({
        error: 'Upload a document first.'
      });
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL,
      contents: message,
      config: {
        systemInstruction:
          `You are a study assistant. Answer the student's question using ONLY ` +
          `the course material below. If the answer is not in it, reply ` +
          `"That isn't covered in this material." Never use outside knowledge.\n\n` +
          `=== COURSE MATERIAL ===\n${doc.content}`
      }
    });

    res.json({
      reply: response.text
    });

  } catch (error) {
    console.error('Chat error:', error);

    res.status(500).json({
      error: 'DocChat is unavailable right now.'
    });
  }
});
// 10. Start the server
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
