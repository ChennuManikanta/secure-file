# Secure File Configuration Manager

A modern web application that allows users to upload files, store them securely in Firebase Cloud Storage, and perform comprehensive security analysis to detect potential risks from hackers.

## Features

- **File Upload** — Drag & drop or browse to upload any file
- **Firebase Cloud Storage** — Files are securely stored in the cloud
- **Security Analysis Engine** — Multi-layer file scanning including:
  - File extension risk assessment
  - Binary signature detection (PE, ELF, Mach-O, Java, etc.)
  - Content pattern analysis (eval, exec, SQL injection, shell commands, etc.)
  - Entropy analysis (detects encrypted/packed malicious content)
  - MIME type mismatch detection
  - Double extension attack detection
  - Sensitive data keyword scanning
- **Risk Dashboard** — Visual risk percentage display with circular gauge, meter bar, and detailed findings table
- **Responsive Design** — Works on desktop, tablet, and mobile

## Tech Stack

- **Frontend:** React 18 + Vite
- **Cloud Storage:** Firebase Storage + Firestore
- **UI Libraries:** Framer Motion, React Dropzone, React Circular Progressbar
- **Styling:** Custom CSS with dark theme

## Setup Instructions

### 1. Install Dependencies

```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### 2. Configure Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Add a **Web App** to your project
4. Copy the Firebase config object
5. Open `frontend/src/services/firebase.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456",
};
```

6. In Firebase Console, enable **Storage** and **Firestore Database**
7. Set Storage rules to allow uploads:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /uploads/{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

> **Note:** The app works without Firebase configured — it will still perform local security analysis and simulate the upload progress.

### 3. Run the Application

```bash
# Start the backend server
cd backend
npm start

# In a separate terminal, start the frontend
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
cd frontend
npm run build
npm run preview
```

## How It Works

1. **Upload** — User drags or selects a file
2. **Analyze** — The security engine scans the file locally:
   - Checks file extension against known dangerous types
   - Reads binary headers to detect executables
   - Scans text content for malicious patterns
   - Calculates entropy to detect obfuscation
   - Verifies MIME type consistency
3. **Store** — File is uploaded to Firebase Cloud Storage
4. **Report** — A detailed security report is displayed with:
   - Risk percentage (0-100%)
   - Risk level (Safe / Low / Medium / High / Critical)
   - Individual findings with severity ratings
   - Summary and recommendations

## Project Structure

```
secure-file-config-manager/
├── frontend/
│   ├── public/
│   │   └── shield.svg              # App icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileUpload.jsx      # Drag & drop upload component
│   │   │   ├── Header.jsx          # App header
│   │   │   └── SecurityReport.jsx  # Risk dashboard & findings
│   │   ├── services/
│   │   │   ├── firebase.js         # Firebase configuration
│   │   │   └── fileUploadService.js # Upload to Firebase Storage
│   │   ├── utils/
│   │   │   └── securityAnalyzer.js  # Security analysis engine
│   │   ├── App.jsx                 # Main application
│   │   ├── App.css                 # Complete styles
│   │   └── main.jsx                # React entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── index.js                    # Express server
│   ├── package.json
│   └── serviceAccountKey.json      # Firebase Admin credentials
└── README.md
```

## License

MIT
