const { Pool } = require('pg');
require('dotenv').config();

function configFromConnectionString(rawConnectionString, fallbackDbName) {
  const url = new URL(rawConnectionString);
  const database = url.pathname.replace(/^\//, '') || fallbackDbName || 'payment_gateway';

  return {
    host: url.hostname || process.env.HOST || 'localhost',
    port: Number(url.port || process.env.DB_PORT || 5432),
    user: decodeURIComponent(url.username || process.env.DB_USER || 'postgres'),
    password: String(decodeURIComponent(url.password || process.env.PASSWORD || '')),
    database,
  };
}

function getDbTargetLabel() {
  if (process.env.DATABASE_URL) {
    try {
      const url = new URL(process.env.DATABASE_URL);
      const dbName = url.pathname.replace(/^\//, '') || 'payment_gateway';
      return `${url.hostname}:${url.port || 5432}/${dbName}`;
    } catch (err) {
      return 'DATABASE_URL';
    }
  }

  const host = process.env.HOST || 'localhost';
  const port = process.env.DB_PORT || 5432;
  const dbName = process.env.DB_NAME || 'payment_gateway';
  return `${host}:${port}/${dbName}`;
}

function getMainConfig() {
  if (process.env.DATABASE_URL) {
    return configFromConnectionString(process.env.DATABASE_URL);
  }

  return {
    host: process.env.HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.PASSWORD || '',
    database: process.env.DB_NAME || 'payment_gateway',
  };
}

function getBootstrapConfig() {
  if (process.env.DATABASE_URL) {
    const mainConfig = configFromConnectionString(process.env.DATABASE_URL);
    const dbName = mainConfig.database || 'payment_gateway';

    return {
      dbName,
      adminConfig: {
        host: mainConfig.host,
        port: Number(mainConfig.port),
        user: mainConfig.user,
        password: String(mainConfig.password || ''),
        database: 'postgres',
      },
    };
  }

  return {
    dbName: process.env.DB_NAME || 'payment_gateway',
    adminConfig: {
      host: process.env.HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'postgres',
      password: process.env.PASSWORD || '',
      database: 'postgres',
    },
  };
}

const pool = new Pool(getMainConfig());

async function ensureDatabaseExists() {
  const { dbName, adminConfig } = getBootstrapConfig();

  // keep identifier strict so dynamic CREATE DATABASE stays safe
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid DB name: ${dbName}`);
  }

  const adminPool = new Pool(adminConfig);
  try {
    console.log(`checking database exists: ${dbName}`);
    const exists = await adminPool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );

    if (!exists.rowCount) {
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`created database: ${dbName}`);
    } else {
      console.log(`database already exists: ${dbName}`);
    }
  } catch (err) {
    console.error('database bootstrap error:', err.message);
    throw err;
  } finally {
    await adminPool.end();
  }
}

async function ensureTransactionsTable() {
  console.log('ensuring transactions table exists');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id UUID PRIMARY KEY,
      amount NUMERIC(10, 2) NOT NULL,
      currency VARCHAR(10) NOT NULL,
      card_number VARCHAR(20) NOT NULL,
      status VARCHAR(20) NOT NULL,
      idempotency_key VARCHAR(255) UNIQUE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
}

async function initDatabase() {
  const target = getDbTargetLabel();
  console.log(`trying database connection: ${target}`);

  try {
    await ensureDatabaseExists();
    await ensureTransactionsTable();
    await pool.query('SELECT NOW()');
    console.log(`database connected: ${target}`);
  } catch (err) {
    console.error(`database connection failed: ${target}`);
    console.error('db error:', err.message);
    throw err;
  }
}

module.exports = { pool, initDatabase };