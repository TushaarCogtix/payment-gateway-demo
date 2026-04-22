const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { pool, initDatabase } = require('./db');
const {
  retryWithBackoff,
  buildIdempotencyKey,
  checkIdempotency,
} = require('./algorithms');

const app = express();
app.use(cors());
app.use(express.json());

function normalizeAmount(value) {
  const amountNum = Number(value);
  if (!Number.isFinite(amountNum)) return null;
  return Number(amountNum.toFixed(2));
}

function isValidAmountForColumn(amountNum) {
  // NUMERIC(10, 2) => max 99,999,999.99
  return amountNum > 0 && amountNum <= 99999999.99;
}

// mock payment processor — fails 40% of the time to simulate real world
function mockPaymentProcessor(amount, cardNumber) {
  return new Promise((resolve, reject) => {
    const shouldFail = Math.random() < 0.4;
    if (shouldFail) {
      reject(new Error('processor declined the transaction'));
    } else {
      resolve({ approved: true });
    }
  });
}

// POST /pay
app.post('/pay', async (req, res) => {
  try {
    const { amount, currency, cardNumber } = req.body;

    if (!amount || !currency || !cardNumber) {
      return res.status(400).json({ error: 'amount, currency and cardNumber are required' });
    }

    const normalizedAmount = normalizeAmount(amount);
    if (normalizedAmount === null || !isValidAmountForColumn(normalizedAmount)) {
      return res.status(400).json({
        error: 'amount must be a valid number between 0.01 and 99999999.99',
      });
    }

    const idempotencyKey = buildIdempotencyKey(normalizedAmount, cardNumber);

    // check if we've already processed this exact payment
    const existing = await checkIdempotency(pool, idempotencyKey);
    if (existing) {
      return res.status(200).json({ ...existing, duplicate: true });
    }

    const txId = uuidv4();

    // insert as pending first
    await pool.query(
      `INSERT INTO transactions (id, amount, currency, card_number, status, idempotency_key)
       VALUES ($1, $2, $3, $4, 'pending', $5)`,
      [txId, normalizedAmount, currency, cardNumber, idempotencyKey]
    );

    let finalStatus = 'failed';

    try {
      await retryWithBackoff(() => mockPaymentProcessor(normalizedAmount, cardNumber));
      finalStatus = 'success';
    } catch (err) {
      // all retries failed, mark as failed
      finalStatus = 'failed';
    }

    await pool.query(
      'UPDATE transactions SET status = $1 WHERE id = $2',
      [finalStatus, txId]
    );

    const updated = await pool.query('SELECT * FROM transactions WHERE id = $1', [txId]);
    return res.status(200).json(updated.rows[0]);
  } catch (err) {
    console.error('POST /pay error:', err.message);
    return res.status(500).json({ error: 'failed to process payment' });
  }
});

// GET /transactions — last 10
app.get('/transactions', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM transactions ORDER BY created_at DESC LIMIT 10'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /transactions error:', err.message);
    res.status(500).json({ error: 'failed to fetch transactions' });
  }
});

// GET /reconcile — demo endpoint, uses mock processor data
app.get('/reconcile', async (req, res) => {
  try {
    const { reconcile } = require('./algorithms');
    const dbResult = await pool.query('SELECT id, amount FROM transactions');
    
    // mock processor report — in real world this comes from an external API
    const processorRecords = dbResult.rows.map((r, i) => ({
      id: r.id,
      // every 5th record gets a tampered amount to simulate mismatch
      amount: i % 5 === 0 ? parseFloat(r.amount) + 10 : parseFloat(r.amount),
    }));

    const report = reconcile(dbResult.rows, processorRecords);
    res.json(report);
  } catch (err) {
    console.error('GET /reconcile error:', err.message);
    res.status(500).json({ error: 'failed to reconcile transactions' });
  }
});

const PORT = process.env.PORT || 4000;

function listenWithFallback(startPort, triesLeft = 10) {
  const port = Number(startPort);

  const server = app.listen(port);

  server.on('listening', () => {
    const address = server.address();
    if (address && typeof address === 'object') {
      console.log(`server running on ${address.port}`);
    } else {
      console.log(`server running on ${port}`);
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && triesLeft > 0) {
      console.error(`port ${port} already in use, trying ${port + 1}...`);
      listenWithFallback(port + 1, triesLeft - 1);
      return;
    }

    console.error('http server failed to start');
    console.error('server error:', err.message);
    process.exit(1);
  });
}

async function startServer() {
  try {
    await initDatabase();
    console.log('database ready');
    listenWithFallback(PORT);
  } catch (err) {
    console.error('failed to initialize database');
    console.error('startup error:', err.message);
    process.exit(1);
  }
}

startServer();