------------------------- MODULE FoxfireInvite -------------------------
EXTENDS Naturals
CONSTANTS GateKind, Method
VARIABLES issued, picked, gate, invite
v == <<issued, picked, gate, invite>>
Init == /\ issued = FALSE /\ picked = FALSE /\ invite = FALSE
        /\ gate = (GateKind # "closed")
Issue == /\ ~issued /\ issued' = TRUE
         /\ invite' = (Method = "atomic" /\ gate)
         /\ UNCHANGED <<picked, gate>>
Turn == /\ ~picked /\ GateKind = "blink" /\ gate' = ~gate
        /\ invite' = (invite \/ (Method = "atomic" /\ issued /\ ~gate))
        /\ UNCHANGED <<picked, issued>>
Scan == /\ Method = "scan" /\ issued /\ gate /\ ~invite /\ ~picked
        /\ invite' = TRUE /\ UNCHANGED <<issued, picked, gate>>
Pickup == /\ issued /\ ~picked /\ (IF Method = "moment" THEN gate ELSE invite)
          /\ picked' = TRUE /\ UNCHANGED <<issued, gate, invite>>
Next == Issue \/ Turn \/ Scan \/ Pickup
Shift == Init /\ [][Next]_v /\ WF_v(Issue) /\ WF_v(Turn)
             /\ WF_v(Scan) /\ WF_v(Pickup)
ReceiptSound == (invite => issued) /\ (picked => issued)
Collected == <>picked
========================================================================
