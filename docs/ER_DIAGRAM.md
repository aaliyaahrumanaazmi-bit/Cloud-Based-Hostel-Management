# Database Entity-Relationship (ER) Diagram

Owner: **Member 4 (Database + Payments + Mess)**

```mermaid
erDiagram
    User ||--o| StudentProfile : "has profile (when STUDENT)"
    User ||--o{ Complaint : "assigned to staff"
    User ||--o{ AttendanceLog : "scanned by staff"
    User ||--o{ MessWastage : "recorded by mess staff"
    User ||--o{ ActivityLog : "performs action"

    Block ||--o{ Room : "contains"
    Room ||--o{ RoomAllocation : "hosts"
    StudentProfile ||--o{ RoomAllocation : "assigned to"

    StudentProfile ||--o{ FeeRecord : "owes / pays"
    StudentProfile ||--o{ Complaint : "raises"
    StudentProfile ||--o{ AttendanceLog : "logs entry/exit"
    StudentProfile ||--o{ MessOptIn : "opts in or out"
    StudentProfile ||--o{ MessFeedback : "rates meal"

    MessMenu ||--o{ MessOptIn : "has opt-ins"
    MessMenu ||--o{ MessFeedback : "receives ratings"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        enum role "ADMIN | WARDEN | STUDENT | MESS_STAFF"
        string phone
        boolean isActive
    }

    StudentProfile {
        string id PK
        string userId FK
        string rollNumber UK
        string branch
        int year
        enum gender
        string guardianEmail
        string guardianPhone
        enum sleepSchedule "EARLY_BIRD | NIGHT_OWL | FLEXIBLE"
        enum studyHabit "QUIET | GROUP_STUDY | MUSIC_OK"
        int cleanlinessLevel
        string qrToken UK
    }

    Block {
        string id PK
        string name UK
        enum genderType
        int totalFloors
        string wardenName
    }

    Room {
        string id PK
        string blockId FK
        string roomNumber
        int floor
        int capacity
        int currentOccupancy
        string roomType
        float monthlyRent
        boolean isAvailable
    }

    RoomAllocation {
        string id PK
        string studentId FK
        string roomId FK
        datetime allocatedAt
        datetime vacatedAt
        boolean isActive
        float matchScore
    }

    FeeRecord {
        string id PK
        string studentId FK
        string semester
        float amount
        datetime dueDate
        enum status "PENDING | PAID | OVERDUE"
        string razorpayOrderId
        string razorpayPaymentId
        string receiptNumber UK
        datetime paidAt
    }

    Complaint {
        string id PK
        string studentId FK
        string assignedToId FK
        string title
        enum category
        enum status "RAISED | ASSIGNED | IN_PROGRESS | RESOLVED | ESCALATED"
        string photoUrl
        datetime slaDeadline
        datetime escalatedAt
        datetime resolvedAt
    }

    AttendanceLog {
        string id PK
        string studentId FK
        string scannedById FK
        enum direction "ENTRY | EXIT"
        datetime timestamp
        boolean isLate
        boolean parentNotified
    }

    MessMenu {
        string id PK
        date date
        string dayOfWeek
        enum mealType "BREAKFAST | LUNCH | SNACKS | DINNER"
        string items
        int calories
    }

    MessOptIn {
        string id PK
        string studentId FK
        string menuId FK
        boolean optedIn
    }

    MessFeedback {
        string id PK
        string studentId FK
        string menuId FK
        int rating
        string comment
    }

    MessWastage {
        string id PK
        date date
        enum mealType
        float preparedKg
        float wastedKg
        string recordedById FK
    }
```

## Key Design Decisions
- **Role separation:** `User` stores authentication and RBAC role (`ADMIN`, `WARDEN`, `STUDENT`, `MESS_STAFF`), while `StudentProfile` extends student-specific attributes (compatibility preferences, guardian contacts, QR gate pass token).
- **Historical room allocation:** `RoomAllocation` tracks `isActive` and `vacatedAt` so room transfer history is preserved while maintaining quick active-room lookups.
- **48-hour SLA tracking:** `Complaint.slaDeadline` is computed at creation (`createdAt + 48h`), allowing background escalation checks and live UI countdown timers.
- **Unique daily meal constraints:** `MessMenu` and `MessWastage` enforce `@@unique([date, mealType])`, preventing duplicate entries per meal per day.
