# Code Examples: Main vs UI-Redesign

## 1. Component Examples

### New: HospitalizationForm Component (986 lines)
```typescript
// This component doesn't exist in your version
// It's a comprehensive form for managing hospitalization records

export const HospitalizationForm: React.FC<Props> = ({ patientId, onSave }) => {
  const [formData, setFormData] = useState({
    admissionDate: new Date(),
    dischargeDate: null,
    reason: '',
    status: 'admitted' as const,
    notes: '',
    department: '',
    doctorId: '',
    roomNumber: '',
    bedNumber: '',
  });

  const handleSubmit = async () => {
    // Comprehensive validation
    // Multi-step form with wizard
    // Medical field validation
    // Insurance data handling
    // Discharge summary generation
  };

  return (
    <form className="max-w-4xl mx-auto p-6">
      {/* Multi-step hospitalization form */}
      {/* Step 1: Admission Details */}
      {/* Step 2: Medical Information */}
      {/* Step 3: Room Assignment */}
      {/* Step 4: Discharge Details (if applicable) */}
      {/* Step 5: Summary & Confirmation */}
    </form>
  );
};
```

### New: SmartRdvModal (393 lines)
```typescript
// AI-powered appointment booking - doesn't exist in current version
export const SmartRdvModal: React.FC<Props> = ({ patientId, onBooking }) => {
  const [suggestions, setSuggestions] = useState<SuggestionType[]>([]);
  
  const getAISuggestions = async () => {
    // Calls Python AI service
    const response = await api.post('/ai/analyze', {
      patientHistory: patient.medicalHistory,
      urgency: patient.condition,
      doctorAvailability: onCallSchedules,
    });
    // Returns smart recommendations based on:
    // - Patient medical history
    // - Doctor specialization
    // - Available slots
    // - Patient preferences
  };

  return (
    <Modal>
      <div className="space-y-4">
        <h2 className="text-xl font-bold">AI Smart Appointment Suggestions</h2>
        {suggestions.map(suggestion => (
          <SmartSuggestionCard
            slot={suggestion.slot}
            doctor={suggestion.doctor}
            reason={suggestion.reason}
            confidence={suggestion.confidence}
          />
        ))}
      </div>
    </Modal>
  );
};
```

### New: MedicalAIAnalysis Component (353 lines)
```typescript
// Medical data analysis using Python AI service
export const MedicalAIAnalysis: React.FC<Props> = ({ patientId }) => {
  const [analysis, setAnalysis] = useState<AnalysisResult[]>([]);

  const analyzePatientData = async () => {
    // Sends patient data to Python AI service
    const result = await api.post('/ai/analyze', {
      patientId,
      documents: patient.documents,
      consultations: patient.consultations,
      prescriptions: patient.prescriptions,
    });

    // Returns:
    // - Key medical insights
    // - Pattern detection
    // - Risk assessment
    // - Recommendations
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <AnalysisSection title="Key Insights">
        {analysis.insights.map(insight => (
          <InsightCard key={insight.id} data={insight} />
        ))}
      </AnalysisSection>

      <AnalysisSection title="Risk Assessment">
        {analysis.risks.map(risk => (
          <RiskCard key={risk.id} level={risk.level} description={risk.desc} />
        ))}
      </AnalysisSection>
    </div>
  );
};
```

### Enhanced: Header Component (+189 lines)
```typescript
// Before: Basic header with simple navigation
export const Header: React.FC = () => {
  return (
    <header className="bg-blue-600 text-white p-4">
      <nav className="flex justify-between">
        <div>Hospital System</div>
        <Menu />
      </nav>
    </header>
  );
};

// After: Enhanced header with multiple features
export const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo with new branding */}
          <Logo />
          
          {/* Enhanced search bar */}
          <SearchBar searchPatients={true} searchAppointments={true} />
          
          {/* Smart notifications */}
          <NotificationCenter
            pendingApprovals={approvals}
            upcomingAppointments={appointments}
            urgentCases={urgentCases}
          />
          
          {/* Quick actions */}
          <QuickActions />
          
          {/* User menu with enhanced options */}
          <UserMenu />
        </div>
      </div>
    </header>
  );
};
```

### Enhanced: Sidebar Component (+250 lines)
```typescript
// Before: Basic sidebar with simple menu items
export const Sidebar: React.FC = () => {
  return (
    <aside className="bg-gray-800 text-white w-64">
      <nav className="space-y-2">
        <NavItem href="/dashboard" label="Dashboard" />
        <NavItem href="/patients" label="Patients" />
        <NavItem href="/appointments" label="Appointments" />
      </nav>
    </aside>
  );
};

// After: Enhanced sidebar with categories and notifications
export const Sidebar: React.FC = () => {
  return (
    <aside className="bg-gray-900 text-white w-72 border-r border-gray-700">
      <div className="p-4">
        {/* Enhanced branding */}
        <BrandLogo />
      </div>

      <nav className="space-y-2 px-4">
        {/* Main navigation */}
        <NavSection title="MAIN">
          <NavItem 
            href="/dashboard" 
            label="Dashboard" 
            icon={<DashboardIcon />}
            badge={newNotifications.count}
          />
          <NavItem 
            href="/patients" 
            label="Patients" 
            icon={<PatientIcon />} 
          />
          <NavItem 
            href="/appointments" 
            label="Appointments" 
            icon={<CalendarIcon />}
            badge={pendingAppointments.count}
          />
        </NavSection>

        {/* NEW: Medical Features */}
        <NavSection title="MEDICAL">
          <NavItem 
            href="/hospitalizations" 
            label="Hospitalizations" 
            icon={<HospitalIcon />}
            badge={activeHospitalizations.count}
          />
          <NavItem 
            href="/consultations" 
            label="Consultations" 
            icon={<ConsultationIcon />} 
          />
          <NavItem 
            href="/prescriptions" 
            label="Prescriptions" 
            icon={<MedicineIcon />}
            badge={pendingPrescriptions.count}
          />
        </NavSection>

        {/* NEW: Schedule Management */}
        <NavSection title="SCHEDULING">
          <NavItem 
            href="/oncall-schedule" 
            label="On-Call Schedule" 
            icon={<ClockIcon />}
          />
          <NavItem 
            href="/smart-appointments" 
            label="Smart Booking" 
            icon={<AIIcon />}
          />
        </NavSection>

        {/* NEW: AI Features */}
        <NavSection title="AI FEATURES">
          <NavItem 
            href="/medical-analysis" 
            label="Medical Analysis" 
            icon={<AnalysisIcon />}
          />
          <NavItem 
            href="/ai-insights" 
            label="AI Insights" 
            icon={<BrainIcon />}
          />
        </NavSection>

        {/* Administration */}
        <NavSection title="ADMINISTRATION">
          <NavItem 
            href="/users" 
            label="User Management" 
            icon={<UsersIcon />} 
          />
          <NavItem 
            href="/audit-logs" 
            label="Audit Logs" 
            icon={<LogIcon />} 
          />
        </NavSection>
      </nav>

      {/* User profile section at bottom */}
      <UserProfileSection />
    </aside>
  );
};
```

## 2. Backend API Endpoints

### Current (main)
```typescript
// backend/src/services/api.ts

const api = axios.create({
  baseURL: process.env.API_URL,
});

export const patientAPI = {
  getAll: () => api.get('/patients'),
  getById: (id: string) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients', data),
  update: (id: string, data) => api.put(`/patients/${id}`, data),
};

export const rdvAPI = {
  getAll: () => api.get('/rdv'),
  getById: (id: string) => api.get(`/rdv/${id}`),
  create: (data) => api.post('/rdv', data),
  cancel: (id: string) => api.delete(`/rdv/${id}`),
};

export const ordonnanceAPI = {
  getAll: () => api.get('/ordonnances'),
  create: (data) => api.post('/ordonnances', data),
};
```

### Enhanced (ui-redesign)
```typescript
// frontend/src/services/api.ts

const api = axios.create({
  baseURL: process.env.API_URL,
});

// NEW: Hospitalization endpoints
export const hospitalizationAPI = {
  getAll: () => api.get('/hospitalizations'),
  getById: (id: string) => api.get(`/hospitalizations/${id}`),
  create: (data) => api.post('/hospitalizations', data),
  update: (id: string, data) => api.put(`/hospitalizations/${id}`, data),
  discharge: (id: string, data) => api.post(`/hospitalizations/${id}/discharge`, data),
  list: (filters) => api.get('/hospitalizations', { params: filters }),
};

// Enhanced RDV with smart suggestions
export const rdvAPI = {
  getAll: () => api.get('/rdv'),
  getById: (id: string) => api.get(`/rdv/${id}`),
  create: (data) => api.post('/rdv', data),
  cancel: (id: string) => api.delete(`/rdv/${id}`),
  
  // NEW: Smart appointment suggestions
  getSmartSuggestions: (patientId: string) => 
    api.post('/rdv/smart-suggestions', { patientId }),
  bookSmart: (suggestionId: string) => 
    api.post('/rdv/smart-book', { suggestionId }),
};

// NEW: On-call schedule endpoints
export const onCallAPI = {
  getSchedule: (doctorId?: string) => 
    api.get('/oncall/schedule', { params: { doctorId } }),
  createSchedule: (data) => 
    api.post('/oncall/schedule', data),
  updateSchedule: (id: string, data) => 
    api.put(`/oncall/schedule/${id}`, data),
  getAvailableDoctors: (date: string) => 
    api.get('/oncall/available', { params: { date } }),
};

// NEW: AI analysis endpoints
export const aiAPI = {
  analyzeMedicalData: (data) => 
    api.post('/ai/analyze', data),
  getMedicalInsights: (patientId: string) => 
    api.get(`/ai/insights/${patientId}`),
  generateReport: (patientId: string) => 
    api.post(`/ai/report/${patientId}`),
  getAnalysisHistory: (patientId: string) => 
    api.get(`/ai/history/${patientId}`),
};

// Original endpoints (unchanged)
export const patientAPI = { /* ... */ };
export const ordonnanceAPI = { /* ... */ };
```

## 3. TypeScript Types

### Current (main)
```typescript
// backend/src/types/index.ts

interface Patient {
  _id: string;
  name: string;
  email: string;
  phone: string;
  medicalHistory?: string;
  documents?: MedicalDocument[];
}

interface RendezVous {
  _id: string;
  patientId: string;
  doctorId: string;
  date: Date;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
}

interface Ordonnance {
  _id: string;
  patientId: string;
  medications: string[];
  startDate: Date;
  endDate?: Date;
}
```

### Enhanced (ui-redesign) - with NEW types
```typescript
// frontend/src/types/index.ts

interface Patient {
  _id: string;
  name: string;
  email: string;
  phone: string;
  medicalHistory?: string;
  documents?: MedicalDocument[];
  // NEW: Hospitalization tracking
  currentHospitalization?: string; // hospitalization ID
  hospitalizations?: Hospitalization[];
}

// ORIGINAL (unchanged)
interface RendezVous {
  _id: string;
  patientId: string;
  doctorId: string;
  date: Date;
  time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  // ENHANCED
  type?: 'consultation' | 'follow-up' | 'emergency' | 'routine';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

// NEW: Hospitalization type
interface Hospitalization {
  _id: string;
  patientId: string;
  admissionDate: Date;
  dischargeDate?: Date;
  reason: string;
  status: 'admitted' | 'discharged' | 'pending' | 'transferred';
  department: string;
  doctorId: string;
  roomNumber: string;
  bedNumber: string;
  insurance?: InsuranceInfo;
  notes: string;
  medicalHistory?: MedicalHistory;
  discharge?: DischargeInfo;
  createdAt: Date;
  updatedAt: Date;
}

// NEW: On-call schedule type
interface OnCallSchedule {
  _id: string;
  doctorId: string;
  date: Date;
  startTime: string;
  endTime: string;
  status: 'active' | 'inactive' | 'pending';
  location?: string;
  specialization?: string;
  contactNumber: string;
  notes?: string;
}

// NEW: AI Analysis Result
interface AIAnalysisResult {
  _id: string;
  patientId: string;
  type: 'medical' | 'risk_assessment' | 'insights' | 'prediction';
  content: string;
  findings: string[];
  recommendations: string[];
  confidence: number; // 0-100
  models_used: string[]; // Which AI models were used
  timestamp: Date;
  metadata: {
    documentsAnalyzed: number;
    consultationsReviewed: number;
    timeProcessed: number; // milliseconds
  };
}

// NEW: Smart RDV Suggestion
interface SmartRDVSuggestion {
  id: string;
  patientId: string;
  suggestedDateTime: Date;
  doctorId: string;
  doctor: {
    name: string;
    specialization: string;
    rating: number;
  };
  confidence: number;
  reason: string;
  alternatives: SmartRDVSuggestion[];
  aiScoreBreakdown: {
    patientHistory: number;
    doctorAvailability: number;
    departmentUrgency: number;
    patientPreference: number;
  };
}
```

## 4. Database Models

### Current (main)
```typescript
// backend/src/models/RendezVous.ts
const RdvSchema = new mongoose.Schema({
  patientId: mongoose.Schema.Types.ObjectId,
  doctorId: mongoose.Schema.Types.ObjectId,
  date: Date,
  time: String,
  status: String,
  notes: String,
});

export const RendezVous = mongoose.model('RendezVous', RdvSchema);
```

### Enhanced (ui-redesign) - NEW Models
```typescript
// backend/src/models/Hospitalization.ts
const HospitalizationSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
  },
  admissionDate: {
    type: Date,
    required: true,
  },
  dischargeDate: Date,
  reason: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['admitted', 'discharged', 'pending', 'transferred'],
    default: 'pending',
  },
  department: String,
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  roomNumber: String,
  bedNumber: String,
  insurance: {
    provider: String,
    policyNumber: String,
    coveragePercentage: Number,
  },
  notes: String,
  medicalHistory: [String],
  discharge: {
    date: Date,
    summary: String,
    followUpInstructions: String,
    medications: [String],
  },
}, { timestamps: true });

export const Hospitalization = mongoose.model('Hospitalization', HospitalizationSchema);

// backend/src/models/OnCallSchedule.ts
const OnCallScheduleSchema = new mongoose.Schema({
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  startTime: {
    type: String, // "09:00"
    required: true,
  },
  endTime: {
    type: String, // "17:00"
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending'],
    default: 'pending',
  },
  location: String,
  specialization: String,
  contactNumber: String,
  notes: String,
}, { timestamps: true });

export const OnCallSchedule = mongoose.model('OnCallSchedule', OnCallScheduleSchema);
```

## 5. Service Layer

### Current (main)
```typescript
// backend/src/services/appointmentService.ts (doesn't exist)
// Appointments are scattered across rdvController
```

### Enhanced (ui-redesign)
```typescript
// backend/src/services/appointmentService.ts (NEW - 334 lines)
export class AppointmentService {
  // Centralized appointment logic

  async getSmartSuggestions(patientId: string) {
    // 1. Get patient medical profile
    const patient = await Patient.findById(patientId);
    
    // 2. Analyze medical history
    const analysis = await this.analyzePatientNeeds(patient);
    
    // 3. Get available doctors matching specialization
    const doctors = await this.getMatchingDoctors(analysis.neededSpecialization);
    
    // 4. Get available time slots
    const slots = await this.getAvailableSlots(doctors);
    
    // 5. Score and rank suggestions
    const suggestions = await this.rankSuggestions(patient, doctors, slots, analysis);
    
    return suggestions;
  }

  async bookSmartAppointment(suggestionId: string) {
    // Confirm and book the suggested appointment
    // Send notifications
    // Update doctor's schedule
    // Log in audit trail
  }

  async detectConflicts(appointmentData) {
    // Conflict detection logic
  }

  async optimizeScheduling(doctor, day) {
    // Schedule optimization using algorithms
  }
}
```

## 6. CSS/Styling

### Current (main) - Basic
```css
/* index.css - ~200 lines */
body {
  font-family: Arial, sans-serif;
  background-color: #f5f5f5;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  background-color: #1e40af;
  color: white;
  padding: 1rem;
}
```

### Enhanced (ui-redesign) - Modern Design System (+523 lines)
```css
/* index.css - ~523 lines */
:root {
  --primary: #1e40af;
  --primary-dark: #1e3a8a;
  --secondary: #06b6d4;
  --success: #10b981;
  --danger: #ef4444;
  --warning: #f59e0b;
  --info: #3b82f6;
  
  --text-primary: #1f2937;
  --text-secondary: #6b7280;
  --bg-primary: #ffffff;
  --bg-secondary: #f9fafb;
  --border-color: #e5e7eb;
  
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  
  --rounded-sm: 0.25rem;
  --rounded-md: 0.375rem;
  --rounded-lg: 0.5rem;
  --rounded-xl: 0.75rem;
  
  --transition: all 0.3s ease;
}

/* Dark mode support */
@media (prefers-color-scheme: dark) {
  :root {
    --text-primary: #f3f4f6;
    --text-secondary: #d1d5db;
    --bg-primary: #1f2937;
    --bg-secondary: #111827;
    --border-color: #374151;
  }
}

/* Component-specific styles */
.card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--rounded-lg);
  padding: 1.5rem;
  box-shadow: var(--shadow-sm);
  transition: var(--transition);
}

.card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}

.button {
  /* Enhanced button styles */
  --button-padding: 0.75rem 1.5rem;
  --button-font-size: 0.875rem;
  /* ... */
}

.button-primary {
  background: var(--primary);
  color: white;
  /* Enhanced styling */
}

/* Animations */
@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Responsive utilities */
@media (min-width: 768px) {
  .md\:grid-cols-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
```

## Summary

The ui-redesign branch includes:

✅ **150+ files** with changes
✅ **40+ new/enhanced components**
✅ **3 new major models** (Hospitalization, OnCallSchedule + AI)
✅ **3 new controllers** for new features
✅ **AI service** (Python microservice)
✅ **Modern design system** with dark mode
✅ **Smart features** (AI appointments, medical analysis)
✅ **Extended API** with 15+ new endpoints
✅ **Enhanced TypeScript** types for new features
✅ **Professional styling** with design tokens
