# Bushra Furniture Works

A full-stack furniture catalogue and order-enquiry website built with Node.js, Express, EJS and MongoDB.

## Features
- Responsive furniture landing page and catalogue
- Product search and category filter
- Product detail and order enquiry form
- Order reference generation and order tracking
- WhatsApp follow-up link (when BUSINESS_PHONE is configured)
- Admin login, product creation/archive, order status management
- Seeded sample products and first admin account

## Setup
1. Install Node.js (LTS) and MongoDB.
2. Extract this project and open the folder in VS Code.
3. Run `npm install`.
4. Copy `.env.example` to `.env` and update the values.
5. Start MongoDB.
6. Run `npm run dev` (or `npm start`).
7. Visit http://localhost:3000

## Admin
Use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env` file at `/admin/login`.
Change the sample password before deployment.

## Before publishing
- Replace the sample product photos and descriptions with your real catalogue.
- Set your real WhatsApp number in international format without `+` (example: 91XXXXXXXXXX).
- Add a strong `SESSION_SECRET`.
- Use MongoDB Atlas or another managed MongoDB service in production.
- Set HTTPS and secure cookie settings on your production host.
- Add rate limiting, CSRF protection, validation and a password reset process before using this for real customer data.

## Notes
This is a portfolio-ready starter application. Prices and sample product data are illustrative and should be confirmed before taking real orders. The inch-sooth furniture calculator and PDF invoice workflow can be added as the next module.
