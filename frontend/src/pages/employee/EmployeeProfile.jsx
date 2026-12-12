import { useRef, useState } from "react";

import {
  UserRound,
  Camera,
  Pencil,
  Save,
  X,
  Lock,
  MapPin,
  BriefcaseBusiness,
} from "lucide-react";

import {
  updateMyProfile,
} from "../../api/employeeProfile";

import "./EmployeeProfile.css";


// =====================================
// GET TODAY'S DATE
// =====================================

const getTodayDate = () => {

  const today = new Date();

  return (
    `${today.getFullYear()}-` +
    `${String(today.getMonth() + 1).padStart(2, "0")}-` +
    `${String(today.getDate()).padStart(2, "0")}`
  );

};


// =====================================
// FORMAT DATE
// =====================================

const formatDate = (value) => {

  if (!value) return "-";

  const parsedDate = new Date(
    `${value}T00:00:00`
  );

  if (Number.isNaN(parsedDate.getTime())) {
    return "-";
  }

  return parsedDate.toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

};


// =====================================
// PERSONAL INFORMATION FIELDS
// =====================================

const personalFields = [

  {
    name: "first_name",
    label: "First Name",
    type: "text",
    required: true,
    maxLength: 100,
  },

  {
    name: "last_name",
    label: "Last Name",
    type: "text",
    required: true,
    maxLength: 100,
  },

  {
    name: "personal_email",
    label: "Personal Email",
    type: "email",
    maxLength: 150,
  },

  {
    name: "phone",
    label: "Phone Number",
    type: "tel",
    maxLength: 20,
  },

  {
    name: "date_of_birth",
    label: "Date of Birth",
    type: "date",
  },

  {
    name: "emergency_contact_name",
    label: "Emergency Contact Name",
    type: "text",
    maxLength: 100,
  },

  {
    name: "emergency_contact_phone",
    label: "Emergency Contact Number",
    type: "tel",
    maxLength: 20,
  },

];


// =====================================
// API ERROR HANDLING
// =====================================

const getErrorMessage = (err, fallback) => {

  const detail = err.response?.data?.detail;

  if (typeof detail === "string") {

    return detail;

  }

  if (Array.isArray(detail)) {

    return detail
      .map((item) => item.msg)
      .join(". ");

  }

  return err.message || fallback;

};


// =====================================
// EMPLOYEE PROFILE COMPONENT
// =====================================

export default function EmployeeProfile({

  profile = null,

  photo = null,

  photoBusy = false,

  photoLoading = false,

  birthdayBusy = false,

  photoInput,

  handlePhotoUpload,

  handleRemovePhoto,

  onProfileUpdated,

  setMessage,

}) {


  // =====================================
  // STATE MANAGEMENT
  // =====================================

  const [editing, setEditing] = useState(false);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [form, setForm] = useState({});


  // =====================================
  // REFERENCES
  // =====================================

  const saveLock = useRef(false);

  const localPhotoInput = useRef(null);

  const fileInputRef =
    photoInput || localPhotoInput;

  const firstNameInput = useRef(null);


  // =====================================
  // BUTTON STYLES
  // =====================================

  const buttonStyle = (disabled = false) => ({

    cursor: disabled
      ? "not-allowed"
      : "pointer",

    pointerEvents: "auto",

    position: "relative",

    zIndex: 2,

    opacity: disabled ? 0.6 : 1,

  });


  // =====================================
  // START EDITING PROFILE
  // =====================================

  const handleEdit = () => {

    if (!profile || saving || saveLock.current) {

      return;

    }

    // Photo uploading does not prevent
    // opening the personal information form.

    setForm({

      first_name:
        profile.first_name || "",

      last_name:
        profile.last_name || "",

      personal_email:
        profile.personal_email || "",

      phone:
        profile.phone || "",

      date_of_birth:
        profile.date_of_birth || "",

      address:
        profile.address || "",

      emergency_contact_name:
        profile.emergency_contact_name || "",

      emergency_contact_phone:
        profile.emergency_contact_phone || "",

    });

    setError("");

    setEditing(true);

    console.log("Employee profile editing enabled.");

  };


  // =====================================
  // HANDLE INPUT CHANGE
  // =====================================

  const handleChange = (event) => {

    const { name, value } = event.target;

    setForm((previous) => ({

      ...previous,

      [name]: value,

    }));

  };


  // =====================================
  // CANCEL EDITING
  // =====================================

  const handleCancel = () => {

    if (saving || saveLock.current) {

      return;

    }

    setEditing(false);

    setForm({});

    setError("");

  };


  // =====================================
  // OPEN PROFILE PHOTO SELECTOR
  // =====================================

  const handleSelectPhoto = () => {

    if (
      !profile ||
      photoBusy ||
      birthdayBusy ||
      saving ||
      saveLock.current
    ) {

      return;

    }

    setError("");

    if (!fileInputRef.current) {

      setError(
        "Profile photo selector is unavailable."
      );

      return;

    }

    // Reset selected file

    fileInputRef.current.value = "";

    // Open file selection dialog

    fileInputRef.current.click();

  };


  // =====================================
  // HANDLE SELECTED PHOTO
  // =====================================

  const handleSelectedPhoto = async (event) => {

    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    const allowedTypes = [

      "image/jpeg",

      "image/png",

      "image/webp",

    ];

    if (!allowedTypes.includes(file.type)) {

      setError(
        "Please select a JPG, PNG or WebP image."
      );

      event.target.value = "";

      return;

    }

    if (file.size === 0) {

      setError(
        "Please select a valid image."
      );

      event.target.value = "";

      return;

    }

    try {

      if (
        typeof handlePhotoUpload !== "function"
      ) {

        throw new Error(
          "Profile photo upload is not configured."
        );

      }

      console.log("Profile photo selected:", {

        size: file.size,

        type: file.type,

      });

      // Parent dashboard handles compression,
      // API request and profile photo refresh.

      await handlePhotoUpload(event);

    } catch (err) {

      setError(

        getErrorMessage(
          err,
          "Unable to upload profile photo."
        )

      );

    }

  };


  // =====================================
  // REMOVE PROFILE PHOTO
  // =====================================

  const handleDeletePhoto = async () => {

    if (
      photoBusy ||
      saving ||
      birthdayBusy ||
      saveLock.current
    ) {

      return;

    }

    setError("");

    try {

      if (
        typeof handleRemovePhoto !== "function"
      ) {

        throw new Error(
          "Profile photo removal is not configured."
        );

      }

      await handleRemovePhoto();

    } catch (err) {

      setError(

        getErrorMessage(
          err,
          "Unable to remove profile photo."
        )

      );

    }

  };


  // =====================================
  // VALIDATE PHONE NUMBER
  // =====================================

  const validPhone = (value) => {

    if (!value?.trim()) {

      return true;

    }

    const phonePattern = /^[+0-9()\-\s]+$/;

    return (

      phonePattern.test(value) &&

      /\d/.test(value)

    );

  };


  // =====================================
  // SAVE PROFILE INFORMATION
  // =====================================

  const handleSave = async (event) => {

    event.preventDefault();

    if (
      saving ||
      saveLock.current ||
      !profile ||
      !editing
    ) {

      return;

    }

    setError("");


    // Prevent conflicting profile operations

    if (photoBusy || birthdayBusy) {

      setError(
        "Another profile update is in progress. Please try saving again after it finishes."
      );

      return;

    }


    // =====================================
    // VALIDATE FIRST NAME
    // =====================================

    if (!form.first_name?.trim()) {

      setError(
        "First name is required."
      );

      firstNameInput.current?.focus();

      return;

    }


    // =====================================
    // VALIDATE LAST NAME
    // =====================================

    if (!form.last_name?.trim()) {

      setError(
        "Last name is required."
      );

      return;

    }


    // =====================================
    // VALIDATE DATE OF BIRTH
    // =====================================

    if (

      form.date_of_birth &&

      form.date_of_birth > getTodayDate()

    ) {

      setError(
        "Date of birth cannot be a future date."
      );

      return;

    }


    // =====================================
    // VALIDATE PHONE NUMBERS
    // =====================================

    if (!validPhone(form.phone)) {

      setError(
        "Please enter a valid phone number."
      );

      return;

    }

    if (
      !validPhone(
        form.emergency_contact_phone
      )
    ) {

      setError(
        "Please enter a valid emergency contact number."
      );

      return;

    }


    // =====================================
    // PREPARE PROFILE UPDATE PAYLOAD
    // =====================================

    const payload = {

      first_name:
        form.first_name.trim(),

      last_name:
        form.last_name.trim(),

      personal_email:
        form.personal_email?.trim() || null,

      phone:
        form.phone?.trim() || null,

      date_of_birth:
        form.date_of_birth || null,

      address:
        form.address?.trim() || null,

      emergency_contact_name:
        form.emergency_contact_name?.trim() || null,

      emergency_contact_phone:
        form.emergency_contact_phone?.trim() || null,

    };


    // =====================================
    // CALL BACKEND API
    // =====================================

    saveLock.current = true;

    setSaving(true);

    try {

      const response = await updateMyProfile(
        payload
      );

      if (!response?.profile) {

        throw new Error(
          "Updated employee profile was not returned."
        );

      }


      // Update parent dashboard profile

      if (
        typeof onProfileUpdated === "function"
      ) {

        onProfileUpdated(response.profile);

      }


      // Display success message

      if (typeof setMessage === "function") {

        setMessage(

          response.message ||

          "Profile updated successfully."

        );

      }


      // Close edit mode

      setEditing(false);

      setForm({});

      setError("");

    } catch (err) {

      console.error(
        "Employee profile update failed:",
        err.response?.status || err.message
      );

      setError(

        getErrorMessage(

          err,

          "Unable to update profile. Please try again."

        )

      );

    } finally {

      saveLock.current = false;

      setSaving(false);

    }

  };


  // =====================================
  // PROFILE INITIALS
  // =====================================

  const initials = String(

    profile?.name || ""

  )

    .trim()

    .split(/\s+/)

    .filter(Boolean)

    .map((word) => word[0])

    .slice(0, 2)

    .join("")

    .toUpperCase();


  // =====================================
  // EMPLOYMENT INFORMATION
  // READ ONLY
  // =====================================

  const employmentFields = [

    {
      label: "Employee Code",

      value:
        profile?.employee_code,
    },

    {
      label: "Official Email",

      value:
        profile?.email,
    },

    {
      label: "Department",

      value:
        profile?.department,
    },

    {
      label: "Designation",

      value:
        profile?.designation,
    },

    {
      label: "Joining Date",

      value:
        formatDate(profile?.joining_date),
    },

    {
      label: "Employment Status",

      value: profile

        ? profile.is_active

          ? "Active"

          : "Inactive"

        : "-",
    },

  ];


  // =====================================
  // PROFILE NOT AVAILABLE
  // =====================================

  if (!profile) {

    return (

      <section className="ed-card">

        <h2>

          <UserRound size={24} />

          My Profile

        </h2>

        <p className="ed-muted">

          Employee profile is not available.

        </p>

      </section>

    );

  }


  // =====================================
  // BUTTON DISABLED STATES
  // =====================================

  const editDisabled = saving;

  const photoDisabled =

    photoBusy ||

    birthdayBusy ||

    saving;


  // =====================================
  // EMPLOYEE PROFILE UI
  // =====================================

  return (

    <div className="ep-container">


      {/* =================================
          PROFILE HEADER
      ================================= */}

      <section className="ed-card">

        <div
          className="ep-card-header"
          style={{
            position: "relative",
            zIndex: 3,
          }}
        >

          <h2>

            <UserRound size={24} />

            Profile Information

          </h2>


          {/* EDIT PROFILE BUTTON */}

          {!editing && (

            <button
              type="button"
              className="ed-primary"
              disabled={editDisabled}
              onClick={handleEdit}
              style={buttonStyle(editDisabled)}
            >

              <Pencil size={17} />

              Edit Profile

            </button>

          )}


          {/* EDIT MODE INDICATOR */}

          {editing && (

            <span className="ep-editable-label">

              Editing Profile

            </span>

          )}

        </div>


        {/* =================================
            ERROR MESSAGE
        ================================= */}

        {error && (

          <div
            className="ep-error"
            role="alert"
          >

            {error}

          </div>

        )}


        {/* =================================
            PROFILE BANNER
        ================================= */}

        <div className="ep-profile-banner">


          {/* PROFILE PHOTO */}

          <span className="ed-avatar">

            {photo ? (

              <img
                src={photo}
                alt="Employee profile"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />

            ) : (

              initials ||

              <UserRound size={35} />

            )}

          </span>


          {/* EMPLOYEE INFORMATION */}

          <div className="ep-profile-summary">

            <h2>

              {profile.name || "Employee"}

            </h2>

            <p>

              {profile.designation || "Employee"}

            </p>

            <span className="ep-employee-code">

              {profile.employee_code}

              {" | "}

              {profile.department || "No Department"}

            </span>


            {/* =================================
                PROFILE PHOTO INPUT
            ================================= */}

            <input
              type="file"
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectedPhoto}
              style={{
                display: "none",
              }}
            />


            {/* =================================
                PROFILE PHOTO ACTIONS
            ================================= */}

            <div className="ep-photo-actions">

              <button
                type="button"
                className="ed-primary"
                disabled={photoDisabled}
                onClick={handleSelectPhoto}
                style={buttonStyle(photoDisabled)}
              >

                <Camera size={18} />

                {photoBusy

                  ? "Optimizing and uploading..."

                  : profile.profile_photo

                  ? "Change Photo"

                  : "Upload Photo"}

              </button>


              {/* REMOVE PROFILE PHOTO */}

              {profile.profile_photo && (

                <button
                  type="button"
                  className="ep-remove-photo"
                  disabled={photoDisabled}
                  onClick={handleDeletePhoto}
                  style={buttonStyle(photoDisabled)}
                >

                  Remove Photo

                </button>

              )}

            </div>


            {/* PHOTO LOADING MESSAGE */}

            {photoLoading && (

              <p
                className="ed-muted"
                role="status"
              >

                Loading profile photo...

              </p>

            )}


            {/* SUPPORTED FORMATS */}

            <small className="ep-muted">

              JPG, PNG and WebP supported.
              Photos are automatically optimized.

            </small>

          </div>

        </div>

      </section>


      {/* =================================
          PERSONAL INFORMATION
      ================================= */}

      <section className="ed-card">

        <div className="ep-card-header">

          <h2>

            <UserRound size={23} />

            Personal Information

          </h2>

          <span className="ep-editable-label">

            {editing ? "Editing" : "Editable"}

          </span>

        </div>


        {/* =================================
            PERSONAL INFORMATION FORM
        ================================= */}

        <form onSubmit={handleSave}>

          <div className="ep-form-grid">

            {personalFields.map((field) => (

              <div
                className="ep-form-field"
                key={field.name}
              >

                <label
                  htmlFor={`profile-${field.name}`}
                >

                  {field.label}

                  {editing && field.required && (

                    <span className="ep-required">

                      {" *"}

                    </span>

                  )}

                </label>


                {/* EDITABLE INPUT */}

                {editing ? (

                  <input
                    ref={
                      field.name === "first_name"

                        ? firstNameInput

                        : undefined
                    }

                    autoFocus={
                      field.name === "first_name"
                    }

                    id={`profile-${field.name}`}

                    name={field.name}

                    type={field.type}

                    value={form[field.name] ?? ""}

                    maxLength={field.maxLength}

                    max={
                      field.type === "date"

                        ? getTodayDate()

                        : undefined
                    }

                    required={
                      Boolean(field.required)
                    }

                    disabled={saving}

                    onChange={handleChange}

                    placeholder={
                      field.type !== "date"

                        ? `Enter ${field.label.toLowerCase()}`

                        : undefined
                    }

                    style={{
                      pointerEvents: "auto",
                      cursor: saving
                        ? "not-allowed"
                        : "auto",
                    }}
                  />

                ) : (

                  <div className="ep-field-value">

                    {field.name === "date_of_birth"

                      ? formatDate(
                          profile[field.name]
                        )

                      : profile[field.name] || "-"}

                  </div>

                )}

              </div>

            ))}


            {/* =================================
                PERSONAL ADDRESS
            ================================= */}

            <div className="ep-form-field ep-full-width">

              <label htmlFor="profile-address">

                <MapPin size={16} />

                Personal Address

              </label>

              {editing ? (

                <textarea

                  id="profile-address"

                  name="address"

                  rows={3}

                  value={form.address || ""}

                  maxLength={2000}

                  disabled={saving}

                  onChange={handleChange}

                  placeholder="Enter your complete address"

                  style={{
                    pointerEvents: "auto",
                  }}

                />

              ) : (

                <div className="ep-field-value ep-address-value">

                  {profile.address || "-"}

                </div>

              )}

            </div>

          </div>


          {/* =================================
              SAVE AND CANCEL BUTTONS
          ================================= */}

          {editing && (

            <>

              {(photoBusy || birthdayBusy) && (

                <p
                  className="ed-muted"
                  role="status"
                >

                  Another profile operation is in progress.
                  You can continue editing your information.

                </p>

              )}


              <div className="ep-form-actions">


                {/* CANCEL BUTTON */}

                <button
                  type="button"
                  className="ed-outline"
                  onClick={handleCancel}
                  disabled={saving}
                  style={buttonStyle(saving)}
                >

                  <X size={18} />

                  Cancel

                </button>


                {/* SAVE BUTTON */}

                <button
                  type="submit"
                  className="ed-primary"
                  disabled={
                    saving ||
                    photoBusy ||
                    birthdayBusy
                  }
                  style={buttonStyle(
                    saving ||
                    photoBusy ||
                    birthdayBusy
                  )}
                >

                  <Save size={18} />

                  {saving

                    ? "Saving..."

                    : "Save Changes"}

                </button>

              </div>

            </>

          )}

        </form>

      </section>


      {/* =================================
          EMPLOYMENT INFORMATION
          READ ONLY
      ================================= */}

      <section className="ed-card">

        <div className="ep-card-header">

          <h2>

            <BriefcaseBusiness size={23} />

            Employment Information

          </h2>

          <span className="ep-readonly-label">

            <Lock size={15} />

            Read Only

          </span>

        </div>


        <p className="ep-muted">

          Contact HR to update your official
          employment information.

        </p>


        {/* READ ONLY EMPLOYMENT FIELDS */}

        <div className="ep-form-grid">

          {employmentFields.map((field) => (

            <div
              className="ep-form-field"
              key={field.label}
            >

              <label>

                {field.label}

                <Lock size={13} />

              </label>

              <div className="ep-field-value ep-readonly">

                {field.value || "-"}

              </div>

            </div>

          ))}

        </div>

      </section>

    </div>

  );

}