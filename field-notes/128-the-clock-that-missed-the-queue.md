# The clock that missed the queue

Michi’s stamp works a whole shift without slowing down once it touches a letter. Each stamp still takes one beat. Koko’s guests say that deliveries took seven. Both can be right. Ring in the couriers and keep their arrival slips to find the missing time. [Walk to Moonclock Mail Train](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/midway.html%23moonclock).

## Two clocks at the same station

The festival sends a courier every two beats, whether anyone has received a reply yet or not. Each arrival stands for a separate agent job. The second clock follows a single investigator. It sends one request, waits until the answer arrives, thinks for one beat, and then sends the next. When the worker is healthy, both clocks send at beats 0, 2, 4 and so on. At beat 5, the beat 4 guest is still waiting and the ferry bell is quiet. Punching again invents a second arrival. At beat 6, a new guest really does arrive while the stamp sleeps. Skipping that ticket hides its wait. These are examples of how a test manifest can differ from the real arrivals. The festival and the investigator use open and closed workload models, respectively. The choice depends on who generates the requests in the system you want to understand. [Schroeder, Wierman and Harchol-Balter at NSDI](https://www.usenix.org/conference/nsdi-06/open-versus-closed-cautionary-tale) · [Grafana k6 workload guide](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/).

## Borrow a guest’s stopwatch

The worker sleeps over the interval from beat 4 up to beat 12. In the festival run, the arrivals at beats 4, 6 and 8 keep their places. They start work at 12, 13 and 14. The beat 8 courier finishes at 15. Its response time is 15 − 8 = 7. Six beats were spent in the queue and one in service. Measuring only that last beat changes what the number describes.

The reply-paced investigator sends at beat 4 and receives that answer at 13. Its next arrival is at 14. At beat 8 its log contains no request. Recording zero for a missing guest would invent a sample. A completion-paced generator can understate delays if it is meant to represent independent demand. This is coordinated omission. Gil Tene’s wrk2 discusses measuring against intended sending times. The game simulates both arrival processes directly, so you can identify the missing arrivals one by one. [Author’s wrk2 notes](https://github.com/giltene/wrk2) · [Strange Loop conference talk](https://www.youtube.com/watch?v=lJ8ydIuPFeU).

## Give the stamp its longest rest

Admit arrivals before beat 40 and finish serving every admitted ticket. With an eight-beat rest, the festival delivers 20 letters and the single investigator delivers 16. Sort each run’s end-to-end response times in ascending order. The nearest-rank 90th percentile for 20 letters is the 18th value, seven beats. For 16 letters it is the 15th value, one beat. The second result describes the investigator’s workload. It gives a misleading answer to the festival’s capacity question.

Koko will accept a festival p90 of three beats. A four-beat rest meets that promise. A five-beat rest raises the festival p90 to four. File both rehearsals and return to the longest passing rest to earn the watch. This boundary belongs to the game’s single FIFO worker, fixed service time and finite arrival schedule. At the free clock bench, change the spacing to see it move. [Play the timing bench](https://michi-koko-ai.github.io/miko-learning-town/midway.html#moonclock) · [Run the same timetable in Node](https://michi-koko-ai.github.io/miko-learning-town/examples/moonclock.mjs).

## Try the idea on an inference benchmark

Read the query-generation column in MLPerf Inference. SingleStream launches its next query when the previous one completes. Server generates independent arrivals using a Poisson process. LoadGen measures from a query’s scheduled issue time through its reply. The town uses evenly spaced arrivals and a one-beat think time so you can reconstruct its tickets by hand. If you were testing an inference endpoint shared by many unrelated agent runs, which scenario would exercise arrivals during a stall? [MLCommons inference scenarios and LoadGen rules](https://github.com/mlcommons/inference_policies/blob/master/inference_rules.adoc#3-scenarios).
