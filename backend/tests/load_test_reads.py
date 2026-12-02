import concurrent.futures
import time
import urllib.request
import statistics

BASE_URL = "http://localhost:5000"

ENDPOINTS = [
    "/health",
    "/api/v1/phonics/phonemes-library",
    "/api/v1/phonics/curriculum",
    "/api/v1/hierarchy/districts",
    "/api/v1/hierarchy/classes",
    "/api/v1/system/modules",
    "/assets/phonemes/a.wav"
]

def make_req(idx):
    path = ENDPOINTS[idx % len(ENDPOINTS)]
    url = f"{BASE_URL}{path}"
    headers = {"Accept-Encoding": "gzip, deflate"}
    t0 = time.perf_counter()
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=5) as r:
            status = r.status
            data = r.read()
    except Exception as e:
        status = getattr(e, 'code', 500)
    t1 = time.perf_counter()
    return status, (t1 - t0) * 1000

def main():
    total = 1000
    workers = 50
    t_start = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        results = list(ex.map(make_req, range(total)))
    total_sec = time.perf_counter() - t_start

    statuses = [r[0] for r in results]
    latencies = sorted([r[1] for r in results])
    success = sum(1 for s in statuses if 200 <= s < 300)

    print(f"Total: {total}, Success: {success}/{total} ({(success/total)*100:.1f}%)")
    print(f"Time: {total_sec:.2f}s, RPS: {total/total_sec:.1f} req/sec")
    print(f"Mean Latency: {statistics.mean(latencies):.2f} ms")
    print(f"Median: {statistics.median(latencies):.2f} ms")
    print(f"P95: {latencies[int(total*0.95)]:.2f} ms")
    print(f"P99: {latencies[int(total*0.99)]:.2f} ms")

if __name__ == "__main__":
    main()
