# UI Implementation Notes — P0.1

The dependency-free ES module frontend lives in `frontend/`. `frontend/js/app.js` composes pages, `frontend/js/router.js` resolves hash routes, `frontend/js/services/app-state.js` owns the language preference and shared state, and `frontend/js/locales/` contains English and Hindi strings.

Static assets and styles are loaded relatively. The Node preview server and Docker Nginx configuration serve on port 3000 without external APIs or package installation.

Only the welcome view and basic role shells are implemented. The microphone is never activated in this phase.
