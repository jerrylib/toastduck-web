"""Compare two Chinese Search Console coverage exports with cached public catalogue data."""
import base64
import csv
import io
import json
import re
import sys
import zipfile
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit


def catalogue():
    found = set()
    variants = set()
    for path in Path(".next/cache/fetch-cache").glob("*"):
        try:
            data = json.loads(path.read_bytes())["data"]
            endpoint = urlsplit(data["url"]).path
            if not endpoint.startswith("/store/products"):
                continue
            body = json.loads(base64.b64decode(data["body"]))
            for product in body.get("products", [body.get("product")]):
                if not product or not product.get("handle"):
                    continue
                handle = product["handle"]
                found.add(handle)
                if handle == "tesys-d-series":
                    variants.update((v.get("sku") or "").lower() for v in product.get("variants") or [])
        except (KeyError, ValueError, OSError, TypeError):
            continue
    return found, variants


def read_export(filename):
    tables = {}
    with zipfile.ZipFile(filename) as archive:
        for entry in archive.infolist():
            if entry.file_size > 5000000 or not entry.filename.lower().endswith(".csv"):
                continue
            with archive.open(entry) as stream:
                reader = csv.reader(io.TextIOWrapper(stream, encoding="utf-8-sig"))
                header = next(reader)
                tables[header[0]] = list(reader)
    issue = dict(tables["资源"])["问题名称"]
    return issue, tables["网址"], tables["日期"][-1]


def analyse(issue, url, date, found, variants):
    parsed = urlsplit(url)
    if parsed.hostname != "www.toastduck.com":
        raise ValueError("Unexpected host")
    match = re.fullmatch(r"/(?:([a-z]{2})/)?products/([a-zA-Z0-9_-]+)", parsed.path)
    state, target = "非商品详情", ""
    action = "按原路径复测，核实分类或功能是否已迁移"
    if match:
        market, handle = match.groups()
        state = "本地历史目录命中" if handle in found else "本地历史目录未命中"
        if "404" in issue:
            action = "复查原地址和商品发布状态" if handle in found else "查是否改名或下架，无等价替代时保留 404"
            if handle not in found and handle.lower() in found:
                target = parsed.path.rsplit("/", 1)[0] + "/" + handle.lower()
                action = "大小写旧地址，原页不存在且新页可用时 308"
            elif handle.lower() == "lc1d326m7c" and handle.lower() in variants:
                target = parsed.path.rsplit("/", 1)[0] + "/tesys-d-series"
                action = "原页不存在且系列页仍有同一 SKU 时 308"
        else:
            target = "/cn/products/" + handle
            action = "核实主页面返回 200、正文和索引状态" if market == "cn" else "地区副本，检查规范网址，无需逐条提交"
    elif "404" not in issue:
        action = "核实列表页的实际响应与内部链接"
    elif parsed.path.startswith("/cdn-cgi/") or parsed.path == "/&":
        action = "非目录路径，不转到商品或首页"
    return [issue, url, "" if date == "1970-01-01" else date, state, action,
            "https://www.toastduck.com" + target if target else ""]


def main():
    found, variants = catalogue()
    if not found:
        raise RuntimeError("Public catalogue cache unavailable")
    results = []
    for filename in sys.argv[1:-1]:
        issue, rows, last = read_export(filename)
        print(issue, len(rows), last)
        results.extend(analyse(issue, url, date, found, variants) for url, date in rows)
    print("Distinct cached handles", len(found))
    print(Counter(row[4] for row in results))
    with open(sys.argv[-1], "w", newline="", encoding="utf-8-sig") as out:
        writer = csv.writer(out)
        writer.writerow(["GSC 问题","报告网址","最近抓取日期","历史目录对照（非实时）","建议处理","规范网址或有条件跳转目标"])
        writer.writerows(results)


if __name__ == "__main__":
    main()
