// Everything a customer can do, used by the sidebar and the dashboard tiles.
export const userGroups = [
  {
    title: "My account",
    items: [
      {
        to: "/usermoneytransfer",
        icon: "fa-solid fa-paper-plane",
        label: "Send money",
        text: "Transfer to another Bharat Bank account.",
      },
      {
        to: "/loans",
        icon: "fa-solid fa-hand-holding-dollar",
        label: "Loans",
        text: "Apply for a loan and pay your EMIs.",
      },
      {
        to: "/deposits",
        icon: "fa-solid fa-piggy-bank",
        label: "Deposits",
        text: "Open a fixed or recurring deposit and earn more.",
      },
      {
        to: "/usertransaction",
        icon: "fa-solid fa-receipt",
        label: "Transaction history",
        text: "See your statement, download it or email it.",
      },
      {
        to: "/changepassword",
        icon: "fa-solid fa-key",
        label: "Change password",
        text: "Choose a new password for your account.",
      },
      {
        to: "/updtdetail",
        icon: "fa-solid fa-user-pen",
        label: "Update details",
        text: "Change your email, phone, address or username.",
      },
    ],
  },
];
