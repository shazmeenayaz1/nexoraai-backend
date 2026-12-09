import mammoth from "mammoth";

// ============================================================================
// COMPREHENSIVE SKILL TAXONOMY
// ============================================================================
const SKILL_TAXONOMY = {
  // Web & Frontend
  javascript: { category: "Frontend", label: "JavaScript", synonyms: ["js", "es6", "ecmascript"] },
  typescript: { category: "Frontend", label: "TypeScript", synonyms: ["ts"] },
  react: { category: "Frontend", label: "React", synonyms: ["reactjs", "react.js"] },
  vue: { category: "Frontend", label: "Vue.js", synonyms: ["vue", "vuejs"] },
  angular: { category: "Frontend", label: "Angular", synonyms: ["angularjs"] },
  nextjs: { category: "Frontend", label: "Next.js", synonyms: ["next", "next.js"] },
  html: { category: "Frontend", label: "HTML5", synonyms: ["html"] },
  css: { category: "Frontend", label: "CSS3", synonyms: ["css", "sass", "scss"] },
  tailwind: { category: "Frontend", label: "Tailwind CSS", synonyms: ["tailwindcss"] },
  redux: { category: "Frontend", label: "Redux", synonyms: ["redux toolkit", "rtk"] },

  // Backend & APIs
  nodejs: { category: "Backend", label: "Node.js", synonyms: ["node", "node.js"] },
  express: { category: "Backend", label: "Express.js", synonyms: ["express"] },
  python: { category: "Backend/Data", label: "Python", synonyms: ["py"] },
  fastapi: { category: "Backend", label: "FastAPI", synonyms: [] },
  django: { category: "Backend", label: "Django", synonyms: [] },
  flask: { category: "Backend", label: "Flask", synonyms: [] },
  java: { category: "Backend", label: "Java", synonyms: ["spring boot", "springboot"] },
  csharp: { category: "Backend", label: "C# (.NET)", synonyms: ["c#", ".net", "dotnet", "asp.net"] },
  php: { category: "Backend", label: "PHP (Laravel)", synonyms: ["php", "laravel"] },
  rest: { category: "Backend", label: "REST APIs", synonyms: ["restful", "rest api", "rest apis"] },
  graphql: { category: "Backend", label: "GraphQL", synonyms: [] },

  // Databases
  sql: { category: "Database", label: "SQL", synonyms: ["relational database", "rdbms"] },
  postgresql: { category: "Database", label: "PostgreSQL", synonyms: ["postgres"] },
  mysql: { category: "Database", label: "MySQL", synonyms: [] },
  mongodb: { category: "Database", label: "MongoDB", synonyms: ["mongo", "nosql"] },
  redis: { category: "Database", label: "Redis", synonyms: ["caching", "in-memory cache"] },

  // DevOps & Cloud
  git: { category: "Tools", label: "Git & GitHub", synonyms: ["github", "version control", "gitlab"] },
  docker: { category: "DevOps", label: "Docker", synonyms: ["containerization", "containers"] },
  kubernetes: { category: "DevOps", label: "Kubernetes", synonyms: ["k8s"] },
  aws: { category: "Cloud", label: "AWS", synonyms: ["amazon web services", "ec2", "s3", "lambda"] },
  cicd: { category: "DevOps", label: "CI/CD Pipelines", synonyms: ["ci/cd", "github actions", "jenkins"] },
  linux: { category: "DevOps", label: "Linux Basics", synonyms: ["bash", "shell scripting", "ubuntu"] },

  // Data & AI
  pandas: { category: "Data", label: "Pandas", synonyms: [] },
  numpy: { category: "Data", label: "NumPy", synonyms: [] },
  tableau: { category: "Data", label: "Tableau / Power BI", synonyms: ["power bi", "powerbi", "data visualization"] },
  data_analysis: { category: "Data", label: "Data Analysis (EDA)", synonyms: ["eda", "exploratory data analysis", "statistics"] },
  machine_learning: { category: "AI/ML", label: "Machine Learning (Scikit-Learn)", synonyms: ["ml", "scikit-learn", "sklearn"] },
  pytorch: { category: "AI/ML", label: "PyTorch / Deep Learning", synonyms: ["tensorflow", "deep learning"] },
};

// ============================================================================
// DOMAIN INTELLIGENCE PROFILES: 100% TAILORED PER CAREER
// ============================================================================
const CAREER_DOMAINS = {
  frontend: {
    matchKeywords: ["frontend", "front-end", "ui", "web developer", "react developer"],
    roleName: "Frontend Developer",
    benchmarkSkills: ["html", "css", "javascript", "react", "typescript", "tailwind", "git", "rest", "redux"],
    experienceBaseline: 1,
    domainDescription: "Building responsive, accessible, high-performance user interfaces and integrating RESTful APIs.",
    interviewBank: [
      {
        topic: "React & Component Lifecycle",
        difficulty: "Medium",
        question: "What is the difference between controlled and uncontrolled components in React, and when would you use each?",
        modelAnswer: "Controlled components have their form data handled by a React component state (using useState). Uncontrolled components store their own state internally in the DOM (accessed using a ref). Controlled components are preferred for validation and dynamic UI updates."
      },
      {
        topic: "JavaScript Fundamentals",
        difficulty: "Medium",
        question: "Explain the JavaScript Event Loop and how microtasks (Promises) differ from macrotasks (setTimeout).",
        modelAnswer: "JavaScript is single-threaded. Synchronous code runs first on the call stack. When async tasks complete, microtasks (Promise.then, queueMicrotask) are executed immediately before the next macrotask (setTimeout, setInterval, I/O) is processed."
      },
      {
        topic: "Modern CSS & Responsive Design",
        difficulty: "Easy",
        question: "What are the key differences between CSS Flexbox and CSS Grid, and how do you decide which one to use?",
        modelAnswer: "Flexbox is one-dimensional (handles layouts along either a row OR a column). CSS Grid is two-dimensional (handles both rows AND columns simultaneously). Use Flexbox for navigation bars and linear lists; use Grid for page-level layouts and photo/card galleries."
      },
      {
        topic: "Web Performance & Optimization",
        difficulty: "Medium",
        question: "How do you optimize a React web application to achieve fast page load times and improve Core Web Vitals?",
        modelAnswer: "Key techniques include: code-splitting routes using React.lazy and Suspense, optimizing and compressing images (WebP/AVIF), memoizing expensive calculations with useMemo/useCallback, and eliminating unused CSS/JS bundles."
      }
    ],
    projectsBank: [
      {
        title: "Responsive E-Commerce Product Catalog with Cart State",
        description: "Build an interactive product catalog featuring category filtering, live search with debouncing, sorting, and persistent cart state with local storage.",
        techStack: ["React", "TypeScript", "Tailwind CSS", "REST API"],
        impact: "Directly proves proficiency in component architecture, state management, and responsive UI design."
      },
      {
        title: "Interactive Kanban Task Management Board",
        description: "Create a drag-and-drop task workflow board with columns (To Do, In Progress, Done), customizable tags, and modal task editing.",
        techStack: ["React", "JavaScript", "CSS Modules", "HTML5 Drag & Drop"],
        impact: "Showcases deep understanding of DOM event handling, modular CSS, and complex component interactions."
      }
    ],
    roadmapGenerator: (missingList) => [
      {
        week: "Week 1",
        title: "Core UI Foundations & Modern JavaScript/TypeScript",
        hours: "8-10 Hours",
        description: `Strengthen core syntax, ES6+ features, and TypeScript typings needed for modern frontend engineering.`,
        tasks: [
          "Master ES6+ arrow functions, destructuring, spread operators, async/await, and array methods (map, filter, reduce)",
          "Practice TypeScript interface definitions, union types, and typing React component props",
          "Build a responsive layout using modern semantic HTML5 and CSS Flexbox/Grid"
        ],
        resource: "Official MDN Web Docs: https://developer.mozilla.org/en-US/docs/Web/JavaScript"
      },
      {
        week: "Week 2",
        title: "Component State, Hooks & API Integration",
        hours: "10-12 Hours",
        description: "Master React hook mechanics (useState, useEffect, useMemo) and seamless async data fetching.",
        tasks: [
          "Build custom hooks for fetching data with loading, error, and success states",
          "Implement debounced search inputs to prevent redundant API calls",
          "Integrate a public REST API (e.g., FakeStore API or GitHub Users API)"
        ],
        resource: "Official React Documentation: https://react.dev/learn"
      },
      {
        week: "Week 3",
        title: "Global State Management, Form Validation & Styling",
        hours: "10-12 Hours",
        description: "Organize clean application-level state and design polished, accessible form interfaces.",
        tasks: [
          "Set up lightweight global state using React Context or Redux Toolkit / Zustand",
          "Implement client-side form validation with user-friendly error messages",
          "Ensure accessibility (a11y) standards: proper ARIA attributes, keyboard navigation, and color contrast"
        ],
        resource: "Tailwind CSS Docs: https://tailwindcss.com/docs"
      },
      {
        week: "Week 4",
        title: "Portfolio Project Deployment & Interview Preparation",
        hours: "8-10 Hours",
        description: "Deploy a clean portfolio project with a live URL and rehearse top frontend interview questions.",
        tasks: [
          "Deploy your project to Vercel or Netlify with automatic GitHub CI builds",
          "Write a detailed GitHub README with feature screenshots and an explanation of architectural decisions",
          "Practice frontend interview drills on the DOM, React hooks, and CSS layouts"
        ],
        resource: "Frontend Mentor & Vercel Deployment Guide: https://vercel.com/docs"
      }
    ],
    cvTips: [
      "Include a clickable live demo link (e.g. Vercel or Netlify) alongside the GitHub repository for every frontend project.",
      "List the specific frontend frameworks and libraries you used (e.g., React, TypeScript, Tailwind CSS) rather than generic terms.",
      "Highlight responsive design and cross-browser testing in your project descriptions to show attention to detail."
    ]
  },

  backend: {
    matchKeywords: ["backend", "back-end", "node", "python backend", "api developer", "server"],
    roleName: "Backend Developer",
    benchmarkSkills: ["nodejs", "express", "python", "sql", "postgresql", "rest", "mongodb", "docker", "git"],
    experienceBaseline: 1,
    domainDescription: "Designing RESTful APIs, relational/document database schemas, authentication, and server-side business logic.",
    interviewBank: [
      {
        topic: "Database Architecture & SQL",
        difficulty: "Medium",
        question: "What is the difference between SQL and NoSQL databases, and when should you choose one over the other?",
        modelAnswer: "SQL databases (e.g. PostgreSQL) are relational, use structured schemas, and support strict ACID transactions. They are best for financial, transactional, or strongly interconnected data. NoSQL databases (e.g. MongoDB) offer flexible schemas and horizontal scalability, ideal for unstructured content or rapidly evolving document models."
      },
      {
        topic: "API Security & Authentication",
        difficulty: "Medium",
        question: "How does JWT (JSON Web Token) authentication work, and what is the difference between an Access Token and a Refresh Token?",
        modelAnswer: "A JWT contains a header, payload, and cryptographic signature. An Access Token has a short lifespan (e.g., 15 minutes) and is sent with API requests to authenticate. A Refresh Token has a longer lifespan, is stored securely (such as in an HttpOnly cookie), and is used to request a new Access Token without requiring the user to re-login."
      },
      {
        topic: "HTTP & REST Standards",
        difficulty: "Easy",
        question: "What is the difference between HTTP PUT and PATCH methods, and what status code should be returned upon successful resource creation?",
        modelAnswer: "PUT replaces an entire existing resource with the provided payload. PATCH applies partial modifications to an existing resource. When a new resource is successfully created, the API should return HTTP status 201 Created."
      },
      {
        topic: "Database Indexing & Performance",
        difficulty: "Medium",
        question: "What is a database index, and what are the trade-offs of adding too many indexes to a database table?",
        modelAnswer: "An index is a data structure (typically a B-Tree) that allows the database engine to find specific rows much faster without scanning the entire table. The trade-off is that every INSERT, UPDATE, or DELETE operation becomes slower because the index must also be updated, and indexes consume additional disk storage."
      }
    ],
    projectsBank: [
      {
        title: "Secure RESTful User & Task Management API",
        description: "Architect a robust backend API featuring JWT authentication, password hashing with bcrypt, input validation, role-based authorization, and PostgreSQL storage.",
        techStack: ["Node.js / Express or Python", "PostgreSQL", "JWT", "Bcrypt"],
        impact: "Demonstrates practical mastery of enterprise authentication, database modeling, and secure API design."
      },
      {
        title: "E-Commerce Order & Inventory Management Service",
        description: "Develop a relational database schema handling products, customer orders, and atomic stock inventory decrementing using database transactions.",
        techStack: ["Node.js/Python", "SQL (PostgreSQL / MySQL)", "Docker", "Postman"],
        impact: "Proves ability to write transactional database operations, handle race conditions, and document endpoints."
      }
    ],
    roadmapGenerator: (missingList) => [
      {
        week: "Week 1",
        title: "RESTful API Architecture & Request Handling",
        hours: "8-10 Hours",
        description: "Master clean server routing, HTTP methods, status codes, and modular controller/service structure.",
        tasks: [
          "Design a multi-route API following standard REST conventions (GET, POST, PUT, DELETE)",
          "Implement global error-handling middleware to catch uncaught exceptions and return uniform JSON error responses",
          "Test and document all routes using Postman or Thunder Client"
        ],
        resource: "Official Node.js / Express Documentation: https://expressjs.com/"
      },
      {
        week: "Week 2",
        title: "Relational Database Design & SQL Querying",
        hours: "10-12 Hours",
        description: "Design relational schemas with foreign keys, data constraints, and write optimized SQL queries.",
        tasks: [
          "Create relational tables with primary keys, foreign keys, and indexes using PostgreSQL",
          "Practice writing JOIN queries, GROUP BY aggregations, and transactional queries (BEGIN, COMMIT, ROLLBACK)",
          "Integrate the database with your backend code using a clean query builder or ORM"
        ],
        resource: "PostgreSQL Official Tutorial: https://www.postgresql.org/docs/current/tutorial.html"
      },
      {
        week: "Week 3",
        title: "Authentication, Security & Input Sanitization",
        hours: "10-12 Hours",
        description: "Implement industry-standard user authentication and protect API routes against common vulnerabilities.",
        tasks: [
          "Implement secure user registration with salted password hashing (Bcrypt)",
          "Generate and verify signed JWT tokens for protected routes",
          "Apply input validation libraries to sanitize request bodies and prevent SQL injection"
        ],
        resource: "OWASP REST Security Cheat Sheet: https://cheatsheetseries.owasp.org/"
      },
      {
        week: "Week 4",
        title: "Containerization, Cloud Deployment & Interview Drills",
        hours: "8-10 Hours",
        description: "Containerize the backend with Docker, deploy to a cloud platform, and rehearse core backend interview topics.",
        tasks: [
          "Write a clean Dockerfile and run the backend inside a Docker container",
          "Deploy the live API to a cloud host (e.g. Render, Railway, or Fly.io)",
          "Practice technical interview questions on database indexing, status codes, and asynchronous event loops"
        ],
        resource: "Docker Official Get Started Guide: https://docs.docker.com/get-started/"
      }
    ],
    cvTips: [
      "Include a link to your Postman Collection or Swagger documentation in your project descriptions.",
      "Explicitly mention your database choices (e.g. PostgreSQL, MongoDB) and how you handled schema design and foreign keys.",
      "Describe the security practices you implemented, such as JWT authentication, password hashing, and input validation."
    ]
  },

  data: {
    matchKeywords: ["data", "analyst", "data science", "analytics", "bi", "business intelligence"],
    roleName: "Data Analyst",
    benchmarkSkills: ["python", "sql", "pandas", "numpy", "tableau", "data_analysis", "git"],
    experienceBaseline: 1,
    domainDescription: "Extracting, cleaning, analyzing data with SQL and Python, and translating business metrics into actionable visual dashboards.",
    interviewBank: [
      {
        topic: "SQL Querying & Aggregation",
        difficulty: "Easy",
        question: "What is the difference between the WHERE clause and the HAVING clause in SQL?",
        modelAnswer: "The WHERE clause filters individual rows before any grouping or aggregation takes place. The HAVING clause filters grouped records after the GROUP BY clause and aggregate functions (like SUM, AVG, COUNT) have been applied."
      },
      {
        topic: "Data Cleaning with Python",
        difficulty: "Medium",
        question: "How do you identify and handle missing values (nulls) and duplicate rows in a Pandas DataFrame?",
        modelAnswer: "Use `df.isnull().sum()` to identify missing values and `df.duplicated().sum()` to find duplicates. For handling nulls: drop rows/columns using `df.dropna()` if the percentage is tiny, or impute using `df.fillna()` with mean/median/mode depending on whether the distribution is skewed. Drop duplicate records using `df.drop_duplicates()`."
      },
      {
        topic: "Relational Joins",
        difficulty: "Easy",
        question: "Explain the difference between an INNER JOIN, LEFT JOIN, and FULL OUTER JOIN with a simple example.",
        modelAnswer: "An INNER JOIN returns only records that have matching keys in both tables. A LEFT JOIN returns all records from the left table and matched records from the right table (filling unmatched right columns with NULL). A FULL OUTER JOIN returns all records when there is a match in either table."
      },
      {
        topic: "Data Storytelling & Metrics",
        difficulty: "Medium",
        question: "How do you determine whether a business metric trend represents meaningful statistical signal versus random noise?",
        modelAnswer: "Analyze historical baselines, sample size, and seasonality (e.g., weekday vs weekend variances). Calculate moving averages or trendlines to smooth short-term variance, and apply hypothesis testing (like t-tests or p-values) to confirm statistical significance before advising business stakeholders."
      }
    ],
    projectsBank: [
      {
        title: "E-Commerce Customer Behavior & Cohort Retention Analysis",
        description: "Analyze customer purchase data using SQL and Python to identify retention rates, churn trends across cohorts, and high-value customer segments.",
        techStack: ["Python", "Pandas", "SQL", "Matplotlib / Seaborn"],
        impact: "Proves hands-on capability in business KPI analysis, cohort segmentation, and data manipulation."
      },
      {
        title: "Interactive Sales Performance & Revenue KPI Dashboard",
        description: "Build an executive dashboard connecting to a relational database to display monthly revenue, top-selling categories, and regional profit margins.",
        techStack: ["Power BI / Tableau or Streamlit", "SQL", "Excel / CSV"],
        impact: "Directly showcases data storytelling, visual metric hierarchy, and business intelligence reporting."
      }
    ],
    roadmapGenerator: (missingList) => [
      {
        week: "Week 1",
        title: "Advanced SQL for Data Analysis",
        hours: "8-10 Hours",
        description: "Master multi-table queries, aggregations, conditional expressions (CASE WHEN), and window functions.",
        tasks: [
          "Practice writing complex queries using INNER, LEFT, and FULL OUTER JOINs on multi-table schemas",
          "Master GROUP BY aggregations combined with HAVING clauses and aggregate functions",
          "Solve 10-15 real-world analytical SQL query exercises on platforms like Mode Analytics or LeetCode Database"
        ],
        resource: "Mode Analytics SQL Tutorial for Data Analysis: https://mode.com/sql-tutorial/"
      },
      {
        week: "Week 2",
        title: "Data Cleaning & Manipulation with Python Pandas",
        hours: "10-12 Hours",
        description: "Learn to ingest messy CSV/Excel datasets, clean missing data, parse timestamps, and reshape dataframes.",
        tasks: [
          "Load real-world datasets into Pandas and inspect distributions using .info(), .describe(), and .shape",
          "Clean missing values, remove duplicates, and convert data types (e.g., strings to datetime)",
          "Perform group aggregations, pivot tables, and merging using pd.merge() and pd.concat()"
        ],
        resource: "Official Pandas Documentation: https://pandas.pydata.org/docs/user_guide/"
      },
      {
        week: "Week 3",
        title: "Data Visualization & Business Metric Dashboards",
        hours: "10-12 Hours",
        description: "Transform raw data into meaningful charts, KPI scorecards, and interactive business dashboards.",
        tasks: [
          "Create clear, informative charts (bar charts, line trends, scatter plots, heatmaps) without visual clutter",
          "Connect your cleaned dataset to a dashboard tool like Power BI, Tableau Public, or Streamlit",
          "Build an interactive dashboard displaying core business KPIs with clickable filters"
        ],
        resource: "Tableau Public / Streamlit Getting Started: https://docs.streamlit.io/"
      },
      {
        week: "Week 4",
        title: "Capstone Data Storytelling Project & Portfolio",
        hours: "8-10 Hours",
        description: "Publish a complete end-to-end data analysis project with an executive summary on GitHub.",
        tasks: [
          "Document your analysis in a clean Jupyter Notebook with Markdown explanations preceding every code block",
          "Write an executive summary highlighting 3 key findings and 2 actionable recommendations based on the data",
          "Publish your notebook and dashboard on GitHub with a clear, readable README"
        ],
        resource: "Kaggle Learn Data Courses: https://www.kaggle.com/learn"
      }
    ],
    cvTips: [
      "In your project bullets, mention the specific tools used (e.g. 'Analyzed 50,000+ sales records using SQL and Pandas to identify top churn factors').",
      "Host your Jupyter Notebooks on GitHub with clear Markdown explanations so recruiters can easily read your insights.",
      "Emphasize business value: highlight what recommendation or insight your analysis uncovered rather than just listing functions."
    ]
  },

  fullstack: {
    matchKeywords: ["fullstack", "full stack", "mern", "software engineer", "full-stack"],
    roleName: "Full Stack Developer",
    benchmarkSkills: ["javascript", "react", "nodejs", "express", "sql", "mongodb", "git", "rest", "html", "css"],
    experienceBaseline: 1,
    domainDescription: "Delivering end-to-end web applications, connecting responsive frontend clients with server APIs and databases.",
    interviewBank: [
      {
        topic: "End-to-End Architecture",
        difficulty: "Medium",
        question: "How does the client-server request/response cycle work in a full stack web application, and what is CORS?",
        modelAnswer: "The client makes an HTTP request via the browser to the backend server. The backend router validates the request, queries the database, and returns a JSON response. CORS (Cross-Origin Resource Sharing) is a browser security mechanism that restricts web pages from making requests to a different domain unless the server explicitly allows it via Access-Control-Allow-Origin headers."
      },
      {
        topic: "State Synchronization",
        difficulty: "Medium",
        question: "How do you handle loading, error, and cached states when fetching data from your backend API into a React frontend?",
        modelAnswer: "Use state variables (isLoading, data, error) or modern tools like TanStack Query. Show a spinner while isLoading is true, display a user-friendly error message if the API fails, and render the UI once data arrives. Caching prevents redundant network requests on re-render."
      },
      {
        topic: "Database Modeling in Full Stack Apps",
        difficulty: "Easy",
        question: "When designing a full stack web app, how do you decide whether to use a Relational (SQL) or Document (MongoDB) database?",
        modelAnswer: "Choose SQL when data has clear relationships and strict structure (e.g. user accounts, orders, inventory with foreign keys). Choose MongoDB when data documents are self-contained or schemas evolve rapidly, avoiding complex multi-table migrations in early development."
      },
      {
        topic: "Full Stack Security",
        difficulty: "Medium",
        question: "What are two critical security vulnerabilities in web applications (like SQL Injection or XSS), and how do you prevent them?",
        modelAnswer: "SQL Injection occurs when untrusted user input is concatenated into queries; prevent it using parameterized queries or ORMs. Cross-Site Scripting (XSS) occurs when malicious scripts are injected into web pages; prevent it by escaping inputs, using modern frameworks like React that escape JSX by default, and setting Content-Security-Policy headers."
      }
    ],
    projectsBank: [
      {
        title: "Full Stack Collaborative Project & Task Workspace",
        description: "Develop a complete web app with user authentication, boards, drag-and-drop task cards, and persistent database storage.",
        techStack: ["React", "Node.js / Express", "MongoDB or PostgreSQL", "JWT Auth"],
        impact: "Demonstrates true full stack competence: connecting frontend state, secure server routes, and persistent database operations."
      },
      {
        title: "Full Stack Marketplace / Booking System",
        description: "Build an end-to-end platform featuring item listings, search and filter queries, user profiles, and review/rating submissions.",
        techStack: ["React", "Node.js", "SQL/NoSQL", "CSS/Tailwind"],
        impact: "Proves complete understanding of full stack data flow, relational/document modeling, and responsive design."
      }
    ],
    roadmapGenerator: (missingList) => [
      {
        week: "Week 1",
        title: "Frontend Foundations & Component State",
        hours: "8-10 Hours",
        description: "Build responsive user interfaces with modern React, hooks, and clean component separation.",
        tasks: [
          "Create modular, reusable UI components using React and clean modern CSS or Tailwind",
          "Manage client state (forms, filters, modals) cleanly using React useState and useEffect",
          "Integrate asynchronous HTTP requests with loading indicators and error banners"
        ],
        resource: "Official React Documentation: https://react.dev/"
      },
      {
        week: "Week 2",
        title: "Backend API Design & Database Integration",
        hours: "10-12 Hours",
        description: "Construct clean server routes with Express/Node and connect a database for persistent storage.",
        tasks: [
          "Set up an Express server with modular routes for CRUD (Create, Read, Update, Delete) operations",
          "Connect a relational database (PostgreSQL) or document database (MongoDB)",
          "Implement schema validation to ensure incoming request data is well-formed"
        ],
        resource: "Express.js Routing Guide: https://expressjs.com/en/guide/routing.html"
      },
      {
        week: "Week 3",
        title: "Authentication & End-to-End Integration",
        hours: "10-12 Hours",
        description: "Connect the frontend client to the backend with secure JWT authentication and route protection.",
        tasks: [
          "Implement user registration and login with salted password hashing and JWT issuance",
          "Protect backend routes using authentication middleware",
          "Store and attach the token on the frontend to make authenticated API requests"
        ],
        resource: "MDN Web Docs on Client-Server Architecture: https://developer.mozilla.org/"
      },
      {
        week: "Week 4",
        title: "Full Stack Deployment, README & Interview Drills",
        hours: "8-10 Hours",
        description: "Deploy the frontend and backend to production, write a great README, and practice interview questions.",
        tasks: [
          "Deploy the frontend to Vercel and the backend to Render or Railway with production environment variables",
          "Write a comprehensive README with architecture overview, setup instructions, and live demo links",
          "Review full stack interview questions covering CORS, state synchronization, and database choices"
        ],
        resource: "Vercel & Render Deployment Guides: https://render.com/docs"
      }
    ],
    cvTips: [
      "For every full stack project on your resume, include both the live application link and the GitHub repository link.",
      "State clearly what you built on the frontend (e.g. React UI, state management) and on the backend (e.g. Express API, PostgreSQL database).",
      "Mention that you implemented secure authentication (JWT/bcrypt) and input validation in your project descriptions."
    ]
  }
};

// Helper: Extract Text from Resume Buffer
async function extractResumeText(file) {
  if (!file || !file.buffer) return "";
  const ext = (file.originalname || "").toLowerCase();

  if (ext.endsWith(".pdf")) {
    let parser;
    try {
      const { PDFParse } = await import("pdf-parse");
      parser = new PDFParse({ data: file.buffer });
      const data = await parser.getText();
      return data?.text || "";
    } catch {
      return "";
    } finally {
      if (parser) await parser.destroy().catch(() => {});
    }
  } else if (ext.endsWith(".docx") || ext.endsWith(".doc")) {
    try {
      const { value } = await mammoth.extractRawText({ buffer: file.buffer });
      return value || "";
    } catch (e) {
      console.warn("DOCX extraction error:", e.message);
      return "";
    }
  } else {
    return file.buffer.toString("utf-8");
  }
}

// Helper: Parse Candidate Info from Text
function parseCandidateInfo(text) {
  const info = {
    name: "",
    email: "",
    skills: [],
    education: "",
    experienceYears: 1
  };

  if (!text) return info;

  // Extract Email
  const emailMatch = text.match(/[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) info.email = emailMatch[0];

  // Extract Education
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const eduKeywords = ["bachelor", "master", "b.tech", "bs", "ms", "bsc", "computer science", "software engineering", "degree"];
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (eduKeywords.some(k => lower.includes(k))) {
      info.education = line.substring(0, 70);
      break;
    }
  }

  // Extract Experience
  const expMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+experience/i);
  if (expMatch) info.experienceYears = parseInt(expMatch[1], 10);

  // Match recognized skills
  const lowerText = text.toLowerCase();
  const detectedSkills = new Set();

  Object.entries(SKILL_TAXONOMY).forEach(([key, meta]) => {
    const term = key.replace(/_/g, " ");
    const regex = new RegExp(`\\b${term}\\b`, "i");
    if (regex.test(lowerText)) {
      detectedSkills.add(key);
    } else {
      meta.synonyms.forEach(syn => {
        const synRegex = new RegExp(`\\b${syn}\\b`, "i");
        if (synRegex.test(lowerText)) detectedSkills.add(key);
      });
    }
  });

  info.skills = Array.from(detectedSkills);
  return info;
}

// Controller: Resume Parser Endpoint
export const parseResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No resume file was uploaded." });
    }

    const text = await extractResumeText(req.file);
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ success: false, message: "Could not read text from this file format." });
    }

    const parsed = parseCandidateInfo(text);

    return res.json({
      success: true,
      parsedData: {
        education: parsed.education || "Bachelor of Science in Computer Science",
        experienceYears: parsed.experienceYears || 1,
        skills: parsed.skills
      }
    });
  } catch (err) {
    console.error("Resume parse error:", err);
    return res.status(500).json({ success: false, message: "Failed to parse resume document." });
  }
};

// Controller: Main AI Career Analyzer Endpoint
export const analyzeCareer = async (req, res) => {
  try {
    let { targetRole, skills, education, experience, jobDescription = "" } = req.body || {};

    if (typeof targetRole !== "string" || !targetRole.trim()) {
      return res.status(400).json({ success: false, message: "Target job role is required." });
    }
    if (typeof jobDescription !== "string" || (Array.isArray(skills) && skills.some((skill) => typeof skill !== "string")) ||
        [education, experience].some((value) => value != null && typeof value !== "string" && typeof value !== "number")) {
      return res.status(400).json({ success: false, message: "Invalid career analysis fields." });
    }

    // If resume was attached, optionally augment
    if (req.file) {
      const resumeText = await extractResumeText(req.file);
      const parsedFromFile = parseCandidateInfo(resumeText);
      if (!skills || skills.length === 0) skills = parsedFromFile.skills;
      if (!education && parsedFromFile.education) education = parsedFromFile.education;
      if (!experience && parsedFromFile.experienceYears) experience = `${parsedFromFile.experienceYears} year(s)`;
    }

    // Normalize candidate skills array
    let candidateSkillsList = [];
    if (Array.isArray(skills)) {
      candidateSkillsList = skills.map(skill => skill.trim()).filter(Boolean);
    } else if (typeof skills === "string") {
      candidateSkillsList = skills.split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
    }

    if (candidateSkillsList.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter your current skills or attach a resume to analyze."
      });
    }

    // 1. Identify closest Domain Intelligence Profile
    const lowerRole = targetRole.toLowerCase();
    let domainKey = "fullstack";

    if (lowerRole.includes("front") || lowerRole.includes("ui") || lowerRole.includes("react")) {
      domainKey = "frontend";
    } else if (lowerRole.includes("data") || lowerRole.includes("analyst") || lowerRole.includes("bi")) {
      domainKey = "data";
    } else if (lowerRole.includes("back") || lowerRole.includes("node") || lowerRole.includes("api")) {
      domainKey = "backend";
    }

    const domainProfile = CAREER_DOMAINS[domainKey];

    // 2. Determine Benchmark Skills for this Role
    const benchmarkSkills = domainProfile.benchmarkSkills;
    const lowerJD = (jobDescription || "").toLowerCase();

    // Augment with any specific tools mentioned in the Job Description
    const targetRequiredSkills = new Set(benchmarkSkills);
    Object.entries(SKILL_TAXONOMY).forEach(([key, meta]) => {
      const term = key.replace(/_/g, " ");
      if (lowerJD.includes(term) || meta.synonyms.some(s => lowerJD.includes(s))) {
        targetRequiredSkills.add(key);
      }
    });

    // 3. Compute Matched Skills vs Missing Skills
    const matchedSkills = [];
    const missingSkills = [];
    const candidateNormalized = new Set(candidateSkillsList.map(s => s.replace(/[-.\s_]/g, "").toLowerCase()));

    Array.from(targetRequiredSkills).forEach(reqKey => {
      const cleanKey = reqKey.replace(/[-.\s_]/g, "").toLowerCase();
      const meta = SKILL_TAXONOMY[reqKey] || { label: reqKey, category: "General", synonyms: [] };

      const isMatched = candidateNormalized.has(cleanKey) ||
        candidateSkillsList.some(cs => {
          const cleanCs = cs.replace(/[-.\s_]/g, "").toLowerCase();
          return cleanCs === cleanKey ||
            meta.synonyms.some(syn => cleanCs === syn.replace(/[-.\s_]/g, "").toLowerCase());
        });

      if (isMatched) {
        matchedSkills.push({
          name: meta.label || reqKey,
          category: meta.category,
          status: "Matched"
        });
      } else {
        missingSkills.push({
          name: meta.label || reqKey,
          category: meta.category,
          priority: benchmarkSkills.slice(0, 4).includes(reqKey) ? "High" : "Medium",
          status: "Missing"
        });
      }
    });

    // 4. Calculate Career Match Score
    const totalRequired = matchedSkills.length + missingSkills.length;
    const skillsRatio = matchedSkills.length / Math.max(1, totalRequired);
    const skillsScore = Math.round(skillsRatio * 100);

    const expNum = Number.parseInt(String(experience ?? "").match(/\d+/)?.[0] ?? "0", 10);
    const experienceScore = Math.min(100, Math.round((expNum / domainProfile.experienceBaseline) * 100));
    const domainScore = Math.round(100 * benchmarkSkills.filter(key => targetRequiredSkills.has(key) && matchedSkills.some(skill => skill.name === (SKILL_TAXONOMY[key]?.label || key))).length / Math.max(1, benchmarkSkills.length));

    const overallScore = Math.round(skillsScore * 0.55 + experienceScore * 0.25 + domainScore * 0.2);

    let ratingLabel = "GOOD FIT";
    if (overallScore >= 85) ratingLabel = "EXCELLENT MATCH";
    else if (overallScore >= 70) ratingLabel = "STRONG MATCH";
    else if (overallScore >= 50) ratingLabel = "READY WITH MINOR UPSKILLING";
    else ratingLabel = "NEEDS FOCUSED LEARNING";

    // 5. Generate Tailored 4-Week Roadmap
    const roadmap = domainProfile.roadmapGenerator(missingSkills);

    // 6. Select Relevant Projects & Interview Questions
    const portfolioProjects = domainProfile.projectsBank;
    const interviewQuestions = domainProfile.interviewBank;
    const cvSuggestions = domainProfile.cvTips;

    return res.json({
      success: true,
      analysis: {
        jobSummary: {
          roleTitle: targetRole,
          domain: domainProfile.domainDescription
        },
        overallScore,
        ratingLabel,
        scoreBreakdown: {
          skills: skillsScore,
          experience: experienceScore,
          domain: domainScore
        },
        matchedSkills,
        missingSkills,
        roadmap,
        portfolioProjects,
        interviewQuestions,
        cvSuggestions
      }
    });

  } catch (error) {
    console.error("AI career analyzer error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during career analysis. Please verify your inputs and try again."
    });
  }
};
