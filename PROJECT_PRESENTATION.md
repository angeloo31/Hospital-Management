# 🏥 Hospital Management System (HMS) — MediCare Pro v2.0
> **Système de Gestion Clinique Intelligent & Souverain avec IA Locale RAG**
> Developed for Centre Hospitalo-Universitaire (CHU) d'Oran, Algeria.

---

## 📋 Table of Contents
1. [Executive Summary](#-executive-summary)
2. [Technical Tech Stack](#%EF%B8%8F-technical-tech-stack)
3. [Core Functional Modules](#%EF%B8%8F-core-functional-modules)
4. [Smart AI & DICOM Integration](#-smart-ai--dicom-integration)
5. [Algerian Localization & Specializations](#-algerian-localization--specializations)
6. [Detailed Architecture & Data Flows](#%EF%B8%8F-detailed-architecture--data-flows)
7. [System Installation & Boot Guide](#%EF%B8%8F-system-installation--boot-guide)
8. [Project Presentation Pitch & Commercial Options](#%EF%B8%8F-project-presentation-pitch--commercial-options)

---

## 🌟 Executive Summary

**MediCare Pro v2.0** is a state-of-the-art, secure, and sovereign Hospital Management System designed to digitize, optimize, and secure healthcare workflows at Algerian University Hospitals. 

Unlike traditional cloud-dependent platforms, MediCare Pro integrates a **100% local Artificial Intelligence service (RAG)** using **FastAPI, Mistral-7B, and ChromaDB vector embeddings** via **Ollama**, ensuring complete confidentiality of medical dossiers in full compliance with clinical standards and national sovereignty regulations.

### Key Value Propositions
* 🛡️ **Complete Data Sovereignty**: 100% local database and offline AI inference. No clinical data leaves the hospital firewall.
* ⚡ **Unified Smart Scheduling**: Intelligent calendar system with automated scheduling suggestions and real-time appointment optimization.
* 📑 **Algerian CHU Ordonnance Pad**: High-fidelity digital recreation of the CHU Oran bilingual prescription pad with automatic patient age calculation and PDF/print formatting.
* 🧠 **Sovereign Clinical Assistant**: RAG-based AI assistant for instant semantic medical record analysis, automatic patient summarization, and clinical decision support.

---

## 🛠️ Technical Tech Stack

The platform is designed around a high-efficiency **Three-Tier Microservices Architecture**:

```
 ┌───────────────────────┐      ┌───────────────────────┐      ┌───────────────────────┐
 │   React + TypeScript  │◄────►│   Node.js + Express   │◄────►│      FastAPI AI       │
 │     Vite Frontend     │      │     Core Backend      │      │    Local LLM & RAG    │
 └───────────────────────┘      └───────────┬───────────┘      └───────────┬───────────┘
                                            │                              │
                                   ┌────────▼────────┐            ┌────────▼────────┐
                                   │  MongoDB Atlas  │            │    ChromaDB     │
                                   │  NoSQL Database │            │   Vector Store  │
                                   └─────────────────┘            └─────────────────┘
```

| Layer | Technology | Key Modules & Packages Used |
| :--- | :--- | :--- |
| **Frontend UI/UX** | **React 18 (TypeScript)** | Vite, Tailwind CSS, TanStack Query (v5), Lucide icons, date-fns, react-hook-form, i18next localizations |
| **Core Backend** | **Node.js (TypeScript)** | Express, Mongoose, JWT authentication, Zod (validation schema), Winston logger, Multer |
| **Local AI Service**| **Python 3.10** | FastAPI, Ollama, LangChain, ChromaDB vector store, Loguru, Uvicorn |
| **Databases** | **MongoDB & ChromaDB** | MongoDB NoSQL (Clinical records, Rdvs), ChromaDB (High-dimensional medical embeddings) |

---

## 🗂️ Core Functional Modules

### 👥 1. Patient Dossier Management
* **Comprehensive EHR**: Dynamic electronic medical record tracking general metadata, complete consultation timelines, prescriptions history, and medical documents.
* **Document Uploader**: Direct secure clinical attachment upload system (supporting X-Rays, IRMs, PDF reports) handled natively via backend multer middleware.
* **Blood Grouping**: Integrated blood type selector (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) natively bound to the medical records.

### 📅 2. Real-Time Smart Calendar
* **Unified Dashboard**: Advanced grid/monthly medical calendar showing live appointments.
* **Today's Appointments Filter**: Fast smart consultation lookup limiting options strictly to today's active schedules.
* **Smart Search**: Intelligent live filter enabling immediate lookup by Patient Name, Dossier Number, or appointment motif.

### 🩺 3. Clinical Consultations & Diagnosis
* **Structured Records**: Medical consultation builder tracking Principal Diagnostic, Clinical Examination, Conclusion, Prescribed Treatment, and general doctor recommendations.
* **Owner-Only Restrictions**: Prevents junior doctors from modifying consultations assigned to other staff members, ensuring absolute legal accountability.

### 👥 4. Multi-Role RBAC (Role-Based Access Control)
The platform features an advanced 5-tier role hierarchy matching hospital administration structures:
1. 🔴 **Administrateur**: Full control over hospital resources, medical staff accounts validation, role updates, and printable medical report auditing.
2. 🟣 **Informaticien**: IT Manager who handles technical parameters, server health states, local AI model parameters, and logs audit metrics.
3. 🔵 **Médecin Senior (Chef de Service)**: Oversees clinical operations, validates diagnostic files, creates consultations, and writes patient prescriptions.
4. 🟢 **Médecin Junior (Résident)**: Creates and manages daily consultations, writes prescriptions for their own patients, and registers local diagnostic reports.
5. 🟡 **Secrétaire**: Manages patient registration, checks phone validations, edits demographic patient data, and manages calendars.

---

## 🧠 Smart AI & DICOM Integration

### 1. Sovereign AI Assistant (RAG Engine)
* **Local Embedding Pipeline**: Patient medical history documents are chunked and converted into vector embeddings using `ChromaDB`.
* **Private Inference**: Powered by local `Mistral-7B` via `Ollama` running completely within the hospital private server.
* **Clinical Insight Generation**: Automatically reviews patient dossiers to provide summaries, identify potential drug-drug interactions, and suggest diagnostic pathways for rare conditions.

### 2. Built-in DICOM Processor
* **DICOM metadata analyzer**: Standardizes clinical image imports (X-Ray, IRM, CT Scans) directly into standard web-browser formats (`JPEG/PNG`) for unified diagnostic views, eliminating the need for standalone heavy imaging programs.

---

## 🇩🇿 Algerian Localization & Specializations

To perfectly fit the operational environment of Algerian public hospitals, the system implements several specialized clinical regulations:

### 1. High-Fidelity CHU Oran Ordonnance Pad
A precise, beautiful digital recreation of the Centre Hospitalo-Universitaire d'Oran's official prescription sheet:
* **Bilingual Header**: Structured in dual Arabic-French typography layout as officially printed.
* **Pre-Printed Identifiers**: Features a unique identification serial watermark (`N° 214461`).
* **Automated Age Calculator**: Dynamically parses the patient's birthdate to compute exact age at prescription date (e.g., `Age: 34 ans`).
* **Signature & Seal Block**: Features dedicated fields for official physician stamp and electronic signature hashes.

### 2. Strict Algerian Phone Validation
Both frontend schemas and backend Zod middlewares strictly validate Algerian mobile and landline formats:
* **Supported Operators**: Mobilis (`06`), Djezzy (`07`), Ooredoo (`05`), and National Landlines (`02`, `03`, `04`).
* **Regex Pattern**: `/^0(5|6|7|[234])[0-9]{8}$/` (requires exactly 10 digits starting with legitimate carrier prefixes).

---

## ⚙️ Detailed Architecture & Data Flows

### 💾 Database Schema Overview

```
                   ┌───────────────┐
                   │    Patient    │
                   └───────┬───────┘
                           │
             ┌─────────────┼─────────────┐
             │             │             │
     ┌───────▼───────┐ ┌───▼───┐ ┌───────▼───────┐
     │Dossier Medical│ │  Rdv  │ │   Audit Log   │
     └───────────────┘ └───┬───┘ └───────────────┘
                           │
                 ┌─────────▼─────────┐
                 │   Consultation    │
                 └─────────┬─────────┘
                           │
                 ┌─────────▼─────────┐
                 │    Ordonnance     │
                 └───────────────────┘
```

* **Patient**: General demographics, phone, birthdate, blood group, dossier number.
* **DossierMedical**: Chronological log of consultations, hospitalizations, uploaded files, and last-consultation linkages.
* **RendezVous**: Date-time schedules, cardiology/specialty service link, motif, duration, and status state machine (`PLANIFIE`, `CONFIRME`, `EN_COURS`, `TERMINE`, `ANNULE`).
* **Consultation**: Reference to appointment, principal diagnostics notes, validated signature flags, and validator references.
* **Ordonnance**: Array of medications containing Medication Name, Posology, Duration, and custom usage instructions.

---

## ⚡ System Installation & Boot Guide

### 📋 Prerequisites
* **Node.js**: v18 or later
* **MongoDB**: Local Community Server running on `mongodb://127.0.0.1:27017`
* **Python**: v3.10 or later
* **Ollama**: Installed and serving `mistral` model locally (`ollama pull mistral`)

### 🚀 Running the Services

You can launch all services in development mode simultaneously:

```powershell
# 1. Boot Core Node.js Backend (Port 5005)
cd backend
npm install
npm run seed  # Seed the initial Algerian database
npm run dev

# 2. Boot Local AI Service (Port 8000)
cd ai-service
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python main.py

# 3. Boot React Web Frontend (Port 5173)
cd frontend
npm install
npm run dev
```

### 👤 Default Seed Credentials (All passwords: `Password123!`)
* 🔴 **Admin**: `bourabainekhadidj@yahoo.fr` *(Dr. Khadidja BELKHARROUBI)*
* 🟣 **Informaticien**: `informaticien@hospital.dz` *(IT Administrator)*
* 🔵 **Médecin Senior**: `senior@hospital.dz` *(Chef de Service)*
* 🟢 **Médecin Junior**: `junior@hospital.dz` *(Résident)*
* 🟡 **Secrétaire**: `secretaire@hospital.dz` *(Administrative Staff)*

---

## 📈 Project Presentation Pitch & Commercial Options

When presenting this project to a hospital board or academic jury, highlight these four commercial/technical deployment options:

### 1. Option Solo (Private Clinic Deployment)
* **Goal**: Tailored for private specialists (Cardiologists, Pediatricians, etc.).
* **Setup**: Run on a single laptop/desktop. Frontend, backend, and local database package run in a single offline package.
* **Benefit**: Absolute zero subscription costs and complete patient privacy.

### 2. Option LAN (Local Hospital Network)
* **Goal**: Deployment across multiple hospital wards (e.g., CHU Oran Cardiology and Pediatrics departments).
* **Setup**: Express/Python backend and MongoDB hosted on a secure central server inside the hospital datacenter. Secretaries, residents, and senior doctors connect securely via internal intranet Wi-Fi.
* **Benefit**: Centralized dossier access with isolated local networking.

### 3. Option Hybrid (Cloud-Synchronized Backup)
* **Goal**: Hospitals looking for resilient offsite backups.
* **Setup**: Local system works offline for high-speed local use, with nightly encrypted synchronization to a secure, private cloud server.
* **Benefit**: Complete resilience against local server hardware failures.

### 4. Option AI-Premium (Smart Clinical Insight Hub)
* **Goal**: Integrating high-performance local AI engines.
* **Setup**: Connects local AI GPUs to ingest scanned PDF clinical records, generating automated analytics and suggesting clinical warnings for patient medications.
* **Benefit**: Advanced decision support system with zero internet leakage.
