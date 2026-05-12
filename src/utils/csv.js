export const toCsv = (rows, headers) => {
  if (!rows || rows.length === 0) return "";
  const cols = headers && headers.length ? headers : Object.keys(rows[0]);

  const escape = (value) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const lines = [
    cols.join(","),
    ...rows.map((row) => cols.map((c) => escape(row[c])).join(",")),
  ];

  return lines.join("\n");
};

export const sendCsv = (res, filename, rows, headers) => {
  const csv = toCsv(rows, headers);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}.csv"`,
  );
  // Prepend BOM for UTF-8 Excel compatibility
  return res.status(200).send("\ufeff" + csv);
};

