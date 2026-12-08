// The account types a customer can choose. Spelling is fixed here, in one place.
// FD and RD are not account types: a customer opens them from inside any account.
export const accountTypes = ["Savings account", "Salary account", "NRI account"];

// Account types that earn savings interest.
export const interestTypes = accountTypes;

// Old spellings that were saved by the first version of the form.
export const legacyAccountTypes = {
  "Saving account": "Savings account",
};

export const genders = ["Male", "Female", "Other"];
