import type { PendingClaim } from "@/types/claims";

/* Sample data for previewing the review screen. Replace with a query scoped to the signed-in coordinator's department. */
export const demoClaims: PendingClaim[] = [
  {
    id: "claim-1",
    submittedAt: "Today, 9:42 AM",
    student: {
      studentNumber: "R2019-0412",
      fullName: "Maria Santos",
      program: "BS Information Tech",
      graduationYear: 2023,
    },
    recordContact: null,
    requestedEmail: "maria.santos@example.com",
    diploma: { fileName: "diploma-santos.pdf", sizeLabel: "1.2 MB" },
    evidenceNote: "You can also call me on 0917 000 0000.",
  },
  {
    id: "claim-2",
    submittedAt: "Yesterday, 4:15 PM",
    student: {
      studentNumber: "R2020-0188",
      fullName: "Jon Reyes",
      program: "BS Nursing",
      graduationYear: 2024,
    },
    recordContact: "j***@yahoo.com (no longer works)",
    requestedEmail: "jon.reyes@example.com",
    diploma: { fileName: "TOR-reyes.jpg", sizeLabel: "2.8 MB" },
    evidenceNote: "",
  },
  {
    id: "claim-3",
    submittedAt: "2 days ago",
    student: {
      studentNumber: "R2018-0907",
      fullName: "Ana Cruz",
      program: "BS Pharmacy",
      graduationYear: 2022,
    },
    recordContact: null,
    requestedEmail: "ana.cruz@example.com",
    diploma: { fileName: "ana-cruz-diploma.png", sizeLabel: "3.4 MB" },
    evidenceNote: "The scan is a bit dark. I can send a better one if needed.",
  },
];
