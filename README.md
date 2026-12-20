# WarmConnect

### Weather-Aware, Self-Healing Winter Relief Platform

WarmConnect connects donors, NGOs and volunteers to
coordinate the timely distribution of winter essentials
to vulnerable communities.

## Problem Statement

Traditional donation platforms focus primarily on collecting
and listing donations. They often fail to consider weather
severity, shelter shortages, delivery deadlines and failed
volunteer assignments.

WarmConnect addresses these challenges through weather-aware
prioritization, intelligent inventory allocation, automatic
task recovery and verified delivery tracking.

## Key Features

### 1. Weather-Aware Priority Scoring

Uses overnight temperature forecasts from Open-Meteo
to prioritize relief requests based on:

- Cold weather severity
- Remaining shortage
- NGO-reported urgency

Priority Score =
50 × Cold Severity +
30 × Shortage Ratio +
20 × Urgency Weight

### 2. Intelligent Donation Matching

Matches available donations with shelter requirements
using category, city, available quantity, pickup windows
and delivery deadlines.

Supports partial fulfillment and prevents duplicate
inventory reservation through DynamoDB transactions.

### 3. Self-Healing Relief Coordination

A background recovery scheduler checks for expired
delivery assignments.

When an eligible task expires, the system:

- Marks the expired task.
- Releases reserved donor inventory.
- Releases the NGO request reservation.
- Attempts to find a replacement donation.
- Creates replacement delivery tasks when possible.

### 4. Verified Proof of Delivery

NGOs generate a four-digit delivery verification code.

Only the assigned volunteer can verify the corresponding
delivery using a valid code.

Unverified deliveries are not counted as completed impact.

### 5. Role-Based Access

- Donor: Create and manage personal donations.
- NGO: Create requests, generate relief plans and verify deliveries.
- Volunteer: Accept, collect and complete delivery tasks.
- Public visitor: View aggregate community impact.

### 6. Community Impact Analytics

Tracks:

- Total donations
- Items offered and delivered
- Request fulfillment rate
- Verified deliveries
- On-time delivery rate
- High-priority relief performance
- Automatic task recovery

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, AWS Lambda |
| API | Amazon API Gateway |
| Database | Amazon DynamoDB |
| Infrastructure | AWS SAM |
| Local environment | Docker, WSL2, DynamoDB Local |
| Weather service | Open-Meteo |
| Authentication | Password hashing and session tokens |
| Automation | Node.js Recovery Scheduler |

## System Architecture

```mermaid
flowchart TD
    A[Donor] --> D[React Frontend]
    B[NGO] --> D
    C[Volunteer] --> D

    D --> E[API Gateway - SAM Local]

    E --> F[Authentication Lambda]
    E --> G[Donation and Request Lambdas]
    E --> H[Matching Lambda]
    E --> I[Task and Delivery Lambdas]
    E --> J[Impact Lambda]

    H --> K[Open-Meteo Weather Service]

    F --> L[(DynamoDB Local)]
    G --> L
    H --> L
    I --> L
    J --> L

    M[Recovery Scheduler] --> N[Recovery Lambda]
    N --> L
    N --> H
```

## Database Tables

| Table | Purpose |
|---|---|
| WarmConnectUsers | User accounts and sessions |
| WarmConnectDonations | Donation inventory |
| WarmConnectRequests | NGO relief requirements |
| WarmConnectTasks | Volunteer assignments and delivery records |
| WarmConnectWeather | Cached weather forecasts |

## Project Structure

```text
WarmConnect/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── handlers/
│   │   └── utils/
│   ├── recovery-scheduler.js
│   ├── template.yaml
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
├── .gitignore
└── README.md
```

## Running Locally

### Prerequisites

- Node.js and npm
- Docker Desktop
- AWS SAM CLI
- AWS CLI
- WSL2 on Windows

### Backend

Start DynamoDB Local on port 8000, create the five
required tables and connect the container to the
warmconnect-net Docker network.

Install dependencies:

```bash
cd backend
npm install
```

Configure a private recovery token in
recovery-env.local.json using the following structure:

```json
{
  "RepairFunction": {
    "RECOVERY_TOKEN": "<your-random-64-character-hex-token>"
  }
}
```

Never commit this configuration file.

Start the local backend:

```bash
sam local start-api --template template.yaml --docker-network warmconnect-net --parameter-overrides ParameterKey=DynamoEndpoint,ParameterValue=http://warmconnect-dynamodb:8000 --skip-pull-image --warm-containers EAGER --env-vars recovery-env.local.json
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### Recovery Scheduler

In a separate terminal:

```bash
cd backend
node recovery-scheduler.js
```

## Security

- Password hashing
- Expiring authentication sessions
- Role-based API authorization
- Resource ownership checks
- Conditional DynamoDB transactions
- Delivery code expiration and attempt limits
- Private scheduler authentication
- Environment secrets excluded from Git

## Current Deployment Status

WarmConnect is a functional prototype running locally
with AWS SAM, Lambda emulation and DynamoDB Local.

Cloud deployment using AWS-managed services is planned.

## Future Enhancements

- AWS cloud deployment
- Amazon EventBridge Scheduler integration
- Amazon Cognito authentication
- Email and NGO identity verification
- Notification services
- Expanded geographic coverage

## Vision

WarmConnect transforms winter donation management
from passive collection into proactive, weather-aware
and accountable relief coordination.

Every donation should reach the right people at
the right time.