# Online Classroom Platform

## Overview
The Online Classroom Platform is an AI-powered web application designed to enhance virtual learning experiences. It enables teachers to manage classes, add students, create AI-generated quizzes, and automate quiz grading with AI-based scoring.

## Features
- **Teacher Dashboard**: Manage students and classes efficiently.
- **Student Management**: Add and track student progress.
- **AI-Powered Quiz Generation**: Automatically generate quizzes based on class content.
- **Automated Grading**: AI-driven evaluation and scoring of quizzes.
- **Real-time Insights**: View detailed reports on student performance.

## Tech Stack
- **Frontend**: React (Vite), Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **AI Integration**: Google Gemini API
- **Authentication**: Firebase Authentication

## Installation
1. Clone the repository:
   ```sh
   git clone https://github.com/rahulkumarbhagat-coder/Classrooms.git
   cd classrooms
   ```
2. Install dependencies:
   ```sh
   npm install
   ```

## Running the Project
Ensure you start the server and client **separately**:
1. Start the server:
   ```sh
   cd server
   npm start  # or nodemon index.js (if using nodemon)
   ```
2. Start the client:
   ```sh
   cd client
   cp .env.example .env.local   # then fill in your Firebase web-app values
   npm install
   npm run dev
   ```
   The client needs the `VITE_FIREBASE_*` values from `client/.env.example` to start, and
   `VITE_BACKEND_URL` if the server isn't on `http://localhost:5000`.

## Usage
1. Register/Login as a teacher.
2. Create a class and add students.
3. Generate AI-powered quizzes.
4. Students attempt quizzes, and AI evaluates responses.
5. View performance reports and insights.

## Contributing
We welcome contributions! Feel free to submit issues and pull requests.


## Contact
For any inquiries, reach out to:
- Rahul - bhagatrahul847@gmail.com
- Kevin - gallie2913@gmail.com

