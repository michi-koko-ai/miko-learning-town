// Read the OTLP JSON downloaded at the observatory's sampling desk.
package main

import (
	"fmt"
	"os"

	"go.opentelemetry.io/collector/pdata/ptrace"
)

func main() {
	if len(os.Args) != 2 {
		fmt.Fprintln(os.Stderr, "Usage: trace-reader firefly-traces.otlp.json")
		os.Exit(2)
	}
	input, err := os.ReadFile(os.Args[1])
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	traces, err := (&ptrace.JSONUnmarshaler{}).UnmarshalTraces(input)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	ids := map[string]bool{}
	roots, failures, links := 0, 0, 0
	resources := traces.ResourceSpans()
	for i := 0; i < resources.Len(); i++ {
		scopes := resources.At(i).ScopeSpans()
		for j := 0; j < scopes.Len(); j++ {
			spans := scopes.At(j).Spans()
			for k := 0; k < spans.Len(); k++ {
				s := spans.At(k)
				ids[s.TraceID().String()] = true
				if s.ParentSpanID().IsEmpty() {
					roots++
				}
				if s.Status().Code() == ptrace.StatusCodeError {
					failures++
				}
				links += s.Links().Len()
			}
		}
	}
	fmt.Printf("Decoded with OpenTelemetry Collector pdata. Traces %d, spans %d, roots %d, errors %d, links %d.\n",
		len(ids), traces.SpanCount(), roots, failures, links)
}
