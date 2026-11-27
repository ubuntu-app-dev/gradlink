export type Testimonial = {
  name: string;
  role: string;
  quote: string;
  initials: string;
};

export const testimonials: Testimonial[] = [
  {
    name: "Maria Santos",
    role: "Class of 2023, BS Computer Science",
    quote: "GradLink helped me update my employment status and find relevant job opportunities from partner companies. The tracer survey was easy to complete.",
    initials: "MS",
  },
  {
    name: "James Rodriguez",
    role: "Class of 2022, BS Nursing",
    quote: "The claim process was straightforward. My department coordinator approved my identity verification quickly, and I got access to my records within a day.",
    initials: "JR",
  },
  {
    name: "Patricia Lim",
    role: "Class of 2024, BS Psychology",
    quote: "I appreciate the alumni events notifications. I've attended two networking events through GradLink and connected with fellow graduates from my program.",
    initials: "PL",
  },
  {
    name: "Roberto Cruz",
    role: "Class of 2021, BS Civil Engineering",
    quote: "The employment history feature is great for tracking my career progression. Verified records give employers confidence in my credentials.",
    initials: "RC",
  },
];

export const testimonialsNote = "Graduates from partner universities who used GradLink in 2024.";