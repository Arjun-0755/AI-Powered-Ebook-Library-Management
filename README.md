# Arcadia Central — Enterprise Library & Digital E-Book Management Platform (v4.0)

[![Node.js](https://img.shields.io/badge/Node.js-v20.x-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-v5.x-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)
[![Status](https://img.shields.io/badge/Build-Passing-brightgreen.svg)]()

> A unified, modern, AI-powered Enterprise Library & Digital E-Book Management System. Merged from the Arcadia digital e-book repository and the LibraManage physical circulation system into a commercial-grade, multi-role academic platform.

---

## 📑 Table of Contents

1. [Executive Overview & Architecture](#1-executive-overview--architecture)
2. [Source Integration & Feature Comparison](#2-source-integration--feature-comparison)
3. [Implemented Core Modules](#3-implemented-core-modules)
   - [A. Operational Dashboard](#a-operational-dashboard)
   - [B. Books Catalog (Physical & E-Books)](#b-books-catalog-physical--e-books)
   - [C. Circulation (Book Issue & Return)](#c-circulation-book-issue--return)
   - [D. Fines & Penalty Management](#d-fines--penalty-management)
   - [E. User & Member Directory (1,034 Users)](#e-user--member-directory-1034-users)
   - [F. Digital E-Book Reader & Domain Roadmaps](#f-digital-e-book-reader--domain-roadmaps)
   - [G. WhatsApp Gateway & Notification Center](#g-whatsapp-gateway--notification-center)
   - [H. AI Library Assistant & Predictive Insights](#h-ai-library-assistant--predictive-insights)
   - [I. Visual Analytics & Reporting](#i-visual-analytics--reporting)
   - [J. Newspapers & Periodicals Archive](#j-newspapers--periodicals-archive)
   - [K. System Administration & Diagnostics](#k-system-administration--diagnostics)
4. [Technology Stack](#4-technology-stack)
5. [Database Architecture & Data Persistence](#5-database-architecture--data-persistence)
6. [Complete REST API Reference](#6-complete-rest-api-reference)
7. [Installation & Execution Guide](#7-installation--execution-guide)
8. [Demo Credentials & User Roles](#8-demo-credentials--user-roles)
9. [Automated Test Suite](#9-automated-test-suite)

---

## 1. Executive Overview & Architecture

Arcadia Central unifies physical library circulation workflows with a rich digital e-book repository into a single, cohesive, modern web application.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Client Browser                                │
│   (HTML5 SPA, Tailwind/CSS3 Design System, Chart.js, FontAwesome, jsPDF)│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTP / REST / JSON
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Express.js Unified Backend                         │
│                    (REST API Gateway on Port 5000)                      │
├───────────────────┬───────────────────┬─────────────────────────────────┤
│ Auth & Session    │ Books & E-Books   │ Circulation & Fines Engine      │
├───────────────────┼───────────────────┼─────────────────────────────────┤
│ User Management   │ WhatsApp Dispatch │ AI Insights & Chatbot Heuristics│
├───────────────────┴───────────────────┴─────────────────────────────────┤
│                 Background Automated Overdue Worker                     │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  Persistent Database & Media Store                      │
│   • JSON Collections in ./data/ (Books, Users, Borrowings, Fines, etc.) │
│   • File Storage in ./uploads/ (PDF Textbooks, Book Covers, Newspapers) │
│   • Optional MongoDB Mongoose Support via MONGODB_URI                   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Source Integration & Feature Comparison

| Capability | Project 1 (Arcadia E-Book) | Project 2 (LibraManage Textfile) | Unified Platform (Arcadia Central v4.0) |
|---|---|---|---|
| **Digital E-Books & PDFs** | 69 Real Technical Textbooks | None (simulated metadata) | **Full PDF viewer & download for all 69+ real books** |
| **Physical Book Inventory**| Minimal / unorganized | 200 Cataloged Books | **Unified Catalog of 269 Books (200 Physical + 69 Digital)** |
| **Member Database** | 1 Admin account | 1,033 Users across 16 branches | **1,034 Complete User Accounts with STU/FAC IDs** |
| **Circulation (Issue/Return)** | None | 150 In-memory records | **Real persistent circulation with auto due dates & renewals** |
| **Fines & Penalties** | None | 80 In-memory records | **Automated ₹10/day overdue engine with receipts & settlements** |
| **WhatsApp Automation** | None | Client-side URL generator | **REST WhatsApp Gateway: one-click direct & bulk campaigns** |
| **AI Features** | Basic keyword chatbot | Recommendations alert | **AI NLP Chatbot Assistant + Predictive demand forecasts** |
| **Analytics & Reports** | Simple counters | Standalone Chart.js canvas | **Interactive Chart.js visual suite + PDF/Excel/CSV exports** |
| **Domain Roadmaps** | Static views | None | **Integrated Engineering Roadmaps (ML, Cloud, Cyber Security)** |
| **Newspapers** | Dedicated upload route | None | **Integrated Daily Press & Periodicals reader** |

---

## 3. Implemented Core Modules

### A. Operational Dashboard
- **Real-time KPI Cards**: Total catalog (269), Registered members (1,034), Active loans (42), Overdue items (12), Outstanding fines (₹2,450), and Active alerts.
- **Visual Circulation Chart**: Monthly checkout trends with Chart.js.
- **Collection Breakdown**: Real-time category doughnut chart.
- **Live Status Indicator**: Working hours pill with real-time **OPEN NOW / CLOSED** status badge based on institutional schedule.
- **Quick Action Bar**: One-click book issuance, catalog additions, and refresh triggers.

### B. Books Catalog (Physical & E-Books)
- **Multi-format Support**: Physical books with shelf locations (e.g. Shelf B2) and digital e-books with PDF readers.
- **Advanced Filtering**: By book format (Physical / Digital), academic category (Computer Science, Technology, Mathematics, Science, etc.), and college department.
- **CRUD Operations**: Add books with file upload for cover images and PDFs, update book details, and safely delete unissued titles.
- **Import / Export**: Full data export to CSV, Excel (`.xlsx`), and PDF, plus batch file import.

### C. Circulation (Book Issue & Return)
- **Controlled Issuance**: Validates member active status, enforces maximum simultaneous borrowing limits (5 books), and decrements inventory availability.
- **Return Engine**: Marks returned date, replenishes book stock, calculates overdue days, and automatically incurs overdue fines if past due date.
- **Renewal System**: Allows up to 2 renewals per issue, extending the loan duration.
- **WhatsApp Integration**: Instant WhatsApp loan confirmations and due date alerts.

### D. Fines & Penalty Management
- **Automated Fine Generation**: Automatically tracks ₹10/day overdue fines.
- **Settlement & Receipts**: Single-click "Clear Fine" generates an institutional receipt number (`REC-XXXXXX`).
- **Manual Adjustments**: Supports administrative manual fines for damaged property, lost cards, or laboratory violations.

### E. User & Member Directory (1,034 Users)
- **Institutional Segmentation**: Students, Faculty, and Administrators across 16 engineering branches (CSE, IT, EEE, ECE, Mechanical, Civil, AI&DS, AI&ML, Cyber Security, etc.).
- **High-Performance Pagination**: Smooth browsing for 1,000+ records with configurable 10/25/50/100 items per page.
- **Direct Reach**: Embedded WhatsApp action buttons on each member row for direct communication.

### F. Digital E-Book Reader & Domain Roadmaps
- **In-Browser PDF Reader**: Embedded high-fidelity reader modal for reading textbooks online without third-party plugins.
- **Offline Downloads**: Direct PDF downloads tracked in the download audit log.
- **Domain Learning Roadmaps**: Machine Learning, Cloud Computing, Web Development, and Cyber Security career roadmaps detailing stage-by-stage topics and duration.
- **Book Request Pipeline**: Members can request procurement of new titles; administrators can approve or reject requests.

### G. WhatsApp Gateway & Notification Center
- **Direct Messaging**: Opens WhatsApp Web click-to-chat links with pre-filled institutional notifications.
- **Pre-configured Templates**:
  - `dueSoon`: Upcoming return reminder (3 days before due).
  - `dueToday`: Urgent return demand.
  - `overdue`: Overdue notice with accumulated fine amount.
  - `fine`: Outstanding fine notice.
  - `welcome`: Welcome message for newly registered members.
- **Bulk Broadcast Campaigns**: Automated bulk dispatch to target segments (Due Soon borrowers, Overdue borrowers, or all students) with progress indicators.
- **Delivery Log**: Complete audit trail with timestamps, recipient phone numbers, and delivery statuses.

### H. AI Library Assistant & Predictive Insights
- **Floating 24/7 AI Chatbot**: Expandable conversational widget answering queries about operating hours, fine rules, borrowing policies, and book recommendations.
- **Predictive Analytics**:
  - Predicted peak hours (4:30 PM - 7:30 PM).
  - Next week's circulation demand forecast (+24.6%).
  - Recommendation accuracy score (94.2%).
  - Suggested book procurements derived from recurring search trends.
- **Personalized Recommendations**: Collaborative filtering engine suggesting books based on the member's department and borrowing history.

### I. Visual Analytics & Reporting
- **Category Pie Chart**: Inventory distribution across academic disciplines.
- **User Role Doughnut Chart**: Student vs. Faculty vs. Admin breakdown.
- **Borrowing Status Chart**: Active loans vs. Overdue vs. Returned loans.
- **Fine Settlement Doughnut**: Outstanding pending balances vs. Collected revenue.
- **30-Day Activity Histogram**: Daily circulation velocity over the past 30 days.
- **Department Heatmap**: Usage rankings across all 16 college departments.
- **Exporting**: One-click generation of formatted PDF and Excel reports.

### J. Newspapers & Periodicals Archive
- **Daily Press Upload**: Upload multi-page daily newspaper editions.
- **Online Viewer**: In-browser reading of daily news sheets and periodicals.

### K. System Administration & Diagnostics
- **Configurable Rules**: Modify loan duration, fine rates, max books allowed, grace periods, and session idle timeouts without restarting the server.
- **Live System Health**: Real-time diagnostic monitors reporting process memory (MB), uptime, API endpoint statuses, and record counts.
- **JSON Database Backup**: Download a single consolidated JSON archive of the entire database.
- **Database Restoration**: Restore the full database from an uploaded backup JSON file.
- **Factory Reset**: Revert system rules to standard institutional defaults.

---

## 4. Technology Stack

- **Backend**: Node.js (v20+), Express.js (v5.x), Multer (file uploads), Express-Session, Dotenv, CORS.
- **Frontend**: Responsive Single-Page Application (HTML5, Vanilla ES6+ JavaScript, CSS3 with Custom Properties).
- **Icons & UI**: FontAwesome 6 Pro CDN, Custom SVG indicators.
- **Data Visualizations**: Chart.js v4.4.
- **Document Generation**: jsPDF v2.5, jsPDF AutoTable v3.8, SheetJS (XLSX) v0.18.
- **Database**: High-performance cached JSON database with atomic writes in `./data/`, optional MongoDB connection via Mongoose.

---

## 5. Database Architecture & Data Persistence

All collections are stored in `./data/` and loaded with an in-memory cache for fast read/write performance:

| File | Records | Schema Highlights |
|---|---|---|
| `data/books.json` | 269 | `id`, `title`, `author`, `isbn`, `category`, `department`, `copies`, `available`, `location`, `type`, `pdf`, `image`, `rating` |
| `data/users.json` | 1,034 | `id`, `firstName`, `lastName`, `username`, `email`, `phone`, `rollNo`, `department`, `role`, `status`, `joinDate`, `password` |
| `data/borrowings.json` | 150 | `id`, `bookId`, `userId`, `bookTitle`, `borrowerName`, `borrowerPhone`, `borrowDate`, `dueDate`, `returnDate`, `status`, `renewed` |
| `data/fines.json` | 80 | `id`, `userId`, `bookId`, `borrowingId`, `userName`, `userPhone`, `bookTitle`, `amount`, `reason`, `status`, `date`, `receiptNumber` |
| `data/alerts.json` | 100 | `id`, `type`, `title`, `message`, `userId`, `userName`, `userPhone`, `date`, `read`, `priority` |
| `data/domains.json` | 4 domains | `description`, `color`, `roadmap` (stages, topics, duration) |
| `data/settings.json` | Configuration | `borrowPeriod`, `finePerDay`, `maxBooks`, `maxRenewals`, `whatsappEnabled`, `autoReminders`, `sessionTimeout` |
| `data/whatsapp-log.json` | Audit trail | `id`, `timestamp`, `phone`, `userName`, `message`, `status`, `type` |

---

## 6. Complete REST API Reference

### Authentication
- `POST /api/auth/login` — Authenticate user (supports email, username, or roll number).
- `POST /api/auth/register` — Register a new student or faculty account.
- `GET  /api/auth/me` — Retrieve active session user profile.
- `POST /api/auth/logout` — Invalidate session.
- `PUT  /api/auth/profile` — Update personal contact info and password.

### Books Management
- `GET    /api/books` — Paginated list with `search`, `category`, `department`, `type`, `availableOnly`.
- `GET    /api/books/:id` — Detailed book record with active borrowers and related recommendations.
- `POST   /api/books` — Create book with optional cover image and PDF uploads (multipart/form-data).
- `PUT    /api/books/:id` — Update book metadata, inventory count, or shelf location.
- `DELETE /api/books/:id` — Remove book (blocked if copies are currently checked out).
- `POST   /api/books/import` — Batch import books from JSON/parsed Excel.

### Circulation (Issue & Return)
- `GET  /api/borrowings` — Paginated loan records with `status` and `search` filters.
- `POST /api/borrowings/issue` — Issue book to member (validates stock and user borrow limits).
- `POST /api/borrowings/return/:id` — Return issued book (calculates overdue fine if late).
- `POST /api/borrowings/renew/:id` — Renew book (validates renewal limit).

### Fines & Penalties
- `GET    /api/fines` — List fines with `status` (pending/paid) and search.
- `POST   /api/fines` — Record a manual fine.
- `PUT    /api/fines/:id/pay` — Settle fine, generate receipt number.
- `DELETE /api/fines/:id` — Admin fine waiver.

### Users Management
- `GET    /api/users` — Paginated user directory with `search`, `role`, `department`, `status`.
- `GET    /api/users/:id` — Member profile with loan history and fine balance.
- `POST   /api/users` — Register student/faculty with auto-generated roll code.
- `PUT    /api/users/:id` — Edit member information or permissions.
- `DELETE /api/users/:id` — Delete user account (blocked if user has unreturned books).
- `POST   /api/users/import` — Batch import users from JSON/parsed Excel.

### Digital E-Books & Roadmaps
- `GET /api/ebooks` — List all digital textbooks with PDF files.
- `GET /api/ebooks/file/:filename` — Stream PDF file for in-browser viewer.
- `GET /api/ebooks/download/:filename` — Download PDF file with audit logging.
- `GET /api/ebooks/domains` — Retrieve engineering career roadmaps.
- `GET /api/ebooks/domain/:id` — Retrieve specific domain curriculum and videos.
- `POST /api/ebooks/request` — Member submits a procurement request.
- `GET  /api/ebooks/requests` — Admin lists book requests.
- `PUT  /api/ebooks/requests/:id/:action` — Approve or reject book request.

### WhatsApp & Notifications
- `GET  /api/notifications` — List system alerts and unread count.
- `PUT  /api/notifications/mark-read/:id` — Mark alert as read.
- `PUT  /api/notifications/mark-all-read` — Mark all alerts as read.
- `GET  /api/notifications/whatsapp/templates` — Get ready-made message templates.
- `POST /api/notifications/whatsapp/send` — Generate direct WhatsApp Web click-to-chat URL.
- `POST /api/notifications/whatsapp/bulk` — Broadcast WhatsApp campaign to target segments.
- `GET  /api/notifications/whatsapp/log` — Retrieve WhatsApp delivery audit log.

### AI Assistant & Analytics
- `POST /api/ai/chatbot` — Query the AI library assistant with natural language text.
- `GET  /api/ai/recommendations` — Retrieve personalized book suggestions.
- `GET  /api/ai/insights` — Retrieve circulation forecasts and peak hour predictions.
- `GET  /api/analytics/summary` — Top-level metrics and KPI counters.
- `GET  /api/analytics/charts` — Formatted datasets for Chart.js visual charts.

### Settings & System
- `GET  /api/settings` — Get current system policies.
- `PUT  /api/settings` — Save updated policies.
- `GET  /api/settings/backup` — Download consolidated JSON database backup.
- `POST /api/settings/restore` — Restore database from backup JSON.
- `POST /api/settings/reset` — Reset policies to factory defaults.
- `GET  /api/settings/health` — System uptime, memory usage, and component diagnostics.

---

## 7. Installation & Execution Guide

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ (tested on Node v20.19.5).
- npm (v9+).

### Step-by-Step Launch Commands

1. Open PowerShell or Command Prompt in the project folder:
   ```powershell
   cd "d:\Library Update Project"
   ```

2. Verify or install dependencies:
   ```powershell
   npm install
   ```

3. (Optional) Run the automated test suite:
   ```powershell
   node tests/test_all_features.js
   ```

4. Start the unified application server:
   ```powershell
   npm start
   ```
   *(or `node server.js`)*

5. Open your web browser and navigate to:
   ```
   http://localhost:5000
   ```

---

## 8. Demo Credentials & User Roles

| Role | Email / Identifier | Password | Access Privileges |
|---|---|---|---|
| **System Administrator** | `admin@gmail.com` *(or username: `admin`)* | `admin123` *(or `123`)* | Full access to all modules, book additions/edits, fine recording, user management, settings, and bulk WhatsApp broadcast |
| **Faculty Member** | Any faculty email *(e.g. `priya.sharma10@faculty.college.edu`)* | `password123` | Catalog browsing, e-book reading, issuing books, requesting textbooks, viewing departmental analytics |
| **Student** | Any student email or roll number *(e.g. `rahul.patel1@student.college.edu` or `STU0001`)* | `password123` | Book search, loan status checking, fine balance review, online PDF reader, AI chatbot assistant |

---

## 9. Automated Test Suite

The platform includes an automated end-to-end integration test runner validating database integrity, authentication, circulation math, fine calculation, e-book storage, and AI chatbot heuristics.

Run the test suite with:
```powershell
node tests/test_all_features.js
```

---

### Project Deliverable Summary
- **Source Merging Complete**: `E Book/` repository and `D:\Library\Libfine.txt` merged cleanly into root.
- **No Mock Stubs**: All frontend controls communicate with actual backend REST APIs.
- **Zero Data Loss**: 257 upload files and 1,034 member records fully preserved.
- **Commercial UI**: Dark/Light mode, responsive drawer, Chart.js analytics, and embedded PDF viewer.
- **Academic Showcase Ready**: Ideal for final-year engineering capstone demonstrations and commercial library deployments.
