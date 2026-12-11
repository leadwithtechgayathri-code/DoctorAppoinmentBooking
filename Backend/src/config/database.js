/**
 * PostgreSQL database connection with a mysql2-compatible interface.
 *
 * The controllers were written for mysql2 (`db.query(sql, params, cb)`,
 * `?` placeholders, `SET ?` object expansion, `result.affectedRows`, ...).
 * This adapter keeps that interface so the rest of the code base works
 * unchanged on PostgreSQL:
 *   - `?` placeholders            -> `$1, $2, ...`
 *   - `INSERT INTO t SET ?`       -> `INSERT INTO t (cols) VALUES (...)`
 *   - `UPDATE t SET ? WHERE ...`  -> `UPDATE t SET col = $n, ... WHERE ...`
 *   - `IN (?)` with an array      -> `IN ($1, $2, ...)`
 *   - "double quoted" strings     -> 'single quoted' strings (MySQL semantics)
 *   - `backtick` identifiers      -> plain identifiers
 *   - LIKE                        -> ILIKE (MySQL LIKE is case-insensitive)
 *   - CAST(... AS UNSIGNED)       -> CAST(... AS BIGINT)
 *   - lower-cased result columns  -> original camelCase names (patientid -> patientId)
 *   - SELECT returns a rows array; INSERT/UPDATE/DELETE return
 *     { affectedRows, changedRows, insertId }
 *   - beginTransaction / commit / rollback
 *   - pg error codes mapped to the mysql codes the code checks for
 */
const { Client, types } = require('pg');

// COUNT(*) / SUM() return int8 / numeric, which pg gives back as strings.
// mysql2 returned numbers, so parse them.
types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));   // int8
types.setTypeParser(1700, (v) => (v === null ? null : parseFloat(v)));   // numeric
// DATE columns (date of birth, appointment dates) stay as 'YYYY-MM-DD' text.
// As JS Dates they became local midnight, serialised to JSON as the previous
// day in UTC (e.g. 1985-10-31T18:30Z in India), and every profile save then
// wrote that earlier day back.
types.setTypeParser(1082, (v) => v);                                     // date

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'doctor_appointment'
};

// camelCase column names from the schema. PostgreSQL folds unquoted
// identifiers to lower case, so result rows come back as e.g. `patientid`;
// these are mapped back to the names the JavaScript code expects.
const SCHEMA_COLUMNS = [
  'mustChangePassword', 'profileImage', 'createdAt', 'updatedAt', 'joiningMonth',
  'joiningYear', 'availableSlots', 'createdBy', 'dateOfBirth', 'zipCode',
  'emergencyContact', 'emergencyPhone', 'emergencyRelation', 'preferredLanguage',
  'bloodType', 'chronicConditions', 'currentMedications', 'previousSurgeries',
  'familyMedicalHistory', 'primaryCarePhysician', 'medicalHistory',
  'alcoholConsumption', 'smokingStatus', 'exerciseFrequency', 'profileCompleted',
  'profileCompletionPercentage', 'registrationDate', 'lastLoginDate', 'startTime',
  'endTime', 'maxPatients', 'maxCapacity', 'bookedCount', 'isAvailable',
  'patientId', 'patientName', 'patientEmail', 'patientPhone', 'doctorId',
  'doctorName', 'doctorEmail', 'doctorPhone', 'doctorSpecialization', 'slotId', 'appointmentDate',
  'appointmentTime', 'insuranceProvider', 'patientIdNumber', 'doctorAvatar',
  'rescheduleStatus', 'newAppointmentDate', 'newAppointmentTime',
  'rescheduleStatusChangedAt'
];
const BASE_CASE_MAP = Object.fromEntries(SCHEMA_COLUMNS.map((c) => [c.toLowerCase(), c]));

// Tables with a SERIAL id, for which INSERT reports `insertId`.
const SERIAL_ID_TABLES = new Set(['user_session', 'messages']);

const WORD_REWRITES = { LIKE: 'ILIKE', UNSIGNED: 'BIGINT' };

const isPlainObject = (v) =>
  v !== null && typeof v === 'object' && !Array.isArray(v) &&
  !(v instanceof Date) && !Buffer.isBuffer(v);

const normalizeValue = (v) => (v === undefined ? null : v);

/**
 * Translate a MySQL-style query + params into PostgreSQL text + values.
 * Also returns a lower->original case map of every identifier in the query,
 * used to restore camelCase aliases in the result rows.
 */
function translate(sql, params) {
  const values = [];
  const caseMap = { ...BASE_CASE_MAP };
  let out = '';
  let paramIndex = 0;
  let prevWord = '';
  const n = sql.length;
  let i = 0;

  const addValue = (v) => {
    values.push(normalizeValue(v));
    return `$${values.length}`;
  };

  while (i < n) {
    const ch = sql[i];

    // 'single quoted' string literal (MySQL allows \' escapes)
    if (ch === "'" || ch === '"') {
      const quote = ch;
      let j = i + 1;
      let literal = '';
      while (j < n) {
        const c = sql[j];
        if (c === '\\' && j + 1 < n) { literal += sql[j + 1]; j += 2; continue; }
        if (c === quote) {
          if (sql[j + 1] === quote) { literal += quote; j += 2; continue; }
          break;
        }
        literal += c;
        j++;
      }
      out += `'${literal.replace(/'/g, "''")}'`;
      i = j + 1;
      continue;
    }

    // `backtick` identifier -> plain identifier
    if (ch === '`') {
      const end = sql.indexOf('`', i + 1);
      const ident = sql.slice(i + 1, end === -1 ? n : end);
      if (/[A-Z]/.test(ident)) caseMap[ident.toLowerCase()] = ident;
      out += ident;
      i = end === -1 ? n : end + 1;
      continue;
    }

    // -- line comment
    if (ch === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      out += sql.slice(i, end === -1 ? n : end);
      i = end === -1 ? n : end;
      continue;
    }

    // placeholder
    if (ch === '?') {
      const v = params[paramIndex++];
      if (isPlainObject(v)) {
        const keys = Object.keys(v);
        keys.forEach((k) => { if (/[A-Z]/.test(k)) caseMap[k.toLowerCase()] = k; });
        const insertSet = /(INSERT\s+INTO\s+\S+\s+)SET\s*$/i;
        if (insertSet.test(out)) {
          out = out.replace(insertSet, '$1');
          out += `(${keys.join(', ')}) VALUES (${keys.map((k) => addValue(v[k])).join(', ')})`;
        } else {
          out += keys.map((k) => `${k} = ${addValue(v[k])}`).join(', ');
        }
      } else if (Array.isArray(v)) {
        out += v.length ? v.map((x) => addValue(x)).join(', ') : 'NULL';
      } else {
        out += addValue(v);
      }
      i++;
      continue;
    }

    // word
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(sql[j])) j++;
      const word = sql.slice(i, j);
      const upper = word.toUpperCase();
      if (WORD_REWRITES[upper] && !(upper === 'LIKE' && prevWord === 'I')) {
        out += WORD_REWRITES[upper];
      } else {
        out += word;
      }
      if (/[A-Z]/.test(word) && /[a-z]/.test(word)) caseMap[word.toLowerCase()] = word;
      prevWord = upper;
      i = j;
      continue;
    }

    out += ch;
    i++;
  }

  // Report insertId for tables with a SERIAL id, like mysql2 does.
  const insert = out.match(/^\s*INSERT\s+INTO\s+([A-Za-z_]+)/i);
  if (insert && SERIAL_ID_TABLES.has(insert[1].toLowerCase()) && !/\bRETURNING\b/i.test(out)) {
    out += ' RETURNING id';
  }

  return { text: out, values, caseMap };
}

function restoreCase(rows, caseMap) {
  return rows.map((row) => {
    const fixed = {};
    for (const key of Object.keys(row)) {
      fixed[caseMap[key] || key] = row[key];
    }
    return fixed;
  });
}

const PG_TO_MYSQL_ERROR = {
  '23505': 'ER_DUP_ENTRY',
  '23502': 'ER_BAD_NULL_ERROR',
  '42P01': 'ER_NO_SUCH_TABLE',
  '42703': 'ER_BAD_FIELD_ERROR'
};

function mapError(err, text) {
  err.pgCode = err.code;
  if (err.code === '23503') {
    err.code = /^\s*DELETE/i.test(text) || /^\s*UPDATE/i.test(text)
      ? 'ER_ROW_IS_REFERENCED_2'
      : 'ER_NO_REFERENCED_ROW_2';
  } else if (PG_TO_MYSQL_ERROR[err.code]) {
    err.code = PG_TO_MYSQL_ERROR[err.code];
  }
  err.sqlMessage = err.message;
  err.sql = text;
  return err;
}

// ---------------------------------------------------------------------------
// Connection (single client, like mysql2.createConnection) with reconnect
// ---------------------------------------------------------------------------
let client = null;
let connectionState = 'disconnected';

const db = {
  state: 'disconnected',

  query(sql, params, callback) {
    if (typeof params === 'function') { callback = params; params = []; }
    if (params === undefined || params === null) params = [];
    if (!Array.isArray(params)) params = [params];
    const cb = typeof callback === 'function' ? callback : () => {};

    let translated;
    try {
      translated = translate(sql, params);
    } catch (e) {
      process.nextTick(() => cb(e));
      return;
    }
    const { text, values, caseMap } = translated;

    if (!client) {
      const e = new Error('Database is not connected');
      e.code = 'PROTOCOL_CONNECTION_LOST';
      process.nextTick(() => cb(e));
      return;
    }

    client.query(text, values)
      .then((res) => {
        const command = res.command;
        if (command === 'SELECT' || (res.fields && res.fields.length && !['INSERT', 'UPDATE', 'DELETE'].includes(command))) {
          cb(null, restoreCase(res.rows, caseMap), res.fields);
        } else {
          const rows = res.rows || [];
          cb(null, {
            affectedRows: res.rowCount || 0,
            changedRows: res.rowCount || 0,
            insertId: rows.length && rows[0].id !== undefined ? rows[0].id : 0,
            warningStatus: 0
          }, res.fields);
        }
      })
      .catch((err) => cb(mapError(err, text)));
  },

  beginTransaction(cb) { db.query('BEGIN', (err) => cb && cb(err || null)); },
  commit(cb) { db.query('COMMIT', (err) => cb && cb(err || null)); },
  rollback(cb) { db.query('ROLLBACK', (err) => cb && cb(err || null)); },

  end(cb) {
    const c = client;
    client = null;
    return c ? c.end().then(() => cb && cb()).catch((e) => cb && cb(e)) : Promise.resolve();
  }
};

function setState(state) {
  connectionState = state;
  db.state = state;
}

function connect() {
  const c = new Client(config);
  c.on('error', (err) => {
    console.error('❌ Database connection error:', err.message);
    setState('error');
    if (client === c) client = null;
    setTimeout(connect, 5000);
  });
  c.connect()
    .then(() => {
      client = c;
      setState('connected');
      console.log(`✅ Connected to PostgreSQL database "${config.database}" at ${config.host}:${config.port}!`);
    })
    .catch((err) => {
      console.error(`❌ Error connecting to PostgreSQL at ${config.host}:${config.port}:`, err.message);
      setState('error');
      setTimeout(connect, 5000);
    });
}

connect();

module.exports = db;
module.exports._translate = translate; // exposed for testing
