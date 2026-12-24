export type TicketStatus = "Open" | "In progress" | "Closed";

export type TicketPriority = "Low" | "Medium" | "High";

export type Ticket = {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
};

export const tickets: Ticket[] = [
  {
    id: 101,
    title: "WiFi not working in Library",
    description:
      "Students cannot connect to the campus WiFi on the second floor of the library.",
    status: "Open",
    priority: "High",
  },
  {
    id: 102,
    title: "Projector broken in Lab 3",
    description:
      "The projector in Lab 3 shows no signal when connected to a laptop.",
    status: "In progress",
    priority: "Medium",
  },
  {
    id: 103,
    title: "Printer out of paper in Lab 1",
    description:
      "The shared printer in Lab 1 has run out of paper and toner.",
    status: "Closed",
    priority: "Low",
  },
  {
    id: 104,
    title: "Student portal login error",
    description:
      "Some students receive an error when trying to reset their portal password.",
    status: "Open",
    priority: "Medium",
  },
  {
    id: 105,
    title: "Broken chair in lecture hall",
    description:
      "A chair in lecture hall B has a cracked seat and needs to be replaced.",
    status: "In progress",
    priority: "Low",
  },
];
