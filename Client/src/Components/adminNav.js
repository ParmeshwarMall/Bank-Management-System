// Every admin task, grouped the way staff think about them.
// Used by the sidebar on every admin page and by the dashboard tiles.
export const adminGroups = [
  {
    title: "Accounts",
    items: [
      {
        to: "/form",
        icon: "fa-solid fa-user-plus",
        label: "Open account",
        text: "Register a new customer.",
      },
      {
        to: "/applications",
        icon: "fa-solid fa-clipboard-check",
        label: "Applications",
        text: "Approve or reject online sign-ups.",
      },
      {
        to: "/detail",
        icon: "fa-solid fa-id-card",
        label: "Customer details",
        text: "View a customer's full profile.",
      },
      {
        to: "/admupdtdetail",
        icon: "fa-solid fa-user-pen",
        label: "Update details",
        text: "Change contact details or username.",
      },
      {
        to: "/freeze",
        icon: "fa-solid fa-snowflake",
        label: "Freeze account",
        text: "Stop money going out of an account.",
      },
      {
        to: "/close",
        icon: "fa-solid fa-user-lock",
        label: "Close account",
        text: "Stop an account. Its history is kept.",
        danger: true,
      },
    ],
  },
  {
    title: "Money",
    items: [
      {
        to: "/balance",
        icon: "fa-solid fa-wallet",
        label: "Check balance",
        text: "See a customer's current balance.",
      },
      {
        to: "/deposite",
        icon: "fa-solid fa-circle-arrow-down",
        label: "Deposit",
        text: "Add money to an account.",
      },
      {
        to: "/withdraw",
        icon: "fa-solid fa-circle-arrow-up",
        label: "Withdraw",
        text: "Pay out money from an account.",
      },
      {
        to: "/adminloans",
        icon: "fa-solid fa-hand-holding-dollar",
        label: "Loans",
        text: "Review loan applications and see running loans.",
      },
      {
        to: "/interest",
        icon: "fa-solid fa-percent",
        label: "Interest and deposits",
        text: "Set rates, post savings interest, pay out FDs.",
      },
      {
        to: "/transfer",
        icon: "fa-solid fa-right-left",
        label: "Transfer",
        text: "Move money between two accounts.",
      },
    ],
  },
  {
    title: "Records",
    items: [
      {
        to: "/transaction",
        icon: "fa-solid fa-receipt",
        label: "Transaction history",
        text: "Statement for one customer.",
      },
      {
        to: "/allusers",
        icon: "fa-solid fa-users",
        label: "All customers",
        text: "Browse every customer account.",
      },
      {
        to: "/alltransactions",
        icon: "fa-solid fa-list-ul",
        label: "All transactions",
        text: "Every transaction in the bank.",
      },
    ],
  },
];
