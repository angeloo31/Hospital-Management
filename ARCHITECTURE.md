# Architecture et Conception du Système

Ce document présente l'architecture des données, le diagramme de classes UML et le diagramme de séquence du système de gestion hospitalière.

---

## 1. Schéma de la Base de Données (Modèle Entité-Association)

Le système utilise MongoDB avec Mongoose. Voici le diagramme Entité-Association représentant les relations entre les collections principales :

```mermaid
erDiagram
    User ||--o{ RendezVous : "medecin / createdBy"
    User ||--o{ Consultation : "medecin / createdBy"
    User ||--o{ Patient : "createdBy"
    
    Patient ||--o{ RendezVous : "a"
    Patient ||--|| DossierMedical : "possède"
    Patient ||--o{ Consultation : "a"
    Patient ||--o{ Ordonnance : "reçoit"

    RendezVous ||--o| Consultation : "aboutit à"
    
    Consultation }|--|| DossierMedical : "ajoutée au"
    Consultation ||--o{ Ordonnance : "génère"
    Consultation ||--o{ AnalyseRequest : "demande"
    
    Service ||--o{ RendezVous : "accueille"
    Service ||--o{ User : "affecté à"

    User {
        String _id PK
        String email
        String password
        String firstName
        String lastName
        String role
        Boolean isActive
    }

    Patient {
        String _id PK
        String dossierNumber
        String firstName
        String lastName
        Date birthDate
        String gender
        String phone
    }

    RendezVous {
        String _id PK
        String patient FK
        String medecin FK
        Date dateTime
        Number duration
        String status
        String motif
    }

    Consultation {
        String _id PK
        String rendezvous FK
        String patient FK
        String medecin FK
        String dossierMedical FK
        String diagnosticPrincipal
        String examenClinique
        String conclusion
    }

    Ordonnance {
        String _id PK
        String consultation FK
        String patient FK
        String medecin FK
        Array medications
        Date date
    }
```

---

## 2. Diagramme de Classes UML (Backend Models)

Ce diagramme UML met en évidence l'héritage (Discriminators Mongoose) utilisé pour la gestion des rôles des utilisateurs ainsi que les associations entre les classes principales.

```mermaid
classDiagram
    class User {
        +String _id
        +String email
        +String password
        +String firstName
        +String lastName
        +Role role
        +String phone
        +Boolean isActive
        +Date createdAt
        +Date updatedAt
        +getFullName() String
    }

    class Medecin {
        +Grade grade
        +String specialite
        +String numeroOrdre
        +String service
    }

    class Secretaire {
        +String codePoste
        +String service
    }

    class Infirmier {
        +String matricule
    }

    User <|-- Medecin : inherits
    User <|-- Secretaire : inherits
    User <|-- Infirmier : inherits

    class Patient {
        +String _id
        +String dossierNumber
        +String firstName
        +String lastName
        +Date birthDate
        +String phone
        +String gender
    }

    class RendezVous {
        +String _id
        +RdvStatus status
        +Date dateTime
        +Number duration
        +String motif
    }

    class Consultation {
        +String _id
        +Date dateConsultation
        +String diagnosticPrincipal
        +String examenClinique
        +String conclusion
    }

    class Ordonnance {
        +String _id
        +Array medications
        +Date date
        +String notes
    }

    class DossierMedical {
        +String _id
        +Date dateOuverture
        +StatutDossier statut
    }

    Medecin "1" -- "*" RendezVous : medecin
    Patient "1" -- "*" RendezVous : patient
    Patient "1" -- "1" DossierMedical : possède
    RendezVous "1" -- "0..1" Consultation : génère
    Consultation "1" -- "*" Ordonnance : inclut
    Patient "1" -- "*" Consultation : a
    Consultation "*" -- "1" DossierMedical : ajoutée au
```

---

## 3. Diagramme de Séquence : Cycle de Vie d'une Consultation

Ce diagramme décrit le flux de travail nominal : de la planification d'un rendez-vous par la secrétaire jusqu'à la prescription générée par le médecin.

```mermaid
sequenceDiagram
    actor Patient
    actor Secretaire
    actor Medecin
    participant API
    participant BaseDeDonnees

    %% Phase 1: Planification
    Patient->>Secretaire: Demande de rendez-vous
    Secretaire->>API: POST /api/rdv (Création du RDV)
    API->>BaseDeDonnees: Insert RendezVous (status: PLANIFIE)
    BaseDeDonnees-->>API: RDV Créé
    API-->>Secretaire: 201 Created
    Secretaire-->>Patient: Confirmation de la date et heure

    %% Phase 2: Arrivée et Accueil
    Patient->>Secretaire: Arrivée à l'hôpital
    Secretaire->>API: PATCH /api/rdv/:id (status: EN_COURS)
    API->>BaseDeDonnees: Update RendezVous
    API-->>Secretaire: 200 OK

    %% Phase 3: Consultation Médicale
    Medecin->>Patient: Appelle le patient
    Patient->>Medecin: Décrit les symptômes
    Medecin->>API: POST /api/consultations (Nouvelle Consultation)
    API->>BaseDeDonnees: Insert Consultation (lié au RDV et Patient)
    API->>BaseDeDonnees: Update RendezVous (status: TERMINE)
    BaseDeDonnees-->>API: Consultation Créée
    API-->>Medecin: 201 Created

    %% Phase 4: Ordonnance
    opt Si médicaments nécessaires
        Medecin->>API: POST /api/ordonnances
        API->>BaseDeDonnees: Insert Ordonnance
        BaseDeDonnees-->>API: Ordonnance Créée
        API-->>Medecin: 201 Created
        Medecin->>API: GET /api/ordonnances/:id/pdf
        API-->>Medecin: Fichier PDF (Impression)
        Medecin-->>Patient: Remet l'ordonnance imprimée
    end
```
