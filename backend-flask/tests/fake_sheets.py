"""Tiny in-memory stand-in for a gspread Spreadsheet, so the Google Sheets storage code can be tested offline.
Mimics Google's behaviour that matters here: cells come back as text, trailing blanks are trimmed."""
import re


def _fmt(v):
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    return "" if v is None else str(v)


class FakeWorksheet:
    def __init__(self, title):
        self.title = title
        self.rows = []  # list of list[str]
        self.calls = 0

    def get_all_values(self):
        self.calls += 1
        return [list(r) for r in self.rows]

    def _set(self, row, col, value):
        while len(self.rows) < row:
            self.rows.append([])
        r = self.rows[row - 1]
        while len(r) <= col:
            r.append("")
        r[col] = _fmt(value)

    def update(self, values, range_name, value_input_option=None):
        m = re.match(r"([A-Z]+)(\d+):([A-Z]+)(\d+)", range_name)
        c0, r0 = ord(m.group(1)) - 65, int(m.group(2))
        for i, row in enumerate(values):
            for j, v in enumerate(row):
                self._set(r0 + i, c0 + j, v)

    def append_rows(self, values, value_input_option=None, table_range=None, **kw):
        start = len(self.rows) + 1
        for i, row in enumerate(values):
            for j, v in enumerate(row):
                self._set(start + i, j, v)
        return {"updates": {"updatedRange": f"{self.title}!A{start}:Z{start + len(values) - 1}"}}

    def delete_rows(self, index):
        del self.rows[index - 1]


class FakeSpreadsheet:
    def __init__(self):
        self._sheets = []

    def worksheets(self):
        return list(self._sheets)

    def add_worksheet(self, title, rows=1000, cols=26):
        ws = FakeWorksheet(title)
        self._sheets.append(ws)
        return ws

    def ws(self, title):
        return next(s for s in self._sheets if s.title == title)
