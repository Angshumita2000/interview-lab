# Test harness executed inside Pyodide. Inputs are provided as globals:
#   USER_SRC, REF_SRC, FN, SETUP, TESTS_JSON
# The value of the last expression (a JSON string) is returned to JavaScript.
import contextlib
import io
import json
import math
import sys
import traceback


def _norm(x):
    pd = sys.modules.get("pandas")
    if pd is not None:
        if isinstance(x, pd.DataFrame):
            df = x.reset_index(drop=True).round(6)
            df = df.astype(object).where(df.notna(), None)
            return {
                "columns": [str(c) for c in df.columns],
                "rows": [_norm(r) for r in df.values.tolist()],
            }
        if isinstance(x, pd.Series):
            return _norm(x.tolist())
    if type(x).__module__ == "numpy" and hasattr(x, "item"):
        try:
            x = x.item()
        except Exception:
            x = x.tolist()
    if x is None or isinstance(x, (bool, int, str)):
        return x
    if isinstance(x, float):
        return "NaN" if math.isnan(x) else round(x, 6)
    if isinstance(x, (list, tuple)):
        return [_norm(v) for v in x]
    if isinstance(x, (set, frozenset)):
        return sorted((_norm(v) for v in x), key=repr)
    if isinstance(x, dict):
        return {str(k): _norm(v) for k, v in sorted(x.items(), key=lambda kv: str(kv[0]))}
    return repr(x)


def _call(src, args_expr):
    ns = {"__name__": "__solution__"}
    if SETUP:
        exec(SETUP, ns)
    exec(src, ns)
    if FN not in ns or not callable(ns[FN]):
        raise NameError("Define a function named " + FN)
    args = eval(args_expr, ns)
    if not isinstance(args, tuple):
        args = (args,)
    return ns[FN](*args)


def _run_all():
    results = []
    for t in json.loads(TESTS_JSON):
        r = {"name": t["name"], "hidden": t["hidden"], "passed": False}
        try:
            expected = _norm(_call(REF_SRC, t["input"]))
        except Exception as e:
            r["reason"] = "Reference error: " + repr(e)
            results.append(r)
            continue
        buf = io.StringIO()
        try:
            with contextlib.redirect_stdout(buf):
                got = _norm(_call(USER_SRC, t["input"]))
            r["passed"] = got == expected
            if not r["passed"]:
                r["reason"] = "Output differs from expected."
            if not t["hidden"]:
                r["got"] = json.dumps(got, default=str)[:800]
                r["expected"] = json.dumps(expected, default=str)[:800]
        except Exception as e:
            r["reason"] = "".join(traceback.format_exception_only(type(e), e)).strip()
        if not t["hidden"]:
            r["stdout"] = buf.getvalue()[:2000]
        results.append(r)
    return json.dumps(results)


_run_all()
