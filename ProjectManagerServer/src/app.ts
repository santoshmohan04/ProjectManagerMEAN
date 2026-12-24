import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'mongo-sanitize';
import hpp from 'hpp';
import { config } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { authenticate } from './middleware/auth.middleware.js';
import { auditMiddleware } from './modules/audit/audit.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/user/user.routes.js';
import projectRoutes from './modules/project/project.routes.js';
import taskRoutes from './modules/task/task.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import testRoutes from './modules/test/routes/test.routes.js';

const app = express();

// Security middleware
app.use(helmet()); // Set security headers

// Rate limiting - 100 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});
app.use(limiter);

// CORS configuration with allowed origins from environment
const corsOptions = {
  origin: config.corsOrigins,
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Body parser with size limit
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

// Data sanitization against NoSQL query injection
app.use((req, res, next) => {
  // Sanitize body (can be reassigned)
  if (req.body) {
    req.body = mongoSanitize(req.body);
  }
  // For query and params, sanitize individual values since they're read-only
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      const value = req.query[key];
      if (value !== undefined) {
        (req.query as any)[key] = mongoSanitize(value);
      }
    });
  }
  if (req.params) {
    Object.keys(req.params).forEach(key => {
      const value = req.params[key];
      if (value !== undefined) {
        req.params[key] = mongoSanitize(value);
      }
    });
  }
  next();
});

// Prevent HTTP Parameter Pollution
app.use(hpp());

// Audit logging middleware
app.use(auditMiddleware.auditLogger.bind(auditMiddleware));

// Swagger setup
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Project Manager API',
      version: '1.0.0',
      description: 'API documentation for Project Manager MEAN app',
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
      },
    ],
    components: {
      schemas: {
        Project: {
          type: 'object',
          properties: {
            Project: { type: 'string', description: 'Name of the project' },
            Priority: {
              type: 'number',
              description: 'Priority of the project',
            },
            Manager_ID: { type: 'string', description: 'Assigned manager ID' },
            Start_Date: {
              type: 'string',
              format: 'date-time',
              description: 'Project start date',
            },
            End_Date: {
              type: 'string',
              format: 'date-time',
              description: 'Project end date',
            },
            Tasks: {
              type: 'array',
              description: 'List of tasks under this project',
              items: {
                type: 'object',
                properties: {
                  Task_ID: { type: 'string' },
                  Status: { type: 'string' },
                },
              },
            },
          },
          required: [
            'Project',
            'Priority',
            'Manager_ID',
            'Start_Date',
            'End_Date',
          ],
        },
        Task: {
          type: 'object',
          properties: {
            Title: { type: 'string' },
            Description: { type: 'string' },
            Project: { type: 'string' },
            User: { type: 'string' },
            Parent: { type: 'string' },
            Status: { type: 'string' },
            Priority: { type: 'number' },
          },
        },
        User: {
          type: 'object',
          properties: {
            uuid: {
              type: 'string',
              description: 'Unique user identifier (UUID v7)',
            },
            firstName: {
              type: 'string',
              description: 'User first name',
            },
            lastName: {
              type: 'string',
              description: 'User last name',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
            },
            employeeId: {
              type: 'string',
              description: 'Employee ID (optional)',
            },
            role: {
              type: 'string',
              enum: ['ADMIN', 'MANAGER', 'USER'],
              description: 'User role',
            },
            isActive: {
              type: 'boolean',
              description: 'Whether the user is active',
            },
            lastLogin: {
              type: 'string',
              format: 'date-time',
              description: 'Last login timestamp',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Account creation timestamp',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp',
            },
            fullName: {
              type: 'string',
              description: 'Computed full name (virtual field)',
            },
          },
          required: ['uuid', 'firstName', 'lastName', 'email', 'passwordHash', 'role', 'isActive', 'createdAt', 'updatedAt'],
        },
      },
    },
  },
  apis: ['./src/modules/**/*.routes.ts'], // Path to the API docs
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// A friendly landing page for developers opening the API host in a browser.
app.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101827"><title>Project Manager API</title>
  <style>
    :root{color-scheme:dark;--bg:#0b1020;--panel:#131c30;--line:#26344d;--muted:#a7b4c9;--ink:#f4f7fb;--accent:#72e0c0;--blue:#91b8ff}
    *{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 75% -15%,#25436b 0,transparent 45%),var(--bg);color:var(--ink);font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh}
    main{width:min(1060px,calc(100% - 40px));margin:0 auto;padding:64px 0 48px}.top{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:14px}.mark{display:grid;place-items:center;width:36px;height:36px;border:1px solid #41627c;border-radius:11px;color:var(--accent);font-weight:800}
    .hero{padding:60px 0 38px;max-width:760px}.eyebrow{color:var(--accent);font-size:12px;font-weight:750;letter-spacing:.16em;text-transform:uppercase}h1{font-size:clamp(40px,7vw,68px);letter-spacing:-.055em;line-height:1.06;margin:14px 0 18px}p{color:var(--muted);margin:0}.hero p{font-size:18px;max-width:650px}.status{display:inline-flex;align-items:center;gap:9px;margin-top:26px;padding:8px 13px;border:1px solid #285744;border-radius:99px;background:#12291f;color:#c5f5df;font-size:13px}.dot{width:8px;height:8px;border-radius:50%;background:#57dfa1;box-shadow:0 0 14px #57dfa1}
    .grid{display:grid;grid-template-columns:1.08fr .92fr;gap:16px}.card{background:linear-gradient(145deg,#172238,#111a2c);border:1px solid var(--line);border-radius:18px;padding:25px}.card h2{font-size:18px;margin:0 0 5px}.card>p{font-size:14px;margin-bottom:20px}.routes{display:grid;gap:9px}.route{display:flex;align-items:center;gap:11px;padding:10px 12px;background:#0d1526;border:1px solid #1d2a40;border-radius:10px;font-size:14px}.method{width:50px;text-align:center;font-size:10px;font-weight:800;letter-spacing:.05em;color:#14241d;background:var(--accent);padding:3px 5px;border-radius:5px}.path{color:#e8effb;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}.note{color:var(--muted);font-size:12px;margin-left:auto}.steps{display:grid;gap:17px}.step{display:grid;grid-template-columns:29px 1fr;gap:11px}.num{display:grid;place-items:center;width:27px;height:27px;border-radius:8px;background:#21344b;color:var(--blue);font-size:12px;font-weight:750}.step b{display:block;font-size:14px}.step span{display:block;color:var(--muted);font-size:13px;margin-top:1px}code{color:#c5dcff;background:#0b1425;padding:2px 5px;border-radius:5px;font-size:.9em}.footer{display:flex;gap:16px;flex-wrap:wrap;margin-top:17px;padding:19px 23px;border:1px solid var(--line);border-radius:15px;background:#111a2b}.footer a{color:#a8c8ff;text-decoration:none;font-size:14px}.footer a:hover{text-decoration:underline}.footer span{color:var(--muted);font-size:14px;margin-right:auto}
    @media(max-width:720px){main{padding-top:28px}.hero{padding:42px 0 28px}.grid{grid-template-columns:1fr}.card{padding:20px}.note{display:none}.footer{gap:12px}.footer span{flex-basis:100%}}
  </style>
</head>
<body><main>
  <div class="top"><div class="mark">PM</div><span>PROJECT MANAGER <span style="color:#61708a">/</span> DEVELOPER API</span></div>
  <section class="hero"><div class="eyebrow">Backend service · Port ${config.port}</div><h1>Your project workspace,<br>ready to connect.</h1><p>This API powers project planning, task tracking, team access, and activity history. Use the guide below to connect a client or explore the available endpoints.</p><div class="status"><i class="dot"></i> API server is running</div></section>
  <section class="grid">
    <article class="card"><h2>API areas</h2><p>Requests use JSON. Protected endpoints require a bearer token from login.</p><div class="routes">
      <div class="route"><span class="method">POST</span><span class="path">/auth/login</span><span class="note">Get access token</span></div>
      <div class="route"><span class="method">POST</span><span class="path">/auth/register</span><span class="note">Create an account</span></div>
      <div class="route"><span class="method">GET</span><span class="path">/projects</span><span class="note">Projects</span></div>
      <div class="route"><span class="method">GET</span><span class="path">/tasks</span><span class="note">Tasks</span></div>
      <div class="route"><span class="method">GET</span><span class="path">/users</span><span class="note">Team members</span></div>
      <div class="route"><span class="method">GET</span><span class="path">/dashboard/overview</span><span class="note">Dashboard metrics</span></div>
      <div class="route"><span class="method">GET</span><span class="path">/audit/recent</span><span class="note">Recent activity</span></div>
    </div></article>
    <article class="card"><h2>Get started</h2><p>A quick path from a running server to your first API request.</p><div class="steps">
      <div class="step"><div class="num">1</div><div><b>Connect MongoDB</b><span>Set <code>MONGODB_CONNECTION_STRING</code>; local default is <code>mongodb://localhost:27017/projectmanager</code>.</span></div></div>
      <div class="step"><div class="num">2</div><div><b>Sign in</b><span>Send <code>POST /auth/login</code> with your email and password.</span></div></div>
      <div class="step"><div class="num">3</div><div><b>Authorize requests</b><span>Pass the returned token as <code>Authorization: Bearer &lt;token&gt;</code>.</span></div></div>
      <div class="step"><div class="num">4</div><div><b>Explore the API</b><span>Use the endpoint reference for request bodies, filters, and response shapes.</span></div></div>
    </div></article>
  </section>
  <nav class="footer" aria-label="Developer resources"><span>Developer resources</span><a href="/api-docs">Interactive API explorer</a></nav>
</main></body></html>`);
});

// Routes
app.use('/auth', authRoutes);
app.use('/users', authenticate, userRoutes);
app.use('/projects', authenticate, projectRoutes);
app.use('/tasks', authenticate, taskRoutes);
app.use('/dashboard', authenticate, dashboardRoutes);
app.use('/audit', authenticate, auditRoutes);
app.use('/test', authenticate, testRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
