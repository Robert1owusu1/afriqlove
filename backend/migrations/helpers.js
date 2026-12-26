// Table and column names here only ever come from migration files, never from requests.
export const columnsOf = async (connection, table) => {
  const [rows] = await connection.query('SHOW COLUMNS FROM ??', [table]);
  return new Set(rows.map((row) => row.Field));
};

export const addColumns = async (connection, table, columns) => {
  const existing = await columnsOf(connection, table);
  for (const [name, definition] of Object.entries(columns)) {
    if (!existing.has(name)) {
      await connection.query(`ALTER TABLE ?? ADD COLUMN ?? ${definition}`, [table, name]);
    }
  }
  return existing;
};

export const addUniqueIndex = async (connection, table, column) => {
  const [indexes] = await connection.query('SHOW INDEX FROM ?? WHERE Column_name = ? AND Non_unique = 0', [table, column]);
  if (indexes.length === 0) {
    await connection.query('CREATE UNIQUE INDEX ?? ON ?? (??)', [`uniq_${table}_${column}`, table, column]);
  }
};
