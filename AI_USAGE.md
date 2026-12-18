# AI Usage — A2

Used Gemini to structure the A2 Express 5 MVC architecture, draft controllers, routers, EJS templates, and styling, and resolve ESM/CommonJS module conflicts after enabling `"type": "module"` (`lib/calculator.cjs`, `lib/validate.cjs`, and test/controller imports).

Verified locally with `npm test` (6/6 passing), `npm start`, browser checks (including XSS escaping), and manual review of personal details (`251456`).
