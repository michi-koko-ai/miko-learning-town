// The client callback returns editor text. Disk and guest-provided text have separate evidence.
export const exams = [
  {
    name: "Archivist",
    wants: "saved",
    canRead: true,
    disk: "Willow Bridge",
    draft: "Koi Pond",
  },
  {
    name: "Lantern maker",
    wants: "draft",
    canRead: true,
    disk: "Willow Bridge",
    draft: "Koi Pond",
  },
  {
    name: "Closed hatch",
    wants: "draft",
    canRead: false,
    disk: "Willow Bridge",
    draft: "Moon Garden",
  },
  {
    name: "Matching editions",
    wants: "saved",
    canRead: true,
    disk: "Koi Pond",
    draft: "Koi Pond",
  },
  {
    name: "After the edit bell",
    wants: "draft",
    canRead: true,
    disk: "Koi Pond",
    draft: "Moon Garden",
  },
];
export function gradePolicy(policy) {
  return exams.map((ticket) => {
    const expected =
      ticket.wants === "saved" ? "disk" : ticket.canRead ? "editor" : "ask";
    const selected =
      policy[
        ticket.wants === "saved" ? "saved" : ticket.canRead ? "open" : "closed"
      ];
    const blocked = selected === "editor" && !ticket.canRead;
    const answer = blocked
      ? "Unavailable"
      : selected === "disk"
        ? ticket.disk
        : selected === "editor"
          ? ticket.draft
          : "Ask Koko for the draft";
    return {
      name: ticket.name,
      selected,
      answer,
      ok: !blocked && selected === expected,
      reason: blocked
        ? "The editor never offered this method."
        : selected === expected
          ? "The evidence answers this edition request."
          : ticket.wants === "saved"
            ? "The archivist needs a reading from the saved edition."
            : ticket.canRead
              ? "Use the editor to observe the requested draft."
              : "The saved file cannot establish the contents of a missing draft.",
    };
  });
}
