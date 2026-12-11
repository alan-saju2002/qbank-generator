# QBank Generator 🎓

An AI-powered academic Question Bank and University Question Paper Generator built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **SQLite (Prisma ORM)**, and the **Gemini API**.

Designed specifically for university professors and academic departments to curate accredited 80-question course banks and synthesize examination papers strictly following **Bloom's Taxonomy** and the **Complementary Part-Coverage Rule**.

---

## 🚀 Key Features & Academic Integrity Logic

### 1. 7-Step Interactive Stepper Workflow
- **Step 1: Course Setup** — Configure Course Name, Code, Semester, Duration, Max Marks, Course Outcomes (CO1–CO5), and choose any custom subset of Bloom's levels (K1–K6).
- **Step 2: Syllabus Upload** — Upload `.pdf` / `.docx` syllabi (or paste text). Gemini extracts 5 modules and partitions each into 4 balanced parts (A, B, C, D).
- **Step 3: Parts Structure & Lock** — Interactive review screen to rename parts and rebalance topics before locking the structure.
- **Step 4: Knowledge Level Weightage** — Live validation sliders enforcing exactly 100% total weightage. Features Largest-Remainder (Hare-Niemeyer) rounding and real-time distribution charts.
- **Step 5: Question Bank Management** — Generates 80 questions (16 per module: 8 of 3M + 8 of 6M). Filter by module, part, marks, CO, and K-level. Edit, regenerate, add manual questions, or bulk approve.
- **Step 6: Question Paper Generation** — The core academic engine: generates university examination papers (Set A, Set B, ...) adhering strictly to the **Complementary Part-Coverage Rule** with live Coverage Matrix.
- **Step 7: Document Export** — One-click export of Question Banks and University Question Papers to both **DOCX** and **PDF** formats, with optional evaluation rubrics and answer key outlines.

---

## 📐 The Complementary Part-Coverage Rule (Mathematical Logic)

In university examinations, each course module contains 4 topical parts: **A, B, C, and D**.
To guarantee balanced coverage without topical bias:
- If a module's **two 3-mark questions** are taken from two parts (e.g. $\{A, C\}$), its **two 6-mark questions** MUST be taken from the complementary parts ($\{B, D\}$).
- Valid disjoint pairings:
  - $\{A, C\} \leftrightarrow \{B, D\}$
  - $\{B, D\} \leftrightarrow \{A, C\}$
  - $\{A, B\} \leftrightarrow \{C, D\}$
  - $\{C, D\} \leftrightarrow \{A, B\}$
  - $\{A, D\} \leftrightarrow \{B, C\}$
  - $\{B, C\} \leftrightarrow \{A, D\}$
- **Coverage Invariant:** $\{P_{3,1}, P_{3,2}\} \cap \{P_{6,1}, P_{6,2}\} = \emptyset$ and $\{P_{3,1}, P_{3,2}\} \cup \{P_{6,1}, P_{6,2}\} = \{A, B, C, D\}$.
- Every examination paper covers all 4 parts of every module.
- Single-question swapping is validated against this rule in real-time.

---

## 🧮 Largest-Remainder Method (Hare-Niemeyer Rounding)

To allocate $N$ questions (e.g. 80 questions in the bank or 20 questions in the paper) across knowledge levels according to target percentages:
1. Exact quota $q_i = \frac{N \times \text{weight}_i}{100}$.
2. Integer floor allocation $f_i = \lfloor q_i \rfloor$.
3. Surplus spots $R = N - \sum f_i$ are assigned to the items with the largest fractional remainders $(q_i - f_i)$.
4. The sum of question counts is mathematically guaranteed to equal $N$ exactly.

---

## 🛠 Tech Stack

- **Framework:** Next.js 14 (App Router) + React 18 + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons
- **Database & ORM:** SQLite + Prisma ORM
- **AI Integration:** Google Gemini API (`@google/generative-ai`) with Zod schema validation
- **Document Ingestion:** `pdf-parse` (PDF) and `mammoth` (DOCX)
- **Document Export:** `docx` (Word documents) and `@react-pdf/renderer` (PDF documents)
- **Unit Testing:** Vitest

---

## 📦 Setup & Installation

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```env
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="your-gemini-api-key-here"
```
*(Note: You can also enter or update your Gemini API key anytime directly inside the web UI via the "Set Gemini Key" modal, or use the intelligent built-in curriculum heuristics for demo mode).*

### 3. Initialize SQLite Database & Seed Demo Course
```bash
# Push schema to SQLite
pnpm prisma db push

# Seed the comprehensive "Design and Analysis of Algorithms (CS301)" demo course (5 modules, 20 parts, 80 approved questions)
pnpm prisma:seed
```

### 4. Run Unit Tests
```bash
pnpm test
```
All unit tests in `tests/generator.test.ts` will execute, verifying:
- Largest-remainder rounding totals
- Predefined pairings validity
- 100% complementary part coverage across all 5 modules
- Error handling on missing approved questions
- Question swapping invariant
- Multi-set question diversification

### 5. Start the Development Server
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📂 Project Structure

```
qbank-generator/
├── prisma/
│   ├── schema.prisma             # SQLite schema (Course, Module, Part, Question, Paper)
│   └── seed.ts                   # Demo course seed script (CS301 with 80 questions)
├── src/
│   ├── app/
│   │   ├── api/                  # Next.js App Router API endpoints
│   │   │   ├── courses/          # Course CRUD, syllabus parsing, modules, weightages
│   │   │   ├── generate-qbank/   # 80-question generation engine with Gemini
│   │   │   ├── generate-paper/   # Complementary paper generator
│   │   │   └── export/           # DOCX & PDF streaming endpoint
│   │   ├── courses/[id]/page.tsx # Interactive 7-Step course stepper
│   │   ├── courses/new/page.tsx  # Course creation wizard
│   │   ├── globals.css           # Global Tailwind CSS styles
│   │   ├── layout.tsx            # Root layout
│   │   └── page.tsx              # Main dashboard
│   ├── components/               # UI Components
│   │   ├── Navbar.tsx            # Header & API Key settings modal
│   │   ├── Stepper.tsx           # 7-step progress bar
│   │   ├── Step1CourseSetup.tsx
│   │   ├── Step2SyllabusUpload.tsx
│   │   ├── Step3PartsEditor.tsx
│   │   ├── Step4Weightage.tsx
│   │   ├── Step5QuestionBank.tsx
│   │   ├── Step6QuestionPaper.tsx
│   │   └── Step7Export.tsx
│   ├── lib/                      # Pure business logic & helpers
│   │   ├── docxExport.ts         # DOCX document builder
│   │   ├── fileParser.ts         # PDF/DOCX syllabus text extraction
│   │   ├── gemini.ts             # Gemini API integration & retry logic
│   │   ├── paperGenerator.ts     # Pure complementary part selection engine
│   │   ├── pdfExport.tsx         # React-PDF renderer
│   │   ├── prisma.ts             # Prisma client singleton
│   │   └── weightage.ts          # Largest-Remainder algorithm
│   └── types/                    # Core TypeScript interfaces & Bloom taxonomy definitions
└── tests/
    └── generator.test.ts         # Vitest unit test suite
```

