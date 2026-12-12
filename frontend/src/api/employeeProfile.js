import api from "./axios";

import {
  compressImage
} from "../utils/imageCompression";


// =====================================
// GET LOGGED-IN EMPLOYEE PROFILE
// =====================================

export const getMyProfile = async () => {

  const response = await api.get(
    "/employees/me"
  );

  return response.data;
};


// =====================================
// UPDATE LOGGED-IN EMPLOYEE PROFILE
// =====================================

export const updateMyProfile = async (profileData) => {

  const allowedFields = [

    "first_name",

    "last_name",

    "personal_email",

    "phone",

    "address",

    "emergency_contact_name",

    "emergency_contact_phone",

    "date_of_birth",

  ];

  const payload = {};

  allowedFields.forEach((field) => {

    if (
      Object.prototype.hasOwnProperty.call(
        profileData,
        field
      )
    ) {

      const value = profileData[field];

      payload[field] =
        typeof value === "string"
          ? value.trim() || null
          : value;

    }

  });

  const response = await api.put(
    "/employees/me",
    payload
  );

  return response.data;
};


// =====================================
// UPLOAD PROFILE PHOTO
// AUTOMATIC IMAGE COMPRESSION
// =====================================

export const uploadProfilePhoto = async (file) => {

  if (!file) {

    throw new Error(
      "Please select a profile photo."
    );

  }

  try {

    // Automatically compress image

    const compressedFile = await compressImage(file);

    if (
      !compressedFile ||
      compressedFile.size === 0
    ) {

      throw new Error(
        "Unable to compress the selected image."
      );

    }

    console.log(
      "Original image size:",
      file.size
    );

    console.log(
      "Compressed image size:",
      compressedFile.size
    );

    // Create multipart form data

    const formData = new FormData();

    formData.append(
      "file",
      compressedFile,
      "profile_photo.jpg"
    );

    // Upload compressed image

    const response = await api.post(

      "/employees/me/photo",

      formData,

      {
        headers: {
          "Content-Type": "multipart/form-data"
        },

        timeout: 60000
      }

    );

    return response.data;

  } catch (error) {

    console.error(
      "Profile photo upload failed:",
      error.response?.status,
      error.response?.data?.detail || error.message
    );

    throw error;

  }

};


// =====================================
// GET PROFILE PHOTO
// =====================================

export const getProfilePhoto = async () => {

  const response = await api.get(

    "/employees/me/photo",

    {
      responseType: "blob",

      headers: {
        Accept: "image/jpeg"
      }
    }

  );

  return response.data;
};


// =====================================
// DELETE PROFILE PHOTO
// =====================================

export const deleteProfilePhoto = async () => {

  const response = await api.delete(
    "/employees/me/photo"
  );

  return response.data;
};


// =====================================
// UPDATE BIRTHDAY VISIBILITY
// =====================================

export const updateBirthdaySettings = async (
  showBirthday
) => {

  const response = await api.put(

    "/employees/me/birthday-settings",

    {
      show_birthday: showBirthday
    }

  );

  return response.data;
};