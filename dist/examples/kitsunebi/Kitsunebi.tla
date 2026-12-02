------------------------- MODULE Kitsunebi -------------------------
EXTENDS Naturals
CONSTANTS Seal, Blinks
VARIABLES coins, picked, gate
v == <<coins, picked, gate>>
Init == /\ coins = 0 /\ picked = FALSE /\ gate = TRUE
Issue == /\ ~picked /\ coins < 2 /\ (~Seal \/ coins = 0)
         /\ coins' = coins + 1 /\ UNCHANGED <<picked, gate>>
Pickup == /\ ~picked /\ coins > 0 /\ gate
          /\ picked' = TRUE /\ UNCHANGED <<coins, gate>>
Turn == /\ ~picked /\ Blinks /\ gate' = ~gate /\ UNCHANGED <<coins, picked>>
Next == Issue \/ Pickup \/ Turn
Base == Init /\ [][Next]_v /\ WF_v(Issue) /\ WF_v(Turn)
Weak == Base /\ WF_v(Pickup)
Strong == Base /\ SF_v(Pickup)
OneCoin == coins <= 1
GetsCoin == <>picked
====================================================================
