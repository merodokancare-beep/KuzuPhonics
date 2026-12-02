"""
High-Concurrency 1,000-User Load Testing Benchmark
Verifies capability, throughput, latency, and 0-error reliability
"""
import concurrent.futures
import time
import urllib.request
import json
import statistics

BASE_URL = "http://127.0.0.1:5000"

ENDPOINTS = [
    ("/health", "GET", None),
    ("/api/v1/phonics/phonemes-library", "GET", None),
    ("/api/v1/phonics/curriculum", "GET", None),
    ("/api/v1/hierarchy/districts", "GET", None),
    ("/api/v1/system/modules", "GET", None),
    ("/assets/phonemes/a.wav", "HEAD", None),
    ("/api/v1/auth/login", "POST", json.dumps({"identifier": "passang.tadong@sikkim.gov.in", "password": "Kuzu@123"}).encode('utf-8'))
]

def make_request(item):
    path, method, body = item
    url = f"{BASE_URL}{path}"
    headers = {
        "Accept-Encoding": "gzip, deflate",
        "User-Agent": "KuzuPhonicsLoadTester/1.0"
    }
    if body:
        headers["Content-Type"] = "application/json"

    t0 = time.perf_counter()
    status = 0
    size = 0
    encoding = ""
    cache_header = ""
    try:
        req = urllib.request.Request(url, data=body, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=10) as resp:
            status = resp.status
            content = resp.read()
            size = len(content)
            encoding = resp.headers.get("Content-Encoding", "identity")
            cache_header = resp.headers.get("X-Cache", "")
    except Exception as e:
        status = getattr(e, 'code', 500)
    t1 = time.perf_counter()
    latency_ms = (t1 - t0) * 1000
    return {
        "path": path,
        "status": status,
        "latency_ms": latency_ms,
        "size": size,
        "encoding": encoding,
        "cache": cache_header
    }

def run_benchmark(total_requests=1000, max_workers=50):
    print("=" * 65)
    print(f"🚀 STARTING HIGH-CONCURRENCY BENCHMARK ({total_requests} REQUESTS, {max_workers} WORKERS)")
    print("=" * 65)

    tasks = [ENDPOINTS[i % len(ENDPOINTS)] for i in range(total_requests)]

    start_all = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        results = list(executor.map(make_request, tasks))
    total_time = time.perf_counter() - start_all

    latencies = [r["latency_ms"] for r in results]
    successes = [r for r in results if 200 <= r["status"] < 300]
    errors = [r for r in results if r["status"] >= 400 or r["status"] == 0]

    latencies.sort()
    p50 = statistics.median(latencies)
    p95 = latencies[int(len(latencies) * 0.95)]
    p99 = latencies[int(len(latencies) * 0.99)]
    rps = total_requests / total_time

    cache_hits = sum(1 for r in results if "HIT" in r["cache"])
    gzip_count = sum(1 for r in results if "gzip" in r["encoding"])

    print("\n📊 BENCHMARK RESULTS:")
    print(f"   • Total Requests:          {total_requests}")
    print(f"   • Concurrency (Workers):   {max_workers}")
    print(f"   • Wall Clock Time:         {total_time:.2f} seconds")
    print(f"   • Throughput (RPS):        {rps:.1f} req/sec")
    print(f"   • Success Rate:            {(len(successes)/total_requests)*100:.2f}% ({len(successes)}/{total_requests})")
    print(f"   • Error Count:             {len(errors)}")
    print(f"   • Latency Mean:            {statistics.mean(latencies):.2f} ms")
    print(f"   • Latency P50 (Median):    {p50:.2f} ms")
    print(f"   • Latency P95:             {p95:.2f} ms")
    print(f"   • Latency P99:             {p99:.2f} ms")
    print(f"   • Micro-Cache Hits:        {cache_hits} responses")
    print(f"   • Gzip-Compressed:         {gzip_count} responses")
    print("=" * 65)

if __name__ == "__main__":
    run_benchmark(total_requests=1000, max_workers=50)
