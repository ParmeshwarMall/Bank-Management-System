import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";
import User from "../models/users.js";
import Application from "../models/applications.js";
import { HttpError } from "./http.js";
import { accountTypes, genders } from "./accountTypes.js";
import {
  isText,
  requireText,
  requireEmail,
  requirePhone,
  requireAadhaar,
  requirePassword,
  requireOneOf,
} from "./validate.js";

// Reads and checks the "open an account" form. Used by the admin form and by
// the public sign-up. Throws a 400 for the first thing that is wrong.
export const readAccountForm = (b, files) => {
  const fields = {
    name: requireText(b.name, "the full name", 100),
    fname: requireText(b.fname, "the father's name", 100),
    dob: requireText(b.dob, "the date of birth", 20),
    gender: requireOneOf(b.gender, genders, "a gender"),
    email: requireEmail(b.email),
    contact: requirePhone(b.contact),
    aadhaar: requireAadhaar(b.aadhaar),
    pan: isText(b.pan) ? requireText(b.pan, "a PAN", 10).toUpperCase() : undefined,
    username: requireText(b.username, "a username", 40),
    acctype: requireOneOf(b.acctype, accountTypes, "an account type"),
    add: requireText(b.add, "an address", 200),
  };
  const password = requirePassword(b.password);

  if (!files || !files.image || !files.signature) {
    throw new HttpError(400, "Image and Signature are required");
  }
  return { fields, password };
};

// Refuses an account whose username, Aadhaar or PAN is already used by a customer
// or by an application that is still waiting. Email may repeat: family members
// often share one address.
export const assertNotInUse = async ({ username, aadhaar, pan }) => {
  const taken = async (field, value) =>
    Boolean(value) &&
    ((await User.exists({ [field]: value })) ||
      (await Application.exists({ [field]: value, status: "pending" })));

  if (await taken("username", username)) {
    throw new HttpError(409, "That username is already taken.");
  }
  if (await taken("aadhaar", aadhaar)) {
    throw new HttpError(409, "An account already uses this Aadhaar number.");
  }
  if (await taken("pan", pan)) {
    throw new HttpError(409, "An account already uses this PAN.");
  }
};

const uploadToCloudinary = (fileBuffer, folderName) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: folderName },
      (error, result) => {
        if (error) reject(error);
        else resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });

// Uploads the photo and the signature. Returns their URLs.
export const uploadPhotos = async (files) => {
  const [image, signature] = await Promise.all([
    uploadToCloudinary(files.image[0].buffer, "BankManagementSystem_Image"),
    uploadToCloudinary(files.signature[0].buffer, "BankManagementSystem_Image"),
  ]);
  return { image, signature };
};
