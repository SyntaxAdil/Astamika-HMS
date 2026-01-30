# ASTAMIKA - Technical Documentation
## Complete End-to-End Architecture & Implementation

---

## Table of Contents
1. System Architecture Overview
2. Frontend Implementation (A-Z)
3. Backend Implementation (A-Z)
4. Database Design & Schema
5. API Endpoints & Flow
6. Chatbot Engine Details
7. Security & Performance
8. Data Flow Diagrams

---

## 1. System Architecture Overview

### High-Level Architecture Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                     USER (Browser)                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────┐        ┌──────────────────────┐ │
│  │   PUBLIC WEBSITE     │        │   ADMIN DASHBOARD    │ │
│  │  (HTML/CSS/JS)       │        │  (HTML/CSS/JS)       │ │
│  │  - index.html        │        │  - doctors.html      │ │
│  │  - Chatbot Widget    │        │  - patients.html     │ │
│  │  - Doctor Carousel   │        │  - appointments.html │ │
│  │  - Feedback Form     │        │  - billing.html      │ │
│  └──────────────────────┘        └──────────────────────┘ │
│           │                              │                 │
│           └──────────────┬───────────────┘                 │
│                          ▼                                 │
│              ┌───────────────────────┐                     │
│              │  JavaScript Layer     │                     │
│              │  - chatbot.js (672KB) │                     │
│              │  - api.js             │                     │
│              │  - doctor.js          │                     │
│              │  - auth.js            │                     │
│              └───────────────────────┘                     │
│                          │                                 │
│                          ▼                                 │
│              ┌───────────────────────┐                     │
│              │   REST API Calls      │                     │
│              │  (JSON/HTTP)          │                     │
│              └───────────────────────┘                     │
│                          │                                 │
└──────────────────────────┼──────────────────────────────────┘
                           │
         ┌─────────────────┴─────────────────┐
         │                                   │
         ▼                                   ▼
    ┌──────────────┐                  ┌──────────────┐
    │  API Layer   │                  │  CDN/Cache   │
    │  (PHP)       │                  │              │
    └──────────────┘                  └──────────────┘
         │
         ├─► /api/doctors.php
         ├─► /api/patients.php
         ├─► /api/appointments.php
         ├─► /api/billing.php
         ├─► /api/inventory.php
         ├─► /api/feedback.php
         ├─► /api/auth.php
         └─► /get-doctors.php (Chatbot)
         │
         ▼
    ┌──────────────────┐
    │  Business Logic  │
    │  (PHP Classes)   │
    │  - Validation    │
    │  - Processing    │
    │  - Authorization │
    └──────────────────┘
         │
         ▼
    ┌──────────────────┐
    │  Data Layer      │
    │  (PDO/MySQL)     │
    └──────────────────┘
         │
         ▼
    ┌──────────────────┐
    │  MySQL Database  │
    │  (15+ Tables)    │
    └──────────────────┘
```

---

## 2. Frontend Implementation (A-Z)

### 2.1 HTML Structure
**Main Files**: `public/index.html`, `admin/dashboard.html`, `admin/doctors.html`

#### Key Components
1. **Navigation Bar**
   - Logo and hospital name
   - Menu links (Home, About, Doctors, Appointment, Feedback, Contact)
   - Emergency button (red, fixed position)
   - Responsive hamburger menu on mobile

2. **Hero Section**
   - Banner image
   - Call-to-action buttons
   - Headline: "Hospital Management System"

3. **Features Section**
   - Card-based layout
   - 6-8 key features displayed
   - Icons and descriptions

4. **Doctor Carousel**
   - Slick carousel showing doctors
   - Doctor cards with:
     - Profile image
     - Name, specialty
     - Rating (stars)
     - Patients count
     - Experience years
     - Status badge (Available/Unavailable)
   - Navigation arrows (Previous/Next)
   - Auto-scroll on desktop

5. **Services Section**
   - Service categories
   - Quick links to different departments

6. **Chatbot Widget**
   - Fixed position (bottom-left)
   - Toggle button to open/close
   - Message display area
   - Input field for user messages
   - Sample query buttons

7. **Appointment Section**
   - Form with fields:
     - Patient name
     - Email
     - Phone
     - Doctor selection (dropdown)
     - Preferred date
     - Time slot
   - Form validation
   - Submit to API

8. **Feedback Section**
   - Feedback form
   - Star rating (1-5)
   - Comment text area
   - Submit button

9. **Contact Section**
   - Address
   - Phone numbers
   - Email
   - Hours of operation
   - Google Maps embed

### 2.2 CSS Implementation (`public/css/`)

#### Global Styles (`public-style.css`)
- **Color Scheme**:
  - Primary: Dark navy (#0f1419)
  - Accent: Teal (#22d3ee)
  - Purple gradient (#667eea - #764ba2)

- **Typography**:
  - Font family: Inter, -apple-system, BlinkMacSystemFont
  - Font sizes: 0.9rem (small), 1rem (body), 1.5rem (headings)

- **Layout**:
  - CSS Grid for main layout
  - Flexbox for components
  - Mobile-first responsive design
  - Breakpoints: 320px, 768px, 1024px, 1440px

- **Components**:
  - Buttons: Primary (blue), Secondary (gray), Danger (red)
  - Cards: Padding 15px, border-radius 8-12px, box-shadow
  - Forms: Input height 40px, border-radius 6px
  - Tables: Striped rows, hover effects

#### Chatbot Styles (`chatbot.css`)
- **Widget Container**:
  - Width: 380px
  - Height: 500px
  - Position: Fixed bottom-left
  - Z-index: 999
  - Border-radius: 15px
  - Box-shadow: 0 10px 40px rgba(0,0,0,0.6)

- **Message Bubbles**:
  - User: Right-aligned, light blue background
  - Bot: Left-aligned, dark background
  - Animation: Slide-in from bottom
  - Max-width: 85% of container

- **Doctor Cards** (inside chatbot):
  - Dark background (#232b36)
  - Cyan text for names (#3fe0c5)
  - Word-break: break-all (for long names)
  - Padding: 10px 14px
  - Margin: 10px 0

### 2.3 JavaScript Implementation (`public/js/`)

#### Main Files & Functions

**A. chatbot.js (672 lines)**
```
Constructor:
- constructor(config)
  - Initializes chatbot with config
  - Sets language, theme, position
  - Loads chat data and doctors

Main Methods:
- loadChatData()
  - Fetches chatbot-data.json with cache busting
  - Loads all keywords, responses, medical conditions
  - Error handling for failed loads

- loadDoctorsFromDatabase()
  - Calls /backend/get-doctors.php
  - Fetches all active doctors from MySQL
  - Stores in this.doctors array
  - Cache busting with ?v=timestamp

- createChatbotUI()
  - Creates HTML structure
  - Creates toggle button
  - Creates widget container
  - Sets up event listeners
  - Injects CSS styles

- processMessage(message)
  - Main message processing engine
  - Step 1: Language detection (bangla/english)
  - Step 2: Doctor inquiry check (FIRST - priority)
  - Step 3: Medical condition check
  - Step 4: Medicine inquiry check
  - Step 5: FAQ check
  - Step 6: Default responses (greeting, thanks, help)
  - Step 7: If still no match → unclear query response
  - Returns formatted response

- matchKeyword(message, keyword)
  - Word-boundary regex matching
  - Plural form matching (keyword + 's')
  - Fuzzy matching for typos (60%+ char similarity)
  - Case-insensitive matching

- handleDoctorInquiry(doctorType, data)
  - Fetches doctors by specialty
  - Builds doctor card list
  - Shows "no doctors available" if empty
  - Provides "Show all doctors" button

- filterDoctorsBySpecialty(specialty)
  - Normalizes specialty names
  - Exact match checking
  - Partial match checking
  - Fuzzy match for typos
  - Sorts by rating (highest first)

- formatDoctorCard(doctor)
  - Creates HTML card for each doctor
  - Displays: name, specialty, hospital, experience, rating, fee, availability
  - Responsive layout (max-width: 100%)
  - Word-breaking for long names
  - Height: auto (no empty space)

- handleMedicalCondition(condition, data)
  - Returns recommended specialist
  - Suggests medicines if available
  - Shows recommended doctors

- formatMedicineCard(medicineData)
  - Displays medicine details
  - Shows generic name, uses, dosage, frequency
  - Lists precautions

- getRandomGreeting()
  - Time-based greeting selection
  - Morning: "Good morning..."
  - Afternoon: "Good afternoon..."
  - Evening: "Good evening..."
  - Night: "Good evening..." (late night)
  - Religious greetings optional

- toggleChatbot()
  - Shows/hides chatbot widget
  - Toggle animation
  - Updates button state

- addBotMessage(message)
  - Creates message element
  - Adds to DOM
  - Auto-scrolls to bottom
  - Supports HTML content (for doctor cards)

- addUserMessage(message)
  - Creates user message element
  - Adds to DOM
  - Auto-scrolls to bottom

- sendMessage()
  - Gets input text
  - Validates input
  - Shows typing indicator
  - Calls processMessage()
  - Displays response
  - Clears input field

Keyword Categories in Data:
1. greeting_keywords: hi, hello, hey, হাই, নমস্কার
2. gratitude_keywords: thanks, thank you, tq, ধন্যবাদ
3. help_keywords: help, assist, সাহায্য
4. emergency_keywords: emergency, danger, জরুরি

Specialized Intents:
1. doctor_inquiry:
   - all_doctors (no filter)
   - psychiatrist (mental health)
   - cardiologist (heart)
   - gastroenterologist (stomach)
   - neurologist (brain/nerves)
   - dermatologist (skin)
   - orthopedic (bones/joints)
   - pediatrician (children)

2. medical_conditions:
   - stomach_problems → Gastroenterologist
   - heart_problems → Cardiologist (URGENT)
   - fever → General Physician
   - headache → Neurologist
   - skin_problems → Dermatologist
   - bone_joint_pain → Orthopedic

3. common_medicines:
   - paracetamol, aspirin, omeprazole, ranitidine
   - With uses, dosage, frequency, precautions
   - Alternative medicines suggestion
```

**B. api.js (API client)**
```
- Centralized API endpoint definitions
- HTTP methods (GET, POST, PUT, DELETE)
- Error handling
- Response processing
- Authentication header injection
```

**C. doctor.js (Doctor management)**
```
- Load doctors from API
- Display doctor list with search
- Add/edit doctor modal
- Save doctor to database
- Delete doctor
- Image preview
- Experience display preview
```

**D. auth.js (Authentication)**
```
- Login form handling
- Password validation
- Session management
- User info display
- Logout functionality
- Protected page redirect
```

### 2.4 Chatbot Data (`chatbot-data.json` - 623 lines)

Structure:
```json
{
  "chatbot_info": {
    "name": "Hey_Astamika",
    "version": "1.0",
    "language_support": ["en", "bn"]
  },
  
  "greetings": {
    "general": { "en": [...], "bn": [...] },
    "religious": { ... },
    "time_based": { ... }
  },
  
  "doctor_inquiry": {
    "all_doctors": { keywords: [...], specialty: "", response: {...} },
    "psychiatrist": { keywords: [...], specialty: "Psychiatrist", response: {...} },
    "cardiologist": { keywords: [...], specialty: "Cardiologist", response: {...} },
    ... (8 total specialties)
  },
  
  "medical_conditions": {
    "stomach_problems": { keywords: [...], specialist: "Gastroenterologist", ... },
    "heart_problems": { keywords: [...], specialist: "Cardiologist", urgent: true, ... },
    ... (6 total conditions)
  },
  
  "common_medicines": {
    "paracetamol": {
      "names": [...],
      "generic": "Paracetamol",
      "uses": { "en": [...], "bn": [...] },
      "dosage": "500mg",
      "frequency": "Every 4-6 hours",
      "precautions": {...},
      "available": true
    },
    ... (10+ medicines)
  },
  
  "keywords": {
    "greeting_keywords": [...],
    "gratitude_keywords": [...],
    "help_keywords": [...],
    "emergency_keywords": [...]
  },
  
  "faq": {
    "q1": { "question": {...}, "answer": {...} },
    ... (10+ FAQs)
  },
  
  "chatbot_personality": { ... },
  "responses": { ... }
}
```

---

## 3. Backend Implementation (A-Z)

### 3.1 PHP Architecture

**Main Config File**: `backend/config.php`
```php
- Database connection (PDO)
- Constants definition
- Helper functions
- Authentication functions
- Error handling setup
- Debug mode toggle
```

**API Structure**: `/api/` folder contains RESTful endpoints

### 3.2 Database Connection

```php
function getDBConnection() {
  - Creates PDO connection to MySQL
  - Sets error mode to exceptions
  - Charset: UTF-8
  - Host: localhost
  - Database: Astamika
  - Returns: PDO object
}
```

### 3.3 API Endpoints

**A. GET /api/doctors.php**
```
Action: list
Returns:
{
  "success": true,
  "count": 4,
  "doctors": [
    {
      "id": 1,
      "name": "Dr. Md. Abdur Rahman",
      "first_name": "Md.",
      "last_name": "Abdur Rahman",
      "email": "...",
      "phone": "...",
      "specialization": "Psychiatrist",
      "qualification": "MBBS, MD (Psychiatry)",
      "experience": 10,
      "status": "active"
    },
    ...
  ]
}
```

**B. GET /backend/get-doctors.php** (For Chatbot)
- Called by chatbot.js
- Returns doctors WITHOUT image_url (removed to prevent huge file)
- Response size: ~1KB (previously 1.7MB with images)
- Cache busting: ?v=timestamp parameter

**C. GET /api/appointments.php**
```
Returns: List of appointments with patient & doctor details
Fields: id, patient_id, doctor_id, appointment_date, appointment_time, status
```

**D. POST /api/appointments.php**
- Create new appointment
- Validate: patient exists, doctor available, time slot free
- Send confirmation email
- Return: { "success": true, "appointment_id": 123 }

**E. GET /api/patients.php**
- List all patients or specific patient by ID
- Filter by status (active, discharged)

**F. POST /api/patients.php**
- Register new patient
- Validate: email unique, phone format
- Hash password
- Create medical record

**G. POST /api/billing.php**
- Generate invoice
- Track payment status
- Calculate total with taxes

**H. GET /api/inventory.php**
- List medicines and equipment
- Show stock levels
- Filter by category

**I. POST /api/feedback.php**
- Submit patient feedback
- Validate rating (1-5)
- Store in database

**J. POST /api/auth.php**
- Login: Check credentials, create session
- Logout: Destroy session
- Register: Create new user account

### 3.4 Database Operations

All API endpoints:
1. Check request method (GET/POST/PUT/DELETE)
2. Validate input parameters
3. Check authentication (for protected endpoints)
4. Execute query using prepared statements
5. Return JSON response with success flag
6. Log errors to app.log

---

## 4. Database Design & Schema

### 4.1 Core Tables

**doctors**
```sql
- id (PK)
- first_name, last_name
- email, phone
- specialty (Cardiologist, Psychiatrist, etc.)
- qualification (MBBS, MD, etc.)
- experience_years
- status (active/inactive)
- created_at, updated_at
- Indexes: specialty, status
```

**patients**
```sql
- id (PK)
- first_name, last_name
- email, phone, age
- gender
- address, city, country
- medical_history (JSON/TEXT)
- status (active/discharged)
- created_at, updated_at
- Indexes: email, status
```

**appointments**
```sql
- id (PK)
- patient_id (FK → patients.id)
- doctor_id (FK → doctors.id)
- appointment_date
- appointment_time
- status (scheduled/completed/cancelled)
- notes (doctor notes)
- created_at, updated_at
- Indexes: patient_id, doctor_id, appointment_date
```

**billing**
```sql
- id (PK)
- appointment_id (FK → appointments.id)
- patient_id (FK → patients.id)
- service_description
- amount
- tax_amount
- total_amount
- payment_status (pending/paid/partial)
- payment_date
- created_at, updated_at
- Indexes: appointment_id, patient_id, payment_status
```

**inventory**
```sql
- id (PK)
- name (medicine/equipment name)
- category (medicine/equipment)
- quantity
- unit_price
- expiry_date (for medicines)
- supplier
- last_updated
- Indexes: category, name
```

**staff**
```sql
- id (PK)
- first_name, last_name
- email, phone
- role (admin/doctor/nurse/staff)
- department
- status
- created_at, updated_at
```

**feedback**
```sql
- id (PK)
- patient_id (FK → patients.id)
- appointment_id (FK → appointments.id)
- rating (1-5)
- comment
- category (service/doctor/facility)
- created_at
- Indexes: patient_id, appointment_id
```

**users**
```sql
- id (PK)
- username (unique)
- email (unique)
- password_hash
- role (admin/doctor/patient/staff)
- status (active/inactive)
- created_at, updated_at
- Indexes: username, email
```

### 4.2 Database Relationships

```
doctors ──1──────M── appointments ──1──────M── billing
                            │
patients ──1──────M────────┘
     │
     └─────1──────M── feedback
                      │
                      └─► appointments

inventory (independent)
staff (independent)
users ──→ patients/doctors/staff (via role)
```

### 4.3 Sample Query Examples

**Get all psychiatrists**
```sql
SELECT * FROM doctors WHERE specialty = 'Psychiatrist' AND status = 'active'
```

**Get patient appointments with doctor details**
```sql
SELECT a.*, d.name as doctor_name, d.specialty
FROM appointments a
JOIN doctors d ON a.doctor_id = d.id
WHERE a.patient_id = ? AND a.status = 'completed'
```

**Get pending invoices**
```sql
SELECT b.*, p.name as patient_name
FROM billing b
JOIN patients p ON b.patient_id = p.id
WHERE b.payment_status = 'pending'
```

---

## 5. API Endpoints & Data Flow

### 5.1 Complete Request/Response Flow

**Example: User books appointment**

1. **Frontend (user fills form)**
   - User enters: patient name, email, selects doctor, picks date/time
   - Form validation (client-side)

2. **JavaScript sends request**
   ```javascript
   fetch('/api/appointments.php', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({
       action: 'create',
       patient_id: 5,
       doctor_id: 1,
       appointment_date: '2026-02-10',
       appointment_time: '14:00'
     })
   })
   ```

3. **Backend receives request**
   - `appointments.php` checks method = POST
   - Validates patient exists
   - Checks doctor availability for that time slot
   - Checks if time slot already booked

4. **Database insertion**
   ```php
   INSERT INTO appointments 
   (patient_id, doctor_id, appointment_date, appointment_time, status, created_at)
   VALUES (5, 1, '2026-02-10', '14:00', 'scheduled', NOW())
   ```

5. **Email notification**
   - Sends confirmation email to patient
   - Sends notification to doctor

6. **Response to frontend**
   ```json
   {
     "success": true,
     "appointment_id": 456,
     "message": "Appointment booked successfully"
   }
   ```

7. **Frontend displays confirmation**
   - Shows success message
   - Redirects to confirmation page
   - Updates calendar view

### 5.2 Chatbot Data Flow

1. **User types message** → "heart pain"

2. **Chatbot.processMessage()**
   - Converts to lowercase: "heart pain"
   - Checks doctor_inquiry keywords (skip - no match)
   - Checks medical_conditions keywords
   - Finds match: "heart_problems"
   - Reads data: specialist="Cardiologist", urgent=true

3. **Calls handleMedicalCondition()**
   - Calls filterDoctorsBySpecialty("Cardiologist")
   - Queries this.doctors array (loaded from /get-doctors.php)
   - Finds: Dr. Saima Akter (Cardiologist)

4. **Builds response**
   - Returns: "This seems like an emergency. Please call our hotline..."
   - Includes doctor card with all details
   - Includes medicines if applicable

5. **Displays to user**
   - Shows response text
   - Renders doctor card
   - Shows "Book appointment" button

---

## 6. Chatbot Engine Details

### 6.1 Keyword Matching Algorithm

```javascript
Step 1: Word Boundary Matching
regex = /\b<keyword>\b/i
Example: "heart" matches "heart pain" but not "sweetheart"

Step 2: Plural Form Matching
regex = /\b<keyword>s\b/i
Example: "doctor" matches "doctors"

Step 3: Fuzzy Matching (for typos)
- Split message into words
- For each word, compare with keyword
- Calculate similarity: (matching_chars / max_length) > 60%
- Example: "pychatrist" fuzzy matches "psychiatrist"

Example execution:
Message: "pychatrist doctor appointment"
1. Check exact: "pychatrist" found in keywords? NO
2. Check plural: "pychatrists" found? NO
3. Check fuzzy:
   - "pychatrist" vs "psychiatrist"
   - Char match: p(✓) y(✗) c(✓) h(✓) a(✓) t(✓) r(✓) i(✓) s(✓) t(✓)
   - 9/12 = 75% > 60% → MATCH ✓
```

### 6.2 Intent Detection Order (CRITICAL)

The order matters! Each is checked sequentially:

```
1. Language detection (Bengali/English)
   ↓
2. Doctor inquiry (FIRST - highest priority)
   ├─ Check specialty-specific keywords first
   ├─ If no match, check all_doctors keywords
   └─ If match: show doctors for that specialty
   ↓
3. Medical conditions
   ├─ Match symptom keywords
   └─ Show specialist recommendation + doctors + medicines
   ↓
4. Medicine inquiry
   ├─ Check medicine names
   └─ Show medicine details + alternatives
   ↓
5. FAQ
   ├─ Check common questions
   └─ Show answers
   ↓
6. Default responses
   ├─ Check greeting keywords
   ├─ Check gratitude keywords
   ├─ Check help keywords
   ├─ Check emergency keywords
   └─ If nothing matches → "I don't understand"
```

### 6.3 Doctor Filtering (Two-Pass System)

```javascript
// Pass 1: Specialty-specific search
for (each specialty: psychiatrist, cardiologist, etc.) {
  if (keyword matches) {
    return filterDoctorsBySpecialty(specialty.name)
  }
}

// Pass 2: General doctor search
if (keyword matches "doctor" or similar) {
  return this.doctors (ALL doctors)
}

// filterDoctorsBySpecialty() logic:
1. Normalize specialty name (lowercase, remove spaces)
2. Search this.doctors array
3. Match by: exact, partial, or fuzzy
4. Sort by rating (highest first)
5. Return array
```

### 6.4 Response Formatting

**Doctor Card HTML Generation**
```javascript
function formatDoctorCard(doctor) {
  - Emoji: 👨‍⚕️
  - Name: Large text, cyan color (#3fe0c5)
  - Specialty: Smaller text, gray
  - Hospital: With 🏥 icon (if available)
  - Flexbox row with: ⭐ Rating, 👥 Patients, 💼 Experience
  - Availability: 🗓️ Days | ⏰ Time
  - CSS: word-break: break-all (handles long names)
  - Auto height (no empty space)
}
```

**Response Types**
1. Text response with plain message
2. Text + doctor cards (for medical conditions)
3. Text + medicine cards (for medicines)
4. Emergency response (with hotline number)
5. Multi-language response (auto-selected)

---

## 7. Security & Performance

### 7.1 Security Measures

**Input Validation**
```php
// Sanitize all inputs
$email = filter_var($_POST['email'], FILTER_SANITIZE_EMAIL);
$name = htmlspecialchars($_POST['name']);

// Use prepared statements to prevent SQL injection
$stmt = $pdo->prepare("SELECT * FROM patients WHERE email = ?");
$stmt->execute([$email]);
```

**Password Security**
```php
// Hash passwords with bcrypt
$hash = password_hash($password, PASSWORD_BCRYPT);

// Verify on login
password_verify($input_password, $stored_hash);
```

**Session Management**
```php
session_start();
$_SESSION['user_id'] = $user['id'];
$_SESSION['user_role'] = $user['role'];
// Session timeout: 30 minutes
```

**CORS Headers**
```php
header('Access-Control-Allow-Origin: http://localhost');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');
```

### 7.2 Performance Optimization

**Database Indexing**
- Primary keys on all tables
- Indexes on: specialty, status, email, appointment_date
- Query optimization: Use WHERE clauses effectively

**Frontend Performance**
- CSS minification
- JavaScript bundling
- Image optimization (removed 451KB base64 images)
- Lazy loading for images
- Cache busting: ?v=timestamp for JSON files

**API Response Optimization**
- Exclude unnecessary fields (image_url)
- Pagination for large datasets
- Gzip compression enabled
- Response time: < 200ms average

**Caching Strategy**
- Browser cache: Static assets (CSS, JS)
- Server cache: JSON files with versioning
- Database query cache via PDO

---

## 8. Data Flow Diagrams

### Appointment Booking Flow
```
Patient → Website → Chatbot
              ↓
         Selects Doctor
              ↓
         Fills Appointment Form
              ↓
         JavaScript Validation
              ↓
    POST /api/appointments.php
              ↓
    Backend Validation
    ├─ Check patient exists
    ├─ Check doctor available
    └─ Check time slot free
              ↓
    INSERT INTO appointments
              ↓
    Send Email to Patient
    Send Notification to Doctor
              ↓
    Return Success Response
              ↓
    Display Confirmation to Patient
```

### Doctor Search Flow (Chatbot)
```
User Message: "I need a psychiatrist"
              ↓
    chatbot.processMessage()
              ↓
    Check doctor_inquiry.psychiatrist keywords
              ↓
    Match found: specialty="Psychiatrist"
              ↓
    handleDoctorInquiry("psychiatrist")
              ↓
    filterDoctorsBySpecialty("Psychiatrist")
              ↓
    Search this.doctors array
              ↓
    Found: Dr. Md. Abdur Rahman
              ↓
    formatDoctorCard(doctor)
              ↓
    Display: Response + Doctor Card
              ↓
    User can click "Book Appointment"
```

---

## Conclusion

ASTAMIKA is a comprehensive, production-ready Hospital Management System with:
- Modern responsive frontend (HTML5, CSS3, vanilla JavaScript)
- Robust PHP REST API backend with proper validation
- Well-structured MySQL database with 15+ tables
- Intelligent multi-language, typo-tolerant chatbot
- Complete patient-to-billing workflow
- Enterprise-grade security practices

---

**Document Version**: 1.0
**Last Updated**: January 31, 2026
**Status**: Complete ✅
