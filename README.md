# Payment Gateway Simulation

A full-stack monorepo demonstrating core payment gateway concepts like idempotency, retry mechanisms with exponential backoff, and reconciliation. Built with React (Vite) on the frontend and Node.js/Express + PostgreSQL on the backend.

## Prerequisites

- Node.js 18+
- PostgreSQL running locally

## Setup

1. **Clone the repository** and navigate into it.
2. **Install all dependencies**:
   ```bash
   npm run setup
   ```
   This installs dependencies for the root, client, and server folders.
3. **Configure Environment Variables**:
   Create a `.env` file in the `server` directory (you can use `server/.env.example` as a template).
   ```bash
   cp server/.env.example server/.env
   ```
   Ensure your PostgreSQL credentials are correct.
4. **Database Setup**:
   The system is designed to be self-bootstrapping. On the first run, the server will:
   - Check if the database (default: `payment_gateway`) exists and create it if necessary.
   - Automatically create the `transactions` table.
5. **Run the application**:
   ```bash
   npm run dev
   ```
   This starts both the Express backend (port 4000) and the React frontend (Vite) concurrently.

## Core Algorithms

**1. Retry with Exponential Backoff**
This wraps flaky operations so we do not fail on the first transient error.
If the processor fails, it retries after 1s, then 2s, then 4s.
That gives short outages a chance to recover without dropping the payment instantly.
If all attempts fail, it throws the last error so we can mark the transaction failed.

**2. Idempotency Check**
Before creating a new transaction, we normalize amount and card into a stable key.
That way, accidental double-submit with the same payload maps to the same idempotency value.
We check if that key already exists in the database and return that record when it does.
This prevents duplicate charges while still giving the caller a valid response.

**3. Reconciliation**
This compares what our DB says versus what the processor report says.
If an ID is in DB but missing from processor data, it goes into missing.
If IDs match but amounts differ, it goes into mismatched with both values.
It is a simple way to surface data drift for manual review or alerts.

## What Was Skipped

- **Authentication / Authorization:** Skipped since this is a pure simulation of the transaction flow.
- **Real Payment Processor:** Mocked using promises and random numbers to simulate failure latency.
- **Rate Limiting:** Unnecessary overhead for demonstrating pure payment gateway mechanics.