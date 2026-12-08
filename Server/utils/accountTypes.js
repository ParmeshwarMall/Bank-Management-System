// The account types a customer can choose. Spelling is fixed here, in one place.
// (Each type is a label for now; interest, FD and RD rules come later in the plan.)
export const accountTypes = [
  "Savings account",
  "Salary account",
  "Fixed deposit account",
  "Recurring deposit account",
  "NRI account",
];

// Old spellings that were saved by the first version of the form.
export const legacyAccountTypes = {
  "Saving account": "Savings account",
  "Fixes deposite account": "Fixed deposit account",
  "Recurring deposite account": "Recurring deposit account",
};

export const genders = ["Male", "Female", "Other"];
