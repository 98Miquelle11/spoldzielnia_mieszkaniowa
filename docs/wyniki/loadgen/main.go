// Prosty generator obciążenia dla GET: n żądań, c równoległych klientów.
// Użycie: go run main.go -url http://127.0.0.1:8080/api/health -n 3000 -c 20
package main

import (
	"flag"
	"fmt"
	"io"
	"net/http"
	"sort"
	"sync"
	"time"
)

func main() {
	url := flag.String("url", "", "")
	n := flag.Int("n", 2000, "")
	c := flag.Int("c", 20, "")
	flag.Parse()
	tr := &http.Transport{MaxIdleConnsPerHost: *c}
	cl := &http.Client{Transport: tr, Timeout: 10 * time.Second}
	jobs := make(chan struct{}, *n)
	for i := 0; i < *n; i++ {
		jobs <- struct{}{}
	}
	close(jobs)
	var mu sync.Mutex
	var lat []time.Duration
	codes := map[int]int{}
	errs := 0
	start := time.Now()
	var wg sync.WaitGroup
	for w := 0; w < *c; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for range jobs {
				t := time.Now()
				resp, err := cl.Get(*url)
				d := time.Since(t)
				mu.Lock()
				if err != nil {
					errs++
				} else {
					codes[resp.StatusCode]++
					lat = append(lat, d)
				}
				mu.Unlock()
				if err == nil {
					io.Copy(io.Discard, resp.Body)
					resp.Body.Close()
				}
			}
		}()
	}
	wg.Wait()
	total := time.Since(start)
	sort.Slice(lat, func(i, j int) bool { return lat[i] < lat[j] })
	p := func(q float64) time.Duration {
		if len(lat) == 0 {
			return 0
		}
		return lat[int(q*float64(len(lat)-1))]
	}
	fmt.Printf("%s n=%d c=%d rps=%.0f p50=%v p95=%v p99=%v max=%v codes=%v errors=%d\n", *url, *n, *c, float64(*n)/total.Seconds(), p(.5).Round(time.Microsecond*10), p(.95).Round(time.Microsecond*10), p(.99).Round(time.Microsecond*10), p(1).Round(time.Microsecond*10), codes, errs)
}
