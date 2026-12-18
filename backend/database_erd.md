# ServiceSync Physical Database Schema (ERD)

This diagram is auto-generated directly from the SQLAlchemy models.

```mermaid
erDiagram
    USERS {
        INTEGER id PK
        VARCHAR name
        VARCHAR email
        VARCHAR phone
        VARCHAR password
        VARCHAR role
        VARCHAR expo_push_token
    }
    VEHICLES {
        INTEGER id PK
        INTEGER user_id FK
        VARCHAR make
        VARCHAR model
        INTEGER year
        VARCHAR license_plate
        VARCHAR image_url
    }
    BOOKINGS {
        INTEGER id PK
        INTEGER user_id FK
        INTEGER vehicle_id FK
        INTEGER mechanic_id FK
        VARCHAR service_type
        DATETIME date
        VARCHAR status
        VARCHAR current_stage
        TEXT notes
    }
    TRACKING {
        INTEGER id PK
        INTEGER booking_id FK
        VARCHAR status
        TEXT description
        DATETIME timestamp
    }
    LIVE_LOCATIONS {
        INTEGER id PK
        INTEGER booking_id FK
        FLOAT latitude
        FLOAT longitude
        DATETIME timestamp
    }
    PAYMENTS {
        INTEGER id PK
        INTEGER booking_id FK
        FLOAT amount
        VARCHAR status
        VARCHAR payment_method
        VARCHAR transaction_id
    }
    REVIEWS {
        INTEGER id PK
        INTEGER user_id FK
        INTEGER booking_id FK
        INTEGER rating
        TEXT comment
    }
    NOTIFICATIONS {
        INTEGER id PK
        INTEGER user_id FK
        VARCHAR message
        BOOLEAN is_read
        DATETIME created_at
    }
    CHAT_MESSAGES {
        INTEGER id PK
        INTEGER sender_id FK
        INTEGER receiver_id FK
        INTEGER booking_id FK
        TEXT message
        DATETIME timestamp
    }
    SERVICE_CENTERS {
        INTEGER id PK
        VARCHAR name
        TEXT address
        FLOAT latitude
        FLOAT longitude
        VARCHAR phone
        VARCHAR image_url
        FLOAT rating
        INTEGER rating_count
        DATETIME created_at
    }
    APPROVALS {
        INTEGER id PK
        INTEGER booking_id FK
        INTEGER mechanic_id FK
        VARCHAR title
        TEXT description
        FLOAT cost
        VARCHAR photo_url
        VARCHAR status
        DATETIME created_at
    }
    PARTS_USED {
        INTEGER id PK
        INTEGER booking_id FK
        VARCHAR name
        INTEGER quantity
        FLOAT price_per_unit
        FLOAT total_price
        DATETIME added_at
    }
    INVOICES {
        INTEGER id PK
        INTEGER booking_id FK
        FLOAT total_labor
        FLOAT total_parts
        FLOAT tax
        FLOAT grand_total
        VARCHAR status
        DATETIME created_at
    }
    USERS ||--o{ VEHICLES : has
    USERS ||--o{ BOOKINGS : has
    VEHICLES ||--o{ BOOKINGS : has
    USERS ||--o{ BOOKINGS : has
    BOOKINGS ||--o{ TRACKING : has
    BOOKINGS ||--o{ LIVE_LOCATIONS : has
    BOOKINGS ||--o{ PAYMENTS : has
    USERS ||--o{ REVIEWS : has
    BOOKINGS ||--o{ REVIEWS : has
    USERS ||--o{ NOTIFICATIONS : has
    USERS ||--o{ CHAT_MESSAGES : has
    BOOKINGS ||--o{ CHAT_MESSAGES : has
    USERS ||--o{ CHAT_MESSAGES : has
    BOOKINGS ||--o{ APPROVALS : has
    USERS ||--o{ APPROVALS : has
    BOOKINGS ||--o{ PARTS_USED : has
    BOOKINGS ||--o{ INVOICES : has
```