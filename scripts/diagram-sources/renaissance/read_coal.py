import sys, json
import xlrd

path = sys.argv[1]
mode = sys.argv[2] if len(sys.argv) > 2 else 'sheets'
out = sys.argv[3] if len(sys.argv) > 3 else None
book = xlrd.open_workbook(path)
res = {}
if mode == 'sheets':
    for sh in book.sheets():
        rows = []
        for r in range(min(sh.nrows, 14)):
            rows.append([str(sh.cell_value(r, c))[:40] for c in range(min(sh.ncols, 14))])
        res[sh.name] = {'nrows': sh.nrows, 'ncols': sh.ncols, 'head': rows}
else:
    sh = book.sheet_by_name(mode)
    res = [[sh.cell_value(r, c) for c in range(sh.ncols)] for r in range(sh.nrows)]
with open(out, 'w', encoding='utf-8') as f:
    json.dump(res, f, ensure_ascii=False, indent=1)
print('ok')
