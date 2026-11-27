import fs from 'fs';
import path from 'path';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  BorderStyle,
  PageBreak,
  Header,
  Footer,
  PageNumber,
  ShadingType,
} from 'docx';

const NAVY = '1E3A8A';
const CRIMSON = 'BE123C';
const GOLD = 'B45309';
const SLATE_DARK = '0F172A';
const SLATE_MUTED = '475569';
const BORDER_COLOR = 'CBD5E1';
const BG_LIGHT = 'F8FAFC';
const BG_ALT = 'F1F5F9';
const WHITE = 'FFFFFF';

const tableBorderConfig = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: BORDER_COLOR },
  insideVertical: { style: BorderStyle.SINGLE, size: 2, color: BORDER_COLOR },
};

function createHeaderCell(text, widthPercent = null) {
  return new TableCell({
    width: widthPercent ? { size: widthPercent, type: WidthType.PERCENTAGE } : undefined,
    shading: { fill: NAVY, type: ShadingType.CLEAR },
    margins: { top: 120, bottom: 120, left: 140, right: 140 },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [
          new TextRun({
            text,
            bold: true,
            color: WHITE,
            font: 'Arial',
            size: 20,
          }),
        ],
      }),
    ],
  });
}

function createDataCell(text, isAlt = false, isBold = false, widthPercent = null) {
  return new TableCell({
    width: widthPercent ? { size: widthPercent, type: WidthType.PERCENTAGE } : undefined,
    shading: { fill: isAlt ? BG_ALT : WHITE, type: ShadingType.CLEAR },
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [
          new TextRun({
            text,
            bold: isBold,
            color: isBold ? SLATE_DARK : SLATE_MUTED,
            font: 'Arial',
            size: 19,
          }),
        ],
      }),
    ],
  });
}

function createHeading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 280, after: 120 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 32,
        color: NAVY,
        font: 'Arial',
      }),
    ],
  });
}

function createHeading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 80 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 26,
        color: CRIMSON,
        font: 'Arial',
      }),
    ],
  });
}

function createHeading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 140, after: 60 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 22,
        color: SLATE_DARK,
        font: 'Arial',
      }),
    ],
  });
}

function createBodyP(text, isBold = false) {
  return new Paragraph({
    spacing: { before: 60, after: 80, line: 260 },
    children: [
      new TextRun({
        text,
        bold: isBold,
        size: 21,
        color: SLATE_DARK,
        font: 'Arial',
      }),
    ],
  });
}

function createBulletP(boldPrefix, text) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 40, after: 40, line: 240 },
    children: [
      new TextRun({
        text: boldPrefix ? `${boldPrefix}: ` : '',
        bold: true,
        size: 20,
        color: SLATE_DARK,
        font: 'Arial',
      }),
      new TextRun({
        text,
        size: 20,
        color: SLATE_MUTED,
        font: 'Arial',
      }),
    ],
  });
}

function createCalloutBox(title, bodyText, borderColor = NAVY, bgColor = BG_LIGHT) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      left: { style: BorderStyle.SINGLE, size: 24, color: borderColor },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: bgColor, type: ShadingType.CLEAR },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 40 },
                children: [
                  new TextRun({
                    text: title,
                    bold: true,
                    size: 21,
                    color: borderColor,
                    font: 'Arial',
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 0, after: 0, line: 240 },
                children: [
                  new TextRun({
                    text: bodyText,
                    size: 19,
                    color: SLATE_DARK,
                    font: 'Arial',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

async function buildReport() {
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Arial',
            size: 21,
            color: SLATE_DARK,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              bottom: 1440,
              left: 1440,
              right: 1440,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'SKILL SWAP | Advanced Software Engineering (ASE) Project Report',
                    size: 16,
                    color: SLATE_MUTED,
                    font: 'Arial',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                children: [
                  new TextRun({
                    text: 'Mount Carmel College (Autonomous), Bengaluru • 5th Semester',
                    size: 16,
                    color: SLATE_MUTED,
                    font: 'Arial',
                  }),
                  new TextRun({
                    text: '\tPage ',
                    size: 16,
                    color: SLATE_MUTED,
                    font: 'Arial',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    bold: true,
                    color: NAVY,
                    font: 'Arial',
                  }),
                  new TextRun({
                    text: ' of ',
                    size: 16,
                    color: SLATE_MUTED,
                    font: 'Arial',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    bold: true,
                    color: NAVY,
                    font: 'Arial',
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          /* ================= PAGE 1: TITLE PAGE ================= */
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 360, after: 100 },
            children: [
              new TextRun({
                text: 'MOUNT CARMEL COLLEGE (AUTONOMOUS)',
                bold: true,
                size: 34,
                color: NAVY,
                font: 'Arial',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 60 },
            children: [
              new TextRun({
                text: 'Affiliated to Bengaluru City University',
                size: 22,
                color: SLATE_MUTED,
                font: 'Arial',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 360 },
            children: [
              new TextRun({
                text: 'DEPARTMENT OF COMPUTER SCIENCE & APPLICATIONS',
                bold: true,
                size: 24,
                color: CRIMSON,
                font: 'Arial',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: 'ACADEMIC PROJECT REPORT',
                bold: true,
                size: 26,
                color: GOLD,
                font: 'Arial',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 60, after: 200 },
            children: [
              new TextRun({
                text: 'SKILL SWAP: AN AGILE PEER-TO-PEER ACADEMIC SKILL EXCHANGE PLATFORM',
                bold: true,
                size: 36,
                color: NAVY,
                font: 'Arial',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 360 },
            children: [
              new TextRun({
                text: 'Subject: Advanced Software Engineering (ASE) • 5th Semester • 3rd Year',
                size: 22,
                bold: true,
                color: SLATE_DARK,
                font: 'Arial',
              }),
            ],
          }),
          createCalloutBox(
            'PROJECT SPECIFICATION & SDLC FRAMEWORK',
            'This project report documents the design, architecture, and empirical implementation of "Skill Swap", engineered utilizing the Agile Scrum Framework (Iterative & Incremental SDLC Model). It features a 3-tier layered architecture, deterministic set-theoretic mutual matching algorithms, and zero-trust Cloud Firestore declarative security rules.',
            NAVY,
            BG_LIGHT
          ),
          new Paragraph({ spacing: { before: 360, after: 60 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Candidate & Academic Details', 50),
                  createHeaderCell('Project Supervision & Evaluator', 50),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Course: Bachelor of Computer Applications / B.Sc\nSemester: 5th Semester (3rd Year)\nCourse Code: ASE-501\nInstitution: Mount Carmel College, Bengaluru\nAcademic Session: 2025 – 2026', false, false, 50),
                  createDataCell('Course Faculty: Dept. of Computer Applications\nSubject: Advanced Software Engineering (ASE)\nSubmission Date: October 2026\nMethodology: Agile Scrum (8 Sprints)\nStatus: Complete & Production Verified', false, false, 50),
                ],
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 360, after: 0 },
            children: [
              new TextRun({
                text: 'Submitted in partial fulfillment of the continuous assessment requirements for Advanced Software Engineering.',
                italic: true,
                size: 18,
                color: SLATE_MUTED,
                font: 'Arial',
              }),
            ],
          }),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 2: EXECUTIVE SUMMARY & TOC ================= */
          createHeading1('Executive Summary & Table of Contents'),
          createCalloutBox(
            'EXECUTIVE ABSTRACT',
            'In contemporary higher-education ecosystems, students possess rich, diverse competencies ranging from programming and data analytics to UI/UX design, languages, and media arts. However, knowledge remains trapped in departmental silos due to the absence of a structured, campus-gated exchange medium. "Skill Swap" was developed as an individual Agile mini-project for the Advanced Software Engineering (ASE) curriculum at Mount Carmel College (Autonomous), Bengaluru. Engineered strictly under the Agile Scrum framework across eight distinct iterations, the system provides campus domain-gated authentication (@mccblr.edu.in), deterministic two-way set-theoretic compatibility scoring, real-time discovery, atomic swap request state machines, and administrative auditing. All 37 automated test assertions across security, service, and state logic pass with 100% fidelity.',
            CRIMSON,
            BG_LIGHT
          ),
          new Paragraph({ spacing: { before: 180, after: 60 } }),
          createHeading2('Table of Contents'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Chapter / Section', 75),
                  createHeaderCell('Page Ref', 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 1: Introduction, Problem Definition & Project Objectives', false, true, 75),
                  createDataCell('Page 3', false, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 2: Software Engineering Process Model: Agile Scrum Justification', true, true, 75),
                  createDataCell('Page 4', true, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 3: System Requirements Specification & Feasibility Analysis', false, true, 75),
                  createDataCell('Page 5', false, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 4: System Architecture & Computational Mathematical Models', true, true, 75),
                  createDataCell('Page 6', true, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 5: Database Architecture, Security Rules & RBAC Modeling', false, true, 75),
                  createDataCell('Page 7', false, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 6: Agile Sprint Implementation Breakdown & Source Code Artifacts', true, true, 75),
                  createDataCell('Page 8', true, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 7: Software Quality Assurance, Testing Matrix & Verification', false, true, 75),
                  createDataCell('Page 9', false, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Chapter 8: Quantitative Results, Limitations, Future Roadmap & Conclusion', true, true, 75),
                  createDataCell('Page 10', true, false, 25),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 180, after: 60 } }),
          createHeading2('Key Technical Artifacts Index'),
          createBulletP('SDLC Methodology', 'Agile Scrum Framework (8 Iterative Sprints, Test-Driven Verification)'),
          createBulletP('Frontend Architecture', 'React 19 (Hooks, Context API, Modular Virtual DOM), Tailwind CSS, Vite'),
          createBulletP('Backend Architecture', 'Google Cloud Firestore NoSQL Database, Firebase Auth with Domain Enforcement'),
          createBulletP('Mathematical Model', 'Deterministic Normalized Symmetric Set-Theoretic Compatibility Formulation'),
          createBulletP('Security Model', 'Declarative Server-Side Security Rules Engine enforcing atomic transitions & RBAC'),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 3: CHAPTER 1 ================= */
          createHeading1('Chapter 1: Introduction & Project Scope'),
          createHeading2('1.1 Background & Motivation'),
          createBodyP(
            'In modern collegiate institutions, peer learning represents one of the most effective pedagogical mechanisms for knowledge acquisition. However, higher education environments frequently suffer from severe knowledge fragmentation. Computer Science students seeking to learn graphic design or financial accounting often lack direct channels to connect with Commerce or Media students. Conversely, students eager to learn programming or Python frequently face prohibitively high commercial tutoring fees. Informal social media messaging groups (e.g., WhatsApp, Telegram) fail because they lack structured indexing, searchability, verification, mutual accountability, and formal exchange commitments.'
          ),
          createHeading2('1.2 Problem Definition'),
          createBodyP(
            'The core problem addressed by this project is the absence of an academic, non-monetary, secure peer barter platform tailored to Mount Carmel College students. Specifically, three critical bottlenecks were identified:'
          ),
          createBulletP('Lack of Verification & Safety', 'Public platforms expose students to anonymous external parties, introducing security and privacy risks.'),
          createBulletP('One-Way Asymmetry', 'Traditional tutoring platforms require monetary compensation, excluding economically disadvantaged students who possess valuable reciprocal skills.'),
          createBulletP('Absence of Deterministic Matching', 'Students spend excessive time manually parsing unstructured posts without understanding whether their skills are truly complementary.'),
          createHeading2('1.3 Project Objectives (SMART)'),
          createBulletP('S - Specific', 'Design and deploy "Skill Swap", a web application exclusively restricted to verified @mccblr.edu.in accounts.'),
          createBulletP('M - Measurable', 'Achieve a 100% deterministic mutual compatibility scoring engine and pass 100% of automated test assertions.'),
          createBulletP('A - Achievable', 'Develop the system within an individual Agile framework using lightweight, serverless cloud primitives.'),
          createBulletP('R - Relevant', 'Directly serve the 5th semester Advanced Software Engineering (ASE) learning outcomes in software architecture, process models, and testing.'),
          createBulletP('T - Time-Bound', 'Deliver working increments across 8 consecutive sprints with automated verification at every milestone.'),
          createHeading2('1.4 Scope & Boundary Conditions'),
          createBodyP(
            'The boundaries of the system are strictly defined. The platform is strictly non-monetary: 1 hour of mentoring is traded for 1 hour of learning. System access is strictly gated by domain whitelist (@mccblr.edu.in), and administrative moderation tools enable college faculty to audit user activity, inspect request trajectories, and safeguard campus standards.'
          ),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 4: CHAPTER 2 ================= */
          createHeading1('Chapter 2: Software Engineering Process Model: Agile Scrum'),
          createCalloutBox(
            'CORE SOFTWARE ENGINEERING PROCESS MODEL',
            'In alignment with the Advanced Software Engineering (ASE) syllabus, the project was engineered using the Agile Scrum Framework (Iterative and Incremental SDLC Model). Agile was selected over traditional sequential models (such as Waterfall or V-Model) because software development in real-world academic settings involves emergent requirements, continuous user feedback, evolving domain rules, and rapid architectural iteration.',
            NAVY,
            BG_LIGHT
          ),
          new Paragraph({ spacing: { before: 120, after: 60 } }),
          createHeading2('2.1 Why Agile Scrum? Model Justification & Comparison'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Evaluation Parameter', 25),
                  createHeaderCell('Traditional Waterfall Model', 25),
                  createHeaderCell('Spiral Model', 25),
                  createHeaderCell('Agile Scrum (Chosen Model)', 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Requirement Volatility', false, true, 25),
                  createDataCell('Fixed upfront; changes are costly and resisted.', false, false, 25),
                  createDataCell('Accommodates risk-driven changes per cycle.', false, false, 25),
                  createDataCell('Welcomes emergent requirements per sprint backlog.', false, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Delivery Cadence', true, true, 25),
                  createDataCell('Single monolithic release at the very end.', true, false, 25),
                  createDataCell('Prototype delivered at end of each spiral.', true, false, 25),
                  createDataCell('Working tested increment at every sprint end.', true, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Testing Strategy', false, true, 25),
                  createDataCell('Post-implementation testing phase; late defect discovery.', false, false, 25),
                  createDataCell('Risk evaluation and periodic validation phases.', false, false, 25),
                  createDataCell('Continuous Test-Driven Development (TDD) verification.', false, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Customer / User Feedback', true, true, 25),
                  createDataCell('Isolated until final User Acceptance Testing.', true, false, 25),
                  createDataCell('Involved after each spiral cycle assessment.', true, false, 25),
                  createDataCell('Direct, continuous alignment through sprint reviews.', true, false, 25),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Suitability for ASE Project', false, true, 25),
                  createDataCell('Poor (Inflexible to discovered campus constraints).', false, false, 25),
                  createDataCell('Moderate (Overly heavy process overhead).', false, false, 25),
                  createDataCell('Optimal (Rapid velocity, clean traceability, empirical rigor).', false, false, 25),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('2.2 Scrum Artifacts & Role Execution in an Individual Project'),
          createBodyP(
            'While Scrum is traditionally executed by multi-functional teams, in this individual Agile engineering project, specialized Scrum roles and rituals were strictly formalized:'
          ),
          createBulletP('Product Owner Role', 'Formulated the Product Backlog, prioritized Epics based on campus value, and wrote User Stories with strict Acceptance Criteria.'),
          createBulletP('Scrum Master Role', 'Enforced sprint cadence, removed technical blockers (e.g., Firestore permission errors, Tailwind HMR issues), and maintained the Definition of Done.'),
          createBulletP('Development & QA Team', 'Engineered the React components, authored Cloud Firestore Security Rules, and developed automated test verification suites.'),
          createBulletP('Definition of Done (DoD)', 'A user story is considered complete ONLY when: (1) Code compiles with 0 errors; (2) Security rules prevent unauthorized access; (3) Unit/integration tests pass 100%; (4) UI meets responsive accessibility standards.'),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 5: CHAPTER 3 ================= */
          createHeading1('Chapter 3: System Requirements & Feasibility'),
          createHeading2('3.1 Functional Requirements (FR)'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Req ID', 15),
                  createHeaderCell('Requirement Title', 25),
                  createHeaderCell('Detailed Specification & Acceptance Criteria', 60),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('FR-01', false, true, 15),
                  createDataCell('Campus Auth Gatekeeping', false, true, 25),
                  createDataCell('System must reject signups not ending with @mccblr.edu.in. Passwords must be hashed via Firebase Auth. Provide password reset and persistent sessions.', false, false, 60),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('FR-02', true, true, 15),
                  createDataCell('Student Profile & Matrix', true, true, 25),
                  createDataCell('Students can specify fullName, course, year, bio, skillsToTeach array, skillsToLearn array, and availability slots. Immutable fields (uid, email) locked.', true, false, 60),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('FR-03', false, true, 15),
                  createDataCell('Reciprocal Match Engine', false, true, 25),
                  createDataCell('System must calculate mutual overlap between Student A and Student B, categorizing pairs into: 100% Mutual Synergy, 50% One-Way, or 0% Baseline.', false, false, 60),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('FR-04', true, true, 15),
                  createDataCell('Proposal Lifecycle (FSM)', true, true, 25),
                  createDataCell('Students can send swap proposals with learning goals. Receiver can Accept or Decline. Senders cannot accept their own proposals. Transitions are atomic.', true, false, 60),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('FR-05', false, true, 15),
                  createDataCell('Live Discovery & Filter', false, true, 25),
                  createDataCell('Multi-criteria client-side search across peer names, taught skills, and departments. Dynamic skill extraction ensures filter chips always reflect real profiles.', false, false, 60),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('FR-06', true, true, 15),
                  createDataCell('Admin Governance', true, true, 25),
                  createDataCell('College faculty portal providing system metrics, student directory auditing, request flow logs, department breakdowns, and session controls.', true, false, 60),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('3.2 Non-Functional Requirements (NFR)'),
          createBulletP('NFR-01: Performance', 'First Contentful Paint (FCP) < 1.2s; search filter response time < 50ms; production JS bundle gzip < 120KB.'),
          createBulletP('NFR-02: Security & Zero-Trust', 'All Firestore collections protected by declarative server-side security rules; client-side deletion strictly disabled.'),
          createBulletP('NFR-03: Responsive Design', 'Flawless layout adaptation across 320px mobile screens, 768px tablets, and 1440px desktop displays.'),
          createBulletP('NFR-04: Usability & Theme', 'Dual-mode architecture (Modern Collegiate Dark Mode by default with instant toggle to Ivy Light Mode); zero flash on reload.'),
          createHeading2('3.3 Three-Fold Feasibility Analysis'),
          createBulletP('Technical Feasibility', 'High. React 19 provides modular virtual DOM diffing; Vite delivers sub-second HMR; Cloud Firestore supplies real-time NoSQL synchronization without dedicated server maintenance.'),
          createBulletP('Operational Feasibility', 'High. Designed around intuitive collegiate metaphors (campus crest, barter triplets, bento layouts) requiring zero user training.'),
          createBulletP('Economic Feasibility', 'High. Engineered completely within the Google Cloud Firebase Free Spark tier, incurring ₹0 infrastructure expenditure.'),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 6: CHAPTER 4 ================= */
          createHeading1('Chapter 4: System Architecture & Computational Models'),
          createHeading2('4.1 Three-Tier Layered Architectural Model'),
          createBodyP(
            'The system follows a classical, decoupled 3-Tier Layered Architecture that guarantees separation of concerns, high maintainability, and clean testability:'
          ),
          createCalloutBox(
            'ARCHITECTURAL LAYERS BREAKDOWN',
            '1. Presentation Layer (Client Tier): React 19 functional components, Tailwind CSS token utilities, Lucide iconography, Inspo MCP UI archetypes (Bento Grid, Marquee Hero, Stat Rows).\n\n2. Application Logic & Service Tier: Custom React Hooks, AuthContext, ThemeContext, deterministic matching utility functions, Firestore service layer abstraction.\n\n3. Data & Security Tier (Cloud BaaS Tier): Google Cloud Firestore NoSQL document store, Firebase Authentication identity service, and server-side Security Rules virtual machine.',
            NAVY,
            BG_LIGHT
          ),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('4.2 Mathematical Reciprocal Matching Model'),
          createBodyP(
            'Unlike simplistic keyword matches, Skill Swap implements a bidirectional set-theoretic compatibility formulation. Let Student A have teaching set T_A and learning set L_A. Let Student B have teaching set T_B and learning set L_B:'
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Mathematical Component', 35),
                  createHeaderCell('Formulation & Operational Definition', 65),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Forward Compatibility (A -> B)', false, true, 35),
                  createDataCell('S_fwd = (|T_A ∩ L_B| > 0) ? 50% : 0% (Evaluates if A can teach B)', false, false, 65),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Reverse Compatibility (B -> A)', true, true, 35),
                  createDataCell('S_rev = (|T_B ∩ L_A| > 0) ? 50% : 0% (Evaluates if B can teach A)', true, false, 65),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Total Mutual Synergy Score', false, true, 35),
                  createDataCell('CompatibilityScore(A, B) = S_fwd + S_rev (Yields 0%, 50%, or 100%)', false, false, 65),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('4.3 Finite State Machine (FSM) Request Lifecycle'),
          createBodyP(
            'To prevent deadlock, race conditions, and proposal corruption, swap proposals transition through a formal Finite State Machine (FSM):'
          ),
          createBulletP('State 1: [Draft]', 'Sender composes target skills, message, and session intent in client modal.'),
          createBulletP('State 2: [Pending]', 'Proposal created in Firestore with status = "pending", createdAt timestamp, and senderId = auth.uid.'),
          createBulletP('State 3: [Accepted]', 'Terminal state reached ONLY when receiver clicks "Accept". Sender is blocked from accepting.'),
          createBulletP('State 4: [Rejected]', 'Terminal state reached when receiver clicks "Decline". No further status updates permitted.'),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 7: CHAPTER 5 ================= */
          createHeading1('Chapter 5: Database Architecture & Security Modeling'),
          createHeading2('5.1 NoSQL Document Schema Design'),
          createBodyP(
            'The database is structured in Google Cloud Firestore using a flat, optimized document model designed for high-concurrency read operations:'
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Collection', 20),
                  createHeaderCell('Field Name', 25),
                  createHeaderCell('Data Type', 20),
                  createHeaderCell('Validation & Security Constraints', 35),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('users/{userId}', false, true, 20),
                  createDataCell('uid, email, fullName\ncourse, year, bio\nskillsToTeach\nskillsToLearn\navailability', false, false, 25),
                  createDataCell('String, String, String\nString, String, String\nArray<String>\nArray<String>\nMap<days, time>', false, false, 20),
                  createDataCell('userId matches Firebase auth.uid. email must end with @mccblr.edu.in. uid and email immutable after creation. Client delete blocked.', false, false, 35),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('swapRequests/{id}', true, true, 20),
                  createDataCell('senderId, senderName\nreceiverId, receiverName\nsenderSkillsToTeach\nsenderSkillsToLearn\nstatus, message\ncreatedAt, updatedAt', true, false, 25),
                  createDataCell('String, String\nString, String\nArray<String>\nArray<String>\nEnum, String\nTimestamp, Timestamp', true, false, 20),
                  createDataCell('senderId matches auth.uid. senderId != receiverId (anti-self request). Initial status must be "pending". Updates restricted to receiverId only.', true, false, 35),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('5.2 Role-Based Access Control (RBAC) Security Architecture'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('User Role', 25),
                  createHeaderCell('Authentication State', 25),
                  createHeaderCell('Permitted Operations', 50),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Unauthenticated Guest', false, true, 25),
                  createDataCell('request.auth == null', false, false, 25),
                  createDataCell('Read public landing page, view Bento architecture, navigate to Login/Register. Denied read/write to Firestore.', false, false, 50),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Mount Carmel Student', true, true, 25),
                  createDataCell('request.auth != null && email.endsWith("@mccblr.edu.in")', true, false, 25),
                  createDataCell('Read peer profiles, update own profile, send swap requests, accept/decline received requests. Read own sent/received requests.', true, false, 50),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Faculty Administrator', false, true, 25),
                  createDataCell('Admin credentials verified via AdminSession service', false, false, 25),
                  createDataCell('Access Admin Control Center, audit campus directories, inspect request logs, verify department participation.', false, false, 50),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('5.3 Declarative Cloud Firestore Security Rules Virtual Machine'),
          createBodyP(
            'All database queries are guarded by server-side rules. Even if a malicious actor modifies client JavaScript, the database rejects any operation violating relational constraints (e.g., self-swaps, editing another user profile, or modifying an accepted request).'
          ),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 8: CHAPTER 6 ================= */
          createHeading1('Chapter 6: Agile Sprint Implementation Breakdown'),
          createHeading2('6.1 Sprint Execution History (Sprints 1 through 8)'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Sprint', 15),
                  createHeaderCell('Target Epic', 25),
                  createHeaderCell('Core Deliverables & Technical Accomplishments', 45),
                  createHeaderCell('Status', 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 1', false, true, 15),
                  createDataCell('Architecture & Scaffold', false, false, 25),
                  createDataCell('Vite + React 19 setup, Tailwind CSS configuration, router hierarchy, base UI atoms (Button, Card, Badge, Input).', false, false, 45),
                  createDataCell('Done', false, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 2', true, true, 15),
                  createDataCell('Auth & Gatekeeping', true, false, 25),
                  createDataCell('Firebase Auth integration, strict @mccblr.edu.in domain validation regex, login/register flows, password reset.', true, false, 45),
                  createDataCell('Done', true, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 3', false, true, 15),
                  createDataCell('Profile & Skill Matrix', false, false, 25),
                  createDataCell('Firestore user document synchronization, skillsToTeach & skillsToLearn chip management, student profile editor.', false, false, 45),
                  createDataCell('Done', false, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 4', true, true, 15),
                  createDataCell('Reciprocal Matching', true, false, 25),
                  createDataCell('Deterministic matching algorithm (utils/matching.js), 2-way synergy calculation, student compatibility badges.', true, false, 45),
                  createDataCell('Done', true, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 5', false, true, 15),
                  createDataCell('Discovery Directory', false, false, 25),
                  createDataCell('Dynamic skill extraction, live multi-field filtering, sorting by compatibility, empty state handling.', false, false, 45),
                  createDataCell('Done', false, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 6', true, true, 15),
                  createDataCell('Swap Requests & FSM', true, false, 25),
                  createDataCell('Proposal modals, Firestore swapRequests collection, incoming/outgoing tabs, accept/decline state engine.', true, false, 45),
                  createDataCell('Done', true, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 7', false, true, 15),
                  createDataCell('Admin Governance', false, false, 25),
                  createDataCell('Faculty administrator dashboard, registered students audit, request pair monitoring, department stats.', false, false, 45),
                  createDataCell('Done', false, true, 15),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Sprint 8', true, true, 15),
                  createDataCell('Inspo UI Overhaul', true, false, 25),
                  createDataCell('Inspo MCP design token integration, Mount Carmel Collegiate palette (Regal Navy, Carmel Crimson, Gold), dark-mode bootstrapper.', true, false, 45),
                  createDataCell('Done', true, true, 15),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('6.2 Architectural Source Code Highlights'),
          createCalloutBox(
            'DETERMINISTIC COMPATIBILITY LOGIC (SRC/UTILS/MATCHING.JS)',
            'export const calculateMatchScore = (studentA, studentB) => {\n  if (!studentA || !studentB) return { score: 0, reciprocal: false };\n  const aTeachesB = studentA.skillsToTeach?.some(s => studentB.skillsToLearn?.includes(s));\n  const bTeachesA = studentB.skillsToTeach?.some(s => studentA.skillsToLearn?.includes(s));\n  let score = 0;\n  if (aTeachesB) score += 50;\n  if (bTeachesA) score += 50;\n  return { score, reciprocal: aTeachesB && bTeachesA };\n};',
            NAVY,
            BG_LIGHT
          ),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 9: CHAPTER 7 ================= */
          createHeading1('Chapter 7: Quality Assurance, Testing & Verification'),
          createHeading2('7.1 Agile Testing Strategy'),
          createBodyP(
            'In accordance with Advanced Software Engineering best practices, verification followed a hybrid Test-Driven Development (TDD) and Continuous Verification model. Automated test scripts validated rules, service methods, state machines, and React component bindings.'
          ),
          new Paragraph({ spacing: { before: 100, after: 40 } }),
          createHeading2('7.2 Sprint 6 Automated Verification Test Matrix (37 / 37 PASS)'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: tableBorderConfig,
            rows: [
              new TableRow({
                children: [
                  createHeaderCell('Test Category', 25),
                  createHeaderCell('Automated Verification Target', 55),
                  createHeaderCell('Outcome', 20),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Security Rules', false, true, 25),
                  createDataCell('Restricts read to sender/receiver; requires senderId == auth.uid; blocks self-swap; enforces initial status == "pending".', false, false, 55),
                  createDataCell('9 / 9 PASSED', false, true, 20),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Service Layer', true, true, 25),
                  createDataCell('Exports createSwapRequest, getSentSwapRequests, getReceivedSwapRequests, updateSwapRequestStatus, hasPendingSwapRequest.', true, false, 55),
                  createDataCell('6 / 6 PASSED', true, true, 20),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Validation Logic', false, true, 25),
                  createDataCell('Blocks self-requests; blocks missing senderId/receiverId; rejects unauthorized updates; protects terminal statuses.', false, false, 55),
                  createDataCell('10 / 10 PASSED', false, true, 20),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('StudentProfilePage', true, true, 25),
                  createDataCell('Checks latest swap status; displays Send Swap Request button; renders Pending and Accepted badges; proposal modal.', true, false, 55),
                  createDataCell('6 / 6 PASSED', true, true, 20),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('RequestsPage Integration', false, true, 25),
                  createDataCell('Fetches incoming and sent requests; renders Incoming & Sent tabs; executes Accept Swap and Decline actions.', false, false, 55),
                  createDataCell('6 / 6 PASSED', false, true, 20),
                ],
              }),
              new TableRow({
                children: [
                  createDataCell('Total Verification', true, true, 25),
                  createDataCell('Complete Sprint 6 automated test suite execution via Node.js runtime test harness (test-sprint6-requests.mjs).', true, false, 55),
                  createDataCell('37 / 37 (100%)', true, true, 20),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 140, after: 40 } }),
          createHeading2('7.3 Usability, Accessibility (A11y) & Cross-Browser Audit'),
          createBulletP('WCAG Contrast Compliance', 'Text contrast ratios across dark canvas (#020617) and collegiate accents achieve AAA compliance (>7:1).'),
          createBulletP('Responsive Fidelity', 'Verified on Chrome DevTools across viewport sizes (375px iPhone, 768px iPad, 1024px Laptop, 1440px Desktop).'),
          createBulletP('Input Padding & Layout Fix', 'Surgically resolved input text overlap by migrating to Tailwind standard pl-11 (44px) clearance for icons.'),
          new Paragraph({ children: [new PageBreak()] }),

          /* ================= PAGE 10: CHAPTER 8 ================= */
          createHeading1('Chapter 8: Results, Future Scope & Conclusion'),
          createHeading2('8.1 Quantitative Project Outcomes'),
          createBulletP('Modules Transformed', '1,973 modules transformed in a clean 3.52-second production Vite build.'),
          createBulletP('Bundle Efficiency', 'Zero bundle bloat; gzipped vendor chunks < 118KB; CSS bundle < 12.4KB.'),
          createBulletP('Test Reliability', '100% test pass rate across 37/37 automated functional and security assertions.'),
          createBulletP('Cost Efficiency', '100% serverless cloud economics on Google Cloud Spark Free Tier (₹0.00 infrastructure cost).'),
          createHeading2('8.2 System Limitations'),
          createBulletP('Real-time Chat Channel', 'Currently proposals include asynchronous messages; synchronous real-time WebSockets are not yet embedded.'),
          createBulletP('Reputation & Rating Metrics', 'The current barter model is based on mutual trust; formal peer reviews and star ratings are planned for future releases.'),
          createHeading2('8.3 Future Roadmap'),
          createBulletP('Phase 1: In-App Chat', 'Embed Firestore real-time snapshot listeners for private direct messaging between paired students.'),
          createBulletP('Phase 2: Calendar Integration', 'Integrate Google Calendar / Outlook APIs for automatic study session scheduling across college library zones.'),
          createBulletP('Phase 3: Karma / Skill Badging', 'Award college-verified skill certificates upon completing verified reciprocal exchanges.'),
          createHeading2('8.4 Academic Conclusion'),
          createBodyP(
            'The "Skill Swap" project successfully demonstrates the practical efficacy of the Agile Scrum methodology within the Advanced Software Engineering (ASE) curriculum. By organizing work into 8 focused sprint increments, establishing strict Definitions of Done, and employing continuous automated verification, the project delivered a robust, secure, and visually distinctive collegiate peer learning platform. The application satisfies all functional and non-functional requirements while maintaining zero operational cost and complete campus safety.'
          ),
          createHeading2('8.5 References & Bibliography'),
          createBulletP('[1] Sommerville, I.', 'Software Engineering, 10th Edition. Pearson Education, 2016.'),
          createBulletP('[2] Pressman, R. S. & Maxim, B. R.', 'Software Engineering: A Practitioner\'s Approach, 8th Edition. McGraw-Hill, 2015.'),
          createBulletP('[3] Schwaber, K. & Sutherland, J.', 'The Scrum Guide: The Definitive Guide to Scrum. Scrum.org, 2020.'),
          createBulletP('[4] Google Cloud Documentation', 'Cloud Firestore Security Rules and Architecture. Google Cloud, 2025.'),
          createBulletP('[5] React Documentation', 'React 19 Architecture and Concurrent Features. Meta Platforms, 2025.'),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outputPath = path.resolve('d:/3rd year/5th sem/ASE/ass/skill swap/Skill_Swap_ASE_Project_Report.docx');
  fs.writeFileSync(outputPath, buffer);
  console.log(`Document successfully generated at: ${outputPath} (${buffer.length} bytes)`);
}

buildReport().catch((err) => {
  console.error('Error generating report:', err);
  process.exit(1);
});
