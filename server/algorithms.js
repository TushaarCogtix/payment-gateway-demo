// simple sleep helper, nothing fancy
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

// retryWithBackoff — tries to run `fn` up to maxAttempts times.
// each failure waits 2x longer than the last: 1s → 2s → 4s
// if all attempts fail, we throw the last error we got
async function retryWithBackoff(fn, maxAttempts = 3) {
  let attempt = 0;
  let lastError;

  while (attempt < maxAttempts) {
    try {
      const result = await fn();
      return result; // worked, get out
    } catch (err) {
      lastError = err;
      const delay = Math.pow(2, attempt) * 1000; // 1000, 2000, 4000
      console.log(`attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
      await sleep(delay);
      attempt++;
    }
  }

  throw lastError; // all attempts exhausted
}

// buildIdempotencyKey — creates a consistent key from amount + card
// we trim the card and stringify amount so "100" and "100.00" are same
function buildIdempotencyKey(amount, cardNumber) {
  const card = String(cardNumber).trim();
  const amt = parseFloat(amount).toFixed(2);
  return `${amt}::${card}`;
}

// checkIdempotency — looks up DB for existing transaction with this key
// returns the existing row if found, null otherwise
async function checkIdempotency(pool, idempotencyKey) {
  const result = await pool.query(
    'SELECT * FROM transactions WHERE idempotency_key = $1',
    [idempotencyKey]
  );
  return result.rows[0] || null;
}

// reconcile — compares our DB records with a mock processor report
// dbRecords: [{ id, amount }]
// processorRecords: [{ id, amount }]
// returns: { missing: [], mismatched: [] }
function reconcile(dbRecords, processorRecords) {
  const processorMap = new Map();
  for (const rec of processorRecords) {
    processorMap.set(rec.id, rec);
  }

  const missing = [];
  const mismatched = [];

  for (const dbRec of dbRecords) {
    const procRec = processorMap.get(dbRec.id);

    if (!procRec) {
      // we have it, processor doesn't — possibly a dropped transaction
      missing.push({ id: dbRec.id, reason: 'not found in processor report' });
    } else if (parseFloat(dbRec.amount) !== parseFloat(procRec.amount)) {
      // amounts don't match — could be a partial capture or rounding issue
      mismatched.push({
        id: dbRec.id,
        dbAmount: dbRec.amount,
        processorAmount: procRec.amount,
      });
    }
  }

  return { missing, mismatched };
}

module.exports = { retryWithBackoff, buildIdempotencyKey, checkIdempotency, reconcile, sleep };