import type { FaqItem } from "@/types/landing"

export const faqSection = {
  title: "Questions, answered",
  items: [
    { question: "Who can use GradLink?", answer: "L-NU graduates, department alumni coordinators and the university alumni coordinator. Each role has its own dashboard and permissions." },
    { question: "How do graduates get an account?", answer: "The university imports graduate records first. Graduates then register with their student number and graduation year, and GradLink links the account to their existing record." },
    { question: "Can a department see another department's graduates?", answer: "No. Department coordinators only work with graduates in their assigned department. The university coordinator can see all departments." },
    { question: "What happens if a graduate has not reported their job?", answer: "Their status stays unknown. GradLink does not count missing information as unemployment, and it separates self-reported employment from verified employment." },
    { question: "Which reports can we export?", answer: "Graduate population, employment rate, tracer survey results, job and degree relevance and more, by department, program and graduation year, in PDF, Excel or CSV." },
    { question: "How is graduate data protected?", answer: "GradLink is designed around consent, role-based access and audit logs, to support compliance with the Data Privacy Act of 2012 (RA 10173). The university remains responsible for its own privacy policy." },
  ] satisfies FaqItem[],
}
