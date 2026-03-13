# AI Developer Education Platform

Welcome to the AI Developer Education Platform! This project aims to provide an automated learning experience for aspiring AI developers by generating programming lessons, videos, and tracking user progress.

## Project Structure

The project is divided into two main parts: the backend and the frontend.

### Backend

The backend is built using TypeScript and provides an API for managing lessons, users, and progress tracking.

- **src/api/routes**: Contains route definitions for lessons, users, and progress.
  - `lessons.ts`: API endpoints for lesson management.
  - `users.ts`: API endpoints for user management.
  - `progress.ts`: API endpoints for tracking user progress.
  
- **src/api/controllers**: Contains controllers that handle the business logic for each route.
  - `lessonController.ts`: Manages lesson data.
  - `userController.ts`: Manages user data.
  - `progressController.ts`: Manages user progress data.

- **src/services**: Contains services for generating core education content.
  - `lessonGenerator.ts`: Functions to generate lessons using AI.
  - `videoGenerator.ts`: Functions to create videos from lesson content.
  - `aiService.ts`: Functions to interact with the AI model.
  
- **src/services/shorts & long**: Advanced YouTube Automation engines.
  - `shorts/scriptEngine.ts`: Implements the **Writer & Harsh Critic** dual-prompt workflow for high-retention scripts.
  - `long/storyEngine.ts`: Specialized engine for scaffolded long-form "Browseable" video content.

- **src/models**: Defines the data models for lessons, users, and progress.
  - `Lesson.ts`: Lesson model.
  - `User.ts`: User model.
  - `Progress.ts`: Progress model.

- **src/config**: Configuration files for the application.
  - `database.ts`: Database connection configuration.

- **src/middleware**: Middleware functions for authentication.
  - `auth.ts`: Authentication middleware.

- **src/app.ts**: Main entry point of the backend application.

### Frontend

The frontend is built using React and provides a user interface for interacting with the platform.

- **src/components**: Contains reusable components.
  - `LessonCard.tsx`: Displays a card for each lesson.
  - `VideoPlayer.tsx`: Handles video playback.
  - `ProgressTracker.tsx`: Displays user progress.
  - `ShortsWorkflow.tsx`: Interactive studio for creating AI Shorts.
  - `LongFormWorkflow.tsx`: Studio scaffold for creating long-form educational videos.
  - `ShortsLibrary.tsx`: Management dashboard for rendered drafts.

- **src/pages**: Contains the main pages of the application.
  - `Dashboard.tsx`: Main dashboard for users.
  - `Lesson.tsx`: Displays details of a specific lesson.
  - `Profile.tsx`: Displays user profile information.

- **src/services**: Functions to interact with the backend API.
  - `api.ts`: API interaction functions.

- **src/hooks**: Custom hooks for managing state.
  - `useLessons.ts`: Hook for managing lesson data.

- **src/types**: TypeScript types and interfaces.
  - `index.ts`: Type definitions.

- **src/App.tsx**: Main entry point of the frontend application.

## Getting Started

To get started with the project, follow these steps:

1. Clone the repository:
   ```
   git clone <repository-url>
   ```

2. Navigate to the backend directory and install dependencies:
   ```
   cd backend
   npm install
   ```

3. Navigate to the frontend directory and install dependencies:
   ```
   cd frontend
   npm install
   ```

4. Start the backend server:
   ```
   npm start
   ```

5. Start the frontend application:
   ```
   npm start
   ```

## Key Features

- **Automated Lesson Generation:** AI-driven extraction of core concepts from developer topics.
- **YouTube Automation Studio:**
    - **Writer & Harsh Critic Workflow:** Industry-leading script generation that iterates between a creative writer and a harsh reviewer to maximize "click confirmation" and viewer retention.
    - **Shorts Pipeline:** Fully automated rendering and YouTube uploading for 60-second coding clips.
    - **Long-Form Scaffold:** Architecture for creating high-RPM "Browseable" storytelling content.
- **Visual Content Creation:** Automated video rendering for lesson material.
- **Progress Tracking:** Comprehensive learner journey monitoring.

## YouTube Automation Strategies

This project implements advanced strategies from the YouTube Automation Masterclass:
- **Browseable Content Focus:** Prioritizing high-hook content over simple SEO-searchable terms.
- **US Audience Optimization:** Culture-specific phrasing and American-accented voice cloning for maximum RPM.
- **Video Packaging:** Data-driven title and thumbnail text generation integrated into the script workflow.

## Contributing

Contributions are welcome! Please submit a pull request or open an issue for any suggestions or improvements.

## License

This project is licensed under the MIT License. See the LICENSE file for details.