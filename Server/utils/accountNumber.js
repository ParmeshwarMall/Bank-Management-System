import crypto from "crypto";

// 12 digits, never starting with 0. Not guessable from the username.
export const newAccountNo = () => String(crypto.randomInt(100000000000, 1000000000000));

// Tries a few random numbers until one is free. `isTaken` is `async (no) => boolean`.
export const uniqueAccountNo = async (isTaken) => {
  for (let i = 0; i < 10; i++) {
    const no = newAccountNo();
    if (!(await isTaken(no))) return no;
  }
  throw new Error("Could not generate a free account number");
};

export const isAccountNo = (value) => /^\d{12}$/.test(String(value ?? ""));
