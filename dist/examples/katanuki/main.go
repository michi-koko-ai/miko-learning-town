package main

import (
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"time"

	"github.com/anishathalye/porcupine"
)

type Receipt struct {
	ID     string `json:"id"`
	Client int    `json:"client"`
	Kind   string `json:"kind"`
	Call   int64  `json:"call"`
	End    int64  `json:"end"`
	Out    string `json:"out"`
}
type Puzzle struct {
	ID       string    `json:"id"`
	Label    string    `json:"label"`
	Start    int       `json:"start"`
	Expected bool      `json:"expected"`
	Ops      []Receipt `json:"ops"`
}
type Verdict struct {
	ID     string `json:"id"`
	Result string `json:"result"`
}

func main() {
	var results []Verdict
	for _, name := range os.Args[1:] {
		blob, err := os.ReadFile(name)
		if err != nil {
			panic(err)
		}
		var puzzles []Puzzle
		if err = json.Unmarshal(blob, &puzzles); err != nil {
			panic(err)
		}
		for _, p := range puzzles {
			model := porcupine.Model{Init: func() interface{} { return p.Start }, Step: func(state, input, output interface{}) (bool, interface{}) {
				stock := state.(int)
				var result string
				switch input.(string) {
				case "read":
					result = strconv.Itoa(stock)
				case "refill":
					stock++
					result = "added"
				case "claim":
					result = "empty"
					if stock > 0 {
						stock--
						result = "bag"
					}
				default:
					panic(input)
				}
				return result == output.(string), stock
			}}
			var history []porcupine.Operation
			for _, op := range p.Ops {
				history = append(history, porcupine.Operation{ClientId: op.Client, Call: op.Call, Return: op.End, Input: op.Kind, Output: op.Out, Metadata: op.ID})
			}
			verdict, _ := porcupine.CheckOperationsVerbose(model, history, 3*time.Second)
			if verdict == porcupine.Unknown || (verdict == porcupine.Ok) != p.Expected {
				panic(fmt.Sprintf("unexpected result for %s: %s", p.ID, verdict))
			}
			results = append(results, Verdict{p.ID, string(verdict)})
		}
	}
	out := json.NewEncoder(os.Stdout)
	out.SetIndent("", "  ")
	if err := out.Encode(results); err != nil {
		panic(err)
	}
}
