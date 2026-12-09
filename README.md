# WWEC Construction Fund Management System

### World Wide Engineering & Constructions (Pvt) Ltd

**Building Smarter. Building Stronger. Building the Future.**

A centralized web-based construction project and fund management platform designed to manage customers, construction projects, payment milestones and project progress.

---

## 🌐 Official Website & Portal Access

The WWEC Construction Fund Management System is connected to the official company website.

**Official Company Website:** https://wwconstruct.lk

Customers and company staff can access the Construction Portal directly through the official website.

### How to Access the Construction Portal

1. Visit [wwconstruct.lk](https://wwconstruct.lk).
2. Click the **Portal** button on the company website.
3. The WWEC Construction Portal login page will open.
4. Select the appropriate account type:
   - **Admin / Staff Login** – For authorized company employees and administrators.
   - **Customer Login** – For registered customers.
5. Enter your login credentials to access the relevant dashboard.

### Portal Login Interface

The portal provides a dedicated login interface with separate authentication for staff and customers.

---

## 📌 About the Project

The **WWEC Construction Fund Management System** is a web application developed for World Wide Engineering & Constructions (Pvt) Ltd, Sri Lanka.

The system provides a centralized platform for managing construction projects, customer information, project payment milestones and construction progress.

It simplifies the process of registering customers, creating projects, dividing projects into agreed payment parts, recording payments and monitoring construction progress.

The application consists of two main portals:

- Staff / Admin Portal
- Customer Portal

Both portals provide different functionalities based on the user's account type.

---

## ✨ Key Features

### 1. Staff / Admin Portal

- Secure administrator and staff login.
- Register new customers.
- Create construction projects during customer registration.
- Manage multiple projects under one customer.
- Edit existing customer and project information.
- Divide projects into multiple parts or payment milestones.
- Set individual names and prices for each project part.
- Record customer payments.
- Monitor paid and pending payment statuses.
- Upload construction progress photographs.
- Manage project information and payment records.

### 2. Customer Portal

- Secure customer login.
- View personal account information.
- Access registered construction projects.
- View individual project parts and their prices.
- Monitor paid and pending payment statuses.
- Track construction progress.
- View uploaded project progress photographs.
- Review payment history.

### 3. Project & Payment Management

- Flexible project milestone management.
- Customer-specific project records.
- Individual payment tracking for each project part.
- Centralized payment information.
- Clear separation of paid and pending milestones.
- Improved transparency between the company and customers.

### 4. Construction Progress Monitoring

- Upload construction progress photographs.
- Associate photographs with relevant project parts.
- Provide customers with visual construction updates.
- Improve communication between company staff and customers.

---

## 🏗️ System Architecture

The system follows a frontend and backend architecture with separate staff and customer interfaces.

```text
              WWEC CONSTRUCTION PORTAL
                         |
                Official Website
                wwconstruct.lk
                         |
                   Portal Button
                         |
                  LOGIN INTERFACE
                         |
             -------------------------
             |                       |
        STAFF PORTAL            CUSTOMER PORTAL
             |                       |
             -------------------------
                         |
                  REACT FRONTEND
                         |
                     REST API
                         |
                   FLASK BACKEND
                         |
             -------------------------
             |                       |
          DATABASE              IMAGE STORAGE
             |                       |
       Google Sheets /          Google Drive /
           SQLite               Local Uploads
```

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19 |
| Programming Language | TypeScript |
| Build Tool | Vite |
| UI Styling | Tailwind CSS |
| Icons | Lucide React |
| Animations | Motion |
| Backend | Python |
| Backend Framework | Flask |
| API Architecture | REST API |
| Authentication | JWT |
| Password Security | bcrypt |
| Production Database | Google Sheets |
| Local Database | SQLite |
| Image Storage | Google Drive / Local Storage |
| Version Control | Git & GitHub |

---

## 📂 Project Structure

```text
WWEC_fund_management_system/
│
├── src/                       # React frontend
│
├── public/                    # Static assets
│   └── assets/
│
├── backend-flask/              # Python Flask backend
│   │
│   ├── app.py                  # Flask application entry point
│   │
│   ├── wwec/                   # Backend routes and services
│   │
│   ├── scripts/                # Database migration utilities
│   │
│   ├── tests/                  # Automated backend tests
│   │
│   ├── requirements.txt        # Python dependencies
│   │
│   └── .env.example            # Environment configuration example
│
├── index.html                  # Main HTML entry
├── package.json                # Frontend dependencies
├── package-lock.json           # Dependency lock file
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite configuration
├── wrangler.jsonc              # Cloudflare configuration
├── START_HERE.md               # Getting started guide
└── README.md                   # Project documentation
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure the following software is installed:

- Python 3.x
- Node.js and npm
- Git
- Visual Studio Code (recommended)

### Step 1 – Clone the Repository

```bash
git clone https://github.com/nikethaminethmi-max/WWEC_fund_management_system.git
```

### Step 2 – Navigate to the Project

```bash
cd WWEC_fund_management_system
```

### Step 3 – Set Up the Backend

Navigate to the backend directory:

```bash
cd backend-flask
```

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment.

**Windows:**

```bash
.venv\Scripts\activate
```

**Mac / Linux:**

```bash
source .venv/bin/activate
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

Create the environment configuration file:

```bash
cp .env.example .env
```

For Windows, you can copy `.env.example` manually and rename the copy to `.env`.

Configure the required environment variables and credentials.

Start the Flask backend:

```bash
python app.py
```

Backend URL:

```text
http://localhost:8080
```

Check the backend health:

```text
http://localhost:8080/api/health
```

Expected response:

```json
{
  "status": "UP"
}
```

### Step 4 – Set Up the Frontend

Open a second terminal and navigate to the main project directory.

Install frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:3000
```

The React frontend communicates with the Flask backend through REST API endpoints.

---

## 🔧 Backend Configuration

The backend uses environment variables for application configuration.

Important configuration variables:

| Variable | Description |
|---|---|
| `WWEC_STORAGE` | Select SQLite or Google Sheets storage |
| `WWEC_SHEET_ID` | Google Sheets database ID |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | Google service account credentials file |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Google service account JSON credentials |
| `GOOGLE_DRIVE_PHOTOS_FOLDER_ID` | Google Drive folder for project photographs |
| `WWEC_ADMIN_USERNAME` | Administrator username |
| `WWEC_ADMIN_PASSWORD` | Administrator password |
| `WWEC_JWT_SECRET` | Secret key used for JWT authentication |
| `WWEC_ALLOWED_ORIGIN` | Frontend origins allowed to access the API |

### Google Sheets Integration

The application supports Google Sheets as the production data storage option.

To configure Google Sheets:

1. Create a project in Google Cloud Console.
2. Enable Google Sheets API.
3. Enable Google Drive API.
4. Create a Google service account.
5. Download the service account JSON credentials.
6. Share the required Google Sheet and Drive folder with the service account email.
7. Configure the required environment variables.

The Google Sheets database uses the following tabs:

- Customers
- Projects
- Parts
- Payments
- ResetTokens
- Admins

Missing tabs are created automatically.

### Google Drive Integration

Google Drive is used to store construction progress photographs.

The application can also use local `uploads/` storage during development.

---

## 🚀 Deployment

The application supports deployment using cloud hosting services.

### Backend Deployment – Render

Recommended configuration:

- Platform: Render Web Service
- Root Directory: `backend-flask`
- Build Command:

```bash
pip install -r requirements.txt
```

- Start Command:

```bash
gunicorn app:app --workers 1 --threads 4 --timeout 120
```

For production on temporary-storage hosting platforms, Google Sheets storage is recommended because local files may be removed when the hosting instance restarts.

### Frontend Deployment – Cloudflare Pages

Recommended configuration:

- Platform: Cloudflare Pages
- Build Command:

```bash
npm run build
```

- Output Directory:

```text
dist
```

Configure the frontend environment variable:

```text
VITE_API_BASE_URL=YOUR_BACKEND_URL
```

After deploying the frontend, configure `WWEC_ALLOWED_ORIGIN` in the backend with the deployed frontend address.

---

## 🧪 Testing

The backend includes automated tests.

Navigate to the backend directory:

```bash
cd backend-flask
```

Install pytest:

```bash
pip install pytest
```

Run the tests:

```bash
python -m pytest tests
```

---

## 🔐 Security

The application includes several security measures:

- JWT-based authentication.
- bcrypt password hashing.
- Protected administrator access.
- Secure customer authentication.
- Environment-based credential management.
- API origin restrictions.
- Protection of sensitive configuration files.

**Important:** Never upload `.env` files, Google service account credentials, private database files or authentication secrets to GitHub.

If a secret is accidentally uploaded, treat it as exposed and replace the affected credentials.

---

## 🎯 Project Objectives

- Simplify construction project administration.
- Organize customer and project information.
- Improve customer payment tracking.
- Provide transparent payment information.
- Monitor construction progress efficiently.
- Give customers access to their own project information.
- Reduce manual administrative work.
- Create a centralized construction project management platform.

---

## 🏢 Company Information

**World Wide Engineering & Constructions (Pvt) Ltd**

Sri Lanka

**Official Website:** https://wwconstruct.lk

**Construction Portal:** Accessible through the Portal button on the official company website.

*Building Smarter. Building Stronger. Building the Future.*

---

## 👨‍💻 Development


Developed as part of the digital transformation and construction management system development for World Wide Engineering & Constructions (Pvt) Ltd.

---

© World Wide Engineering & Constructions (Pvt) Ltd. All Rights Reserved.

