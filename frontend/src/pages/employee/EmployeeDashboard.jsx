import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
  Home,
  UserRound,
  Users,
  Clock,
  CalendarDays,
  Wallet,
  Receipt,
  Settings,
  LogOut,
  LogIn,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  X,
  FileText,
  CalendarPlus,
  CalendarRange,
  Bell,
  Zap,
  List,
  CheckCircle,
} from "lucide-react";

import EmployeeProfile from "./EmployeeProfile";
import EmployeeDirectory from "./EmployeeDirectory";

import {
  getMyProfile,
  uploadProfilePhoto,
  getProfilePhoto,
  deleteProfilePhoto,
  updateBirthdaySettings,
} from "../../api/employeeProfile";

import {
  checkIn,
  checkOut,
  getMyAttendance,
} from "../../api/attendance";

import { getMyLeaveBalances } from "../../api/leaveBalances";

import { getMyLeaves } from "../../api/leaves";

import {
  getMyPayrolls,
  downloadPayslip,
} from "../../api/payroll";

import "./EmployeeDashboard.css";


// =====================================
// COMPANY CONFIGURATION
// =====================================

const company = {
  name: "ABC Technologies",
  subtitle: "xyz Management",
};


// =====================================
// DATE FORMAT
// =====================================

const dateKey = (date) => {
  return (
    `${date.getFullYear()}-` +
    `${String(date.getMonth() + 1).padStart(2, "0")}-` +
    `${String(date.getDate()).padStart(2, "0")}`
  );
};


// =====================================
// TIME FORMAT
// =====================================

const formatTime = (value) => {

  if (!value) return "--:--";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

};


// =====================================
// CURRENCY FORMAT
// =====================================

const formatCurrency = (value) => {

  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

};


// =====================================
// FORMAT LABEL
// =====================================

const formatLabel = (value) => {

  return String(value || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );

};


// =====================================
// CALENDAR STATUS
// =====================================

const statusInfo = {

  present: ["P", "Present"],

  absent: ["A", "Absent"],

  leave: ["L", "Leave"],

  weekend: ["WO", "Weekly Off"],

  working: ["CI", "Checked In"],

  missing: ["!", "Missed Punch"],

  half: ["HD", "Half Day"],

  empty: ["", "No Record"],

  future: ["", "Upcoming"],

  today: ["Today", "Not Checked In"],

  holiday: ["H", "Holiday"],

};


// =====================================
// SIDEBAR NAVIGATION
// PEOPLE DIRECTORY ADDED
// =====================================

const navigation = [

  ["dashboard", "Dashboard", Home],

  ["profile", "My Profile", UserRound],

  ["directory", "People Directory", Users],

  ["attendance", "Attendance", Clock],

  ["leaves", "Leaves", CalendarDays],

  ["salary", "Salary", Wallet],

  ["expenses", "Expenses", Receipt],

  ["holidays", "Holidays", CalendarRange],

  ["settings", "Settings", Settings],

];


// =====================================
// COMPANY LOGO
// =====================================

function CompanyLogo() {

  return (

    <svg
      viewBox="0 0 48 48"
      width="46"
      height="46"
      aria-hidden="true"
    >

      <defs>

        <linearGradient
          id="companyLogoGradient"
          x1="0%"
          y1="100%"
          x2="100%"
          y2="0%"
        >

          <stop offset="0%" stopColor="#00b7ff" />

          <stop offset="100%" stopColor="#0047ff" />

        </linearGradient>

      </defs>

      <path
        d="M7 39 L21 10 Q24 4 28 10 L41 39"
        fill="none"
        stroke="url(#companyLogoGradient)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M14 29 L34 29"
        stroke="#0066ff"
        strokeWidth="8"
        strokeLinecap="round"
      />

    </svg>

  );

}


// =====================================
// EMPLOYEE DASHBOARD COMPONENT
// =====================================

export default function EmployeeDashboard() {

  const navigate = useNavigate();

  const location = useLocation();

  const now = new Date();

  const today = dateKey(now);


  // =====================================
  // STATE MANAGEMENT
  // =====================================

  const [view, setView] = useState(
    location.state?.view || "dashboard"
  );

  const [month, setMonth] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1)
  );

  const [records, setRecords] = useState([]);

  const [balances, setBalances] = useState([]);

  const [leaves, setLeaves] = useState([]);

  const [payrolls, setPayrolls] = useState([]);


  // =====================================
  // EMPLOYEE PROFILE STATE
  // =====================================

  const [profile, setProfile] = useState(null);

  const [photo, setPhoto] = useState(null);

  const [photoBusy, setPhotoBusy] = useState(false);

  const [photoLoading, setPhotoLoading] = useState(false);

  const [profileError, setProfileError] = useState("");

  const [birthdayBusy, setBirthdayBusy] = useState(false);

  const [photoVersion, setPhotoVersion] = useState(0);

  const profileActionLock = useRef(false);


  // =====================================
  // ATTENDANCE STATE
  // =====================================

  const [selectedDate, setSelectedDate] = useState(null);

  const [loading, setLoading] = useState(true);

  const [processing, setProcessing] = useState(false);


  // =====================================
  // MESSAGE STATE
  // =====================================

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [failed, setFailed] = useState([]);


  // =====================================
  // ATTENDANCE HISTORY
  // =====================================

  const [historyCount, setHistoryCount] = useState(20);


  // =====================================
  // PROFILE DROPDOWN
  // =====================================

  const [profileMenu, setProfileMenu] = useState(false);


  // =====================================
  // REFERENCES
  // =====================================

  const dialog = useRef(null);

  const photoInput = useRef(null);

  const actionLock = useRef(false);


  // =====================================
  // LOAD DASHBOARD DATA
  // =====================================

  useEffect(() => {

    let active = true;

    Promise.allSettled([

      getMyAttendance(),

      getMyLeaveBalances(),

      getMyLeaves(),

      getMyPayrolls(),

      getMyProfile(),

    ]).then((results) => {

      if (!active) return;

      const setters = [

        setRecords,

        setBalances,

        setLeaves,

        setPayrolls,

        setProfile,

      ];

      results.forEach((result, index) => {

        if (result.status === "fulfilled") {

          setters[index](result.value);

        }

      });

      setFailed(

        results.flatMap((result, index) =>

          result.status === "rejected"

            ? [index]

            : []

        )

      );

      setLoading(false);

    });

    return () => {

      active = false;

    };

  }, []);


  // =====================================
  // LOAD PROFILE PHOTO
  // =====================================

  useEffect(() => {

    let active = true;

    let objectUrl = null;

    setPhoto(null);

    setPhotoLoading(false);

    if (profile?.id && profile?.profile_photo) {

      setPhotoLoading(true);

      getProfilePhoto()

        .then((blob) => {

          if (!active) return;

          if (
            !(blob instanceof Blob) ||
            blob.size === 0
          ) {

            throw new Error(
              "Invalid profile photo returned by server."
            );

          }

          if (!blob.type.startsWith("image/")) {

            throw new Error(
              "The server did not return a valid image."
            );

          }

          objectUrl = URL.createObjectURL(blob);

          setPhoto(objectUrl);

        })

        .catch((err) => {

          console.error(
            "Profile photo loading failed:",
            err
          );

          if (active) {

            setProfileError(
              "Unable to load profile photo. Please try again."
            );

          }

        })

        .finally(() => {

          if (active) {

            setPhotoLoading(false);

          }

        });

    }

    return () => {

      active = false;

      if (objectUrl) {

        URL.revokeObjectURL(objectUrl);

      }

    };

  }, [

    profile?.id,

    profile?.profile_photo,

    photoVersion,

  ]);


  // =====================================
  // SUCCESS MESSAGE AUTO HIDE
  // =====================================

  useEffect(() => {

    if (!message) return;

    const timeout = setTimeout(() => {

      setMessage("");

    }, 4000);

    return () => clearTimeout(timeout);

  }, [message]);


  // =====================================
  // ATTENDANCE POPUP
  // =====================================

  useEffect(() => {

    const modal = dialog.current;

    if (
      selectedDate &&
      modal &&
      !modal.open
    ) {

      modal.showModal();

    }

    if (!selectedDate && modal?.open) {

      modal.close();

    }

  }, [selectedDate]);


  // =====================================
  // CALENDAR ATTENDANCE STATUS
  // =====================================

  const getAttendanceStatus = (date) => {

    const key = dateKey(date);

    const record = records.find(

      (item) => item.attendance_date === key

    );

    if (record) {

      if (record.check_in && !record.check_out) {

        return key === today

          ? "working"

          : "missing";

      }

      if (record.check_out && !record.check_in) {

        return "missing";

      }

      const status = String(
        record.status || ""
      ).toUpperCase();

      if (status === "PRESENT") return "present";

      if (status === "ABSENT") return "absent";

      if (status === "HALF_DAY") return "half";

      if (status === "HOLIDAY") return "holiday";

      if (status === "WEEKLY_OFF") return "weekend";

      if (status === "LEAVE") return "leave";

    }

    const approvedLeave = leaves.some(

      (leave) =>

        leave.status === "APPROVED" &&

        leave.start_date <= key &&

        leave.end_date >= key

    );

    if (approvedLeave) return "leave";

    if (key === today) return "today";

    if (
      date.getDay() === 0 ||
      date.getDay() === 6
    ) {

      return "weekend";

    }

    if (key > today) {

      return "future";

    }

    return "empty";

  };


  // =====================================
  // CALENDAR CALCULATIONS
  // =====================================

  const firstDay = (month.getDay() + 6) % 7;

  const totalDays = new Date(

    month.getFullYear(),

    month.getMonth() + 1,

    0

  ).getDate();

  const selectedRecord = records.find(

    (record) =>

      record.attendance_date === selectedDate

  );


  // =====================================
  // MONTH NAVIGATION
  // =====================================

  const previousMonth = () => {

    setMonth(

      (previous) =>

        new Date(

          previous.getFullYear(),

          previous.getMonth() - 1,

          1

        )

    );

  };


  const nextMonth = () => {

    setMonth(

      (previous) =>

        new Date(

          previous.getFullYear(),

          previous.getMonth() + 1,

          1

        )

    );

  };


  // =====================================
  // LATEST SALARY
  // =====================================

  const latestSalary = payrolls

    .filter((record) =>

      ["APPROVED", "PAID"].includes(record.status)

    )

    .sort(

      (a, b) =>

        b.payroll_year - a.payroll_year ||

        b.payroll_month - a.payroll_month

    )[0];


  // =====================================
  // LEAVE BALANCES
  // =====================================

  const currentBalances = balances.filter(

    (balance) =>

      Number(balance.year) === now.getFullYear()

  );


  // =====================================
  // CLOSE ATTENDANCE POPUP
  // =====================================

  const closePopup = () => {

    if (actionLock.current) return;

    setSelectedDate(null);

    setError("");

  };


  // =====================================
  // CHECK IN AND CHECK OUT
  // =====================================

  const handleAttendance = async (action) => {

    if (
      actionLock.current ||
      selectedDate !== today ||
      loading ||
      failed.includes(0)
    ) {

      return;

    }

    if (
      action === "in" &&
      selectedRecord?.check_in
    ) {

      return;

    }

    if (
      action === "out" &&
      (
        !selectedRecord?.check_in ||
        selectedRecord?.check_out
      )
    ) {

      return;

    }

    actionLock.current = true;

    setProcessing(true);

    setError("");

    setMessage("");

    try {

      const record =

        action === "in"

          ? await checkIn()

          : await checkOut();

      setRecords((previous) => [

        record,

        ...previous.filter(

          (item) =>

            item.attendance_date !==
            record.attendance_date

        ),

      ]);

      setMessage(

        action === "in"

          ? "Checked in successfully!"

          : "Checked out successfully!"

      );

      // Close popup after successful attendance

      setSelectedDate(null);

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(

        typeof detail === "string"

          ? detail

          : "Unable to update attendance."

      );

    } finally {

      actionLock.current = false;

      setProcessing(false);

    }

  };


  // =====================================
  // PROFILE API ERROR HANDLING
  // =====================================

  const getProfileError = (err, fallback) => {

    const detail = err.response?.data?.detail;

    if (typeof detail === "string") {

      return detail;

    }

    if (Array.isArray(detail)) {

      return detail

        .map((item) => item.msg)

        .join(". ");

    }

    return fallback;

  };


  // =====================================
  // PROFILE PHOTO UPLOAD
  // =====================================

  const handlePhotoUpload = async (event) => {

    const file = event.target.files?.[0];

    event.target.value = "";

    if (
      !file ||
      !profile ||
      profileActionLock.current
    ) {

      return;

    }

    setProfileError("");

    setMessage("");

    const allowedTypes = [

      "image/jpeg",

      "image/png",

      "image/webp",

    ];

    if (!allowedTypes.includes(file.type)) {

      setProfileError(

        "Please select a JPG, PNG or WebP image."

      );

      return;

    }

    if (file.size === 0) {

      setProfileError(

        "Please select a valid image."

      );

      return;

    }

    profileActionLock.current = true;

    setPhotoBusy(true);

    try {

      console.log("Selected profile photo:", {

        type: file.type,

        size: file.size,

      });

      // Automatic image compression and upload

      const result = await uploadProfilePhoto(file);

      if (!result?.profile_photo) {

        throw new Error(

          "Profile photo was not returned by the server."

        );

      }

      setProfile((previous) => ({

        ...previous,

        profile_photo: result.profile_photo,

      }));

      setPhotoVersion(

        (previous) => previous + 1

      );

      setMessage(

        result.message ||

        "Profile photo updated successfully."

      );

      console.log(

        "Profile photo uploaded successfully."

      );

    } catch (err) {

      console.error(

        "Profile photo upload failed:",

        err

      );

      setProfileError(

        getProfileError(

          err,

          err.message ||

          "Unable to upload profile photo."

        )

      );

    } finally {

      profileActionLock.current = false;

      setPhotoBusy(false);

    }

  };


  // =====================================
  // REMOVE PROFILE PHOTO
  // =====================================

  const handleRemovePhoto = async () => {

    if (
      !profile?.profile_photo ||
      profileActionLock.current
    ) {

      return;

    }

    if (
      !window.confirm(
        "Remove your profile photo?"
      )
    ) {

      return;

    }

    profileActionLock.current = true;

    setPhotoBusy(true);

    setProfileError("");

    setMessage("");

    try {

      const result = await deleteProfilePhoto();

      setPhoto(null);

      setProfile((previous) => ({

        ...previous,

        profile_photo: null,

      }));

      setMessage(

        result.message ||

        "Profile photo removed successfully."

      );

    } catch (err) {

      setProfileError(

        getProfileError(

          err,

          "Unable to remove profile photo."

        )

      );

    } finally {

      profileActionLock.current = false;

      setPhotoBusy(false);

    }

  };


  // =====================================
  // BIRTHDAY VISIBILITY SETTINGS
  // =====================================

  const handleBirthdaySettings = async (event) => {

    const checked = event.target.checked;

    if (
      !profile ||
      profileActionLock.current
    ) {

      return;

    }

    if (checked && !profile.date_of_birth) {

      setProfileError(

        "Please add your date of birth in My Profile."

      );

      return;

    }

    profileActionLock.current = true;

    setBirthdayBusy(true);

    setProfileError("");

    setMessage("");

    try {

      const result = await updateBirthdaySettings(

        checked

      );

      setProfile((previous) => ({

        ...previous,

        show_birthday: result.show_birthday,

      }));

      setMessage(

        result.message ||

        "Birthday settings saved."

      );

    } catch (err) {

      setProfileError(

        getProfileError(

          err,

          "Unable to update birthday settings."

        )

      );

    } finally {

      profileActionLock.current = false;

      setBirthdayBusy(false);

    }

  };


  // =====================================
  // HANDLE UPDATED EMPLOYEE PROFILE
  // =====================================

  const handleProfileUpdated = (updatedProfile) => {

    if (!updatedProfile) return;

    setProfile((previous) => ({

      ...previous,

      first_name: updatedProfile.first_name,

      last_name: updatedProfile.last_name,

      name: updatedProfile.name,

      personal_email: updatedProfile.personal_email,

      phone: updatedProfile.phone,

      date_of_birth: updatedProfile.date_of_birth,

      show_birthday: updatedProfile.date_of_birth

        ? previous?.show_birthday ??
          updatedProfile.show_birthday

        : false,

      address: updatedProfile.address,

      emergency_contact_name:

        updatedProfile.emergency_contact_name,

      emergency_contact_phone:

        updatedProfile.emergency_contact_phone,

    }));

    setProfileError("");

  };


  // =====================================
  // DOWNLOAD PAYSLIP
  // =====================================

  const handleDownloadPayslip = async () => {

    if (!latestSalary || processing) return;

    setProcessing(true);

    try {

      await downloadPayslip(

        latestSalary.id,

        latestSalary.employee_id,

        latestSalary.payroll_month,

        latestSalary.payroll_year

      );

      setMessage("Payslip download started.");

    } catch {

      setMessage("Unable to download payslip.");

    } finally {

      setProcessing(false);

    }

  };


  // =====================================
  // SIDEBAR NAVIGATION
  // =====================================

  const handleNavigation = (key) => {

    setProfileMenu(false);

    if (key === "salary") {

      navigate("/employee/salary");

      return;

    }

    setView(key);

  };


  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = () => {

    sessionStorage.removeItem("access_token");

    sessionStorage.removeItem("user");

    navigate("/login", {

      replace: true,

    });

  };


  // =====================================
  // PROFILE INITIALS
  // =====================================

  const initials = profile?.name

    ?.trim()

    .split(/\s+/)

    .map((word) => word[0])

    .slice(0, 2)

    .join("");


  // =====================================
  // PROFILE AVATAR
  // =====================================

  const renderAvatar = (small = false) => (

    <span
      className={`ed-avatar ${small ? "small" : ""}`}
    >

      {photo ? (

        <img

          src={photo}

          alt="Employee profile"

        />

      ) : (

        initials || <UserRound size={30} />

      )}

    </span>

  );


  // =====================================
  // PAGE TITLES
  // PEOPLE DIRECTORY ADDED
  // =====================================

  const pageTitles = {

    dashboard: "Employee Dashboard",

    profile: "My Profile",

    directory: "People Directory",

    attendance: "My Attendance",

    leaves: "My Leaves",

    salary: "My Salary",

    expenses: "My Expenses",

    holidays: "Holidays",

    settings: "Settings",

  };


  // =====================================
  // EMPLOYEE DASHBOARD UI
  // =====================================

  return (

    <div className="ed-shell">


      {/* =================================
          SIDEBAR
      ================================= */}

      <aside className="ed-sidebar">


        {/* COMPANY BRANDING */}

        <div className="ed-brand">

          <div className="ed-logo">

            <CompanyLogo />

          </div>

          <div className="ed-brand-text">

            <strong>{company.name}</strong>

            <span>{company.subtitle}</span>

          </div>

        </div>


        {/* SIDEBAR NAVIGATION */}

        <nav>

          {navigation.map(([key, name, Icon]) => (

            <button

              key={key}

              className={
                view === key ? "active" : ""
              }

              title={name}

              aria-label={name}

              onClick={() =>
                handleNavigation(key)
              }

            >

              <Icon size={22} />

              <span>{name}</span>

            </button>

          ))}

        </nav>

        <div className="ed-sidebar-divider" />


        {/* LOGOUT */}

        <button

          className="ed-logout"

          onClick={handleLogout}

        >

          <LogOut size={21} />

          <span>Logout</span>

        </button>

      </aside>


      {/* =================================
          MAIN CONTENT
      ================================= */}

      <main className="ed-main">


        {/* =================================
            HEADER
        ================================= */}

        <header className="ed-header">

          <div>

            <h1>

              {pageTitles[view] ||
                "Employee Dashboard"}

            </h1>

            <p>

              {now.toLocaleDateString("en-IN", {

                weekday: "long",

                day: "numeric",

                month: "long",

                year: "numeric",

              })}

            </p>

          </div>


          {/* HEADER RIGHT ACTIONS */}

          <div className="ed-header-actions">


            {/* NOTIFICATIONS */}

            <button

              className="ed-notification-btn"

              aria-label="Notifications"

              onClick={() =>

                setMessage(

                  "Notifications module is coming soon."

                )

              }

            >

              <Bell size={23} />

            </button>


            {/* PROFILE DROPDOWN */}

            <div className="ed-profile-menu-wrapper">

              <button

                className="ed-avatar-button"

                aria-label="Open profile menu"

                aria-expanded={profileMenu}

                onClick={() =>

                  setProfileMenu(!profileMenu)

                }

              >

                {renderAvatar(true)}

                <ChevronDown size={17} />

              </button>

              {profileMenu && (

                <div className="ed-profile-menu">

                  <button

                    onClick={() =>

                      handleNavigation("profile")

                    }

                  >

                    <UserRound size={17} />

                    My Profile

                  </button>

                  <button

                    onClick={() =>

                      handleNavigation("settings")

                    }

                  >

                    <Settings size={17} />

                    Settings

                  </button>

                  <button onClick={handleLogout}>

                    <LogOut size={17} />

                    Logout

                  </button>

                </div>

              )}

            </div>

          </div>

        </header>


        {/* =================================
            SUCCESS MESSAGE
        ================================= */}

        {message && (

          <div

            className="ed-notice"

            role="status"

          >

            <CheckCircle size={20} />

            <span>{message}</span>

            <button

              aria-label="Close message"

              onClick={() => setMessage("")}

            >

              <X size={18} />

            </button>

          </div>

        )}


        {/* =================================
            PROFILE ERROR
        ================================= */}

        {profileError && (

          <div

            className="ed-warning"

            role="alert"

          >

            {profileError}{" "}

            <button

              className="ed-link"

              onClick={() => setProfileError("")}

            >

              Dismiss

            </button>

          </div>

        )}


        {/* =================================
            API ERROR
        ================================= */}

        {failed.length > 0 && (

          <div className="ed-warning">

            Some information could not be loaded:{" "}

            {failed

              .map(

                (index) => [

                  "Attendance",

                  "Leave Balance",

                  "Leave Requests",

                  "Salary",

                  "Profile",

                ][index]

              )

              .join(", ")}

          </div>

        )}


        {/* =================================
            EMPLOYEE PROFILE BANNER
        ================================= */}

        {view === "dashboard" && (

          <section className="ed-profile">

            <div className="ed-profile-photo">

              {renderAvatar()}

            </div>

            <div>

              <h2>

                {profile?.name || "Employee"}

                {profile?.employee_code && (

                  <span className="ed-code">

                    {profile.employee_code}

                  </span>

                )}

              </h2>

              <p>

                {[

                  profile?.designation,

                  profile?.department,

                ]

                  .filter(Boolean)

                  .join(" | ") ||

                  "Employee Profile"}

              </p>

            </div>

          </section>

        )}


        {/* =================================
            DASHBOARD AND ATTENDANCE CALENDAR
        ================================= */}

        {(
          view === "dashboard" ||
          view === "attendance"
        ) && (

          <div

            className={`ed-columns ${

              view === "attendance"

                ? "ed-single-column"

                : ""

            }`}

          >


            {/* ATTENDANCE CALENDAR */}

            <section className="ed-card ed-calendar">

              <div className="ed-card-head">

                <h2>

                  <CalendarDays size={24} />

                  Attendance Calendar

                </h2>


                {/* MONTH NAVIGATION */}

                <div className="ed-month">

                  <button

                    onClick={previousMonth}

                    aria-label="Previous month"

                  >

                    <ChevronLeft size={20} />

                  </button>

                  <strong>

                    {month.toLocaleDateString(

                      "en-IN",

                      {

                        month: "long",

                        year: "numeric",

                      }

                    )}

                  </strong>

                  <button

                    onClick={nextMonth}

                    aria-label="Next month"

                  >

                    <ChevronRight size={20} />

                  </button>

                </div>

              </div>


              {/* CALENDAR GRID */}

              <div className="ed-grid">

                {[

                  "Mon",

                  "Tue",

                  "Wed",

                  "Thu",

                  "Fri",

                  "Sat",

                  "Sun",

                ].map((day) => (

                  <span

                    className="ed-weekday"

                    key={day}

                  >

                    {day}

                  </span>

                ))}


                {/* EMPTY DAYS */}

                {Array.from(

                  { length: firstDay },

                  (_, index) => (

                    <span key={`empty-${index}`} />

                  )

                )}


                {/* MONTH DAYS */}

                {Array.from(

                  { length: totalDays },

                  (_, index) => {

                    const date = new Date(

                      month.getFullYear(),

                      month.getMonth(),

                      index + 1

                    );

                    const key = dateKey(date);

                    const status =

                      getAttendanceStatus(date);

                    return (

                      <button

                        key={key}

                        className={`ed-day ${status} ${

                          key === today

                            ? "current"

                            : ""

                        }`}

                        title={statusInfo[status][1]}

                        aria-label={
                          `${key}, ${statusInfo[status][1]}`
                        }

                        onClick={() => {

                          setError("");

                          setSelectedDate(key);

                        }}

                      >

                        <strong>

                          {index + 1}

                        </strong>

                        <small>

                          {statusInfo[status][0]}

                        </small>

                      </button>

                    );

                  }

                )}

              </div>


              {/* CALENDAR LEGEND */}

              <div className="ed-legend">

                {[

                  "present",

                  "absent",

                  "leave",

                  "weekend",

                  "holiday",

                  "working",

                  "missing",

                  "half",

                ].map((status) => (

                  <span key={status}>

                    <i className={status} />

                    {statusInfo[status][1]}

                  </span>

                ))}

              </div>

              <p className="ed-muted">

                {loading

                  ? "Loading attendance..."

                  : "Click on a date to view attendance details."}

              </p>

            </section>


            {/* =================================
                RIGHT SIDE DASHBOARD CARDS
            ================================= */}

            {view === "dashboard" && (

              <div className="ed-right">


                {/* LEAVE BALANCE */}

                <section className="ed-card">

                  <div className="ed-card-head">

                    <h2>

                      <CalendarDays size={23} />

                      Leave Balance

                    </h2>

                    <button

                      className="ed-link"

                      onClick={() => setView("leaves")}

                    >

                      View Details →

                    </button>

                  </div>

                  <div className="ed-balances">

                    {currentBalances.map((balance) => (

                      <div key={balance.id}>

                        <span>

                          {formatLabel(
                            balance.leave_type
                          )}

                        </span>

                        <strong>

                          {balance.remaining_balance}

                          {" / "}

                          {balance.annual_allowance}

                          {" Days"}

                        </strong>

                        <progress

                          value={Math.max(

                            0,

                            Number(
                              balance.remaining_balance
                            ) || 0

                          )}

                          max={Math.max(

                            1,

                            Number(
                              balance.annual_allowance
                            ) || 1

                          )}

                        />

                      </div>

                    ))}

                  </div>

                  {!currentBalances.length && (

                    <p className="ed-muted">

                      No leave balances available.

                    </p>

                  )}

                </section>


                {/* LATEST SALARY

                <section className="ed-card">

                  <h2>

                    <Wallet size={24} />

                    Latest Salary

                  </h2>

                  {latestSalary ? (

                    <>

                      <div className="ed-salary">

                        <strong>

                          {formatCurrency(

                            latestSalary.net_salary

                          )}

                        </strong>

                        <span

                          className={

                            latestSalary.status === "PAID"

                              ? "paid"

                              : "approved"

                          }

                        >

                          {formatLabel(
                            latestSalary.status
                          )}

                        </span>

                      </div>

                      <p className="ed-muted">

                        {new Date(

                          latestSalary.payroll_year,

                          latestSalary.payroll_month - 1,

                          1

                        ).toLocaleDateString(

                          "en-IN",

                          {

                            month: "long",

                            year: "numeric",

                          }

                        )}

                      </p>

                      <button

                        className="ed-outline"

                        onClick={handleDownloadPayslip}

                        disabled={processing}

                      >

                        <Download size={18} />

                        Download Payslip

                      </button>

                    </>

                  ) : (

                    <p className="ed-muted">

                      No salary records available.

                    </p>

                  )}

                </section>

              </div>

            )}

          </div>

        )} */}


        {/* =================================
            QUICK ACTIONS AND RECENT REQUESTS
        ================================= */}

        {view === "dashboard" && (

          <div className="ed-bottom">


            {/* QUICK ACTIONS */}

            <section className="ed-card">

              <h2>

                <Zap size={23} />

                Quick Actions

              </h2>

              <div className="ed-actions">

                <button

                  onClick={() => setView("leaves")}

                >

                  <CalendarPlus size={28} />

                  My Leaves

                </button>

                <button

                  onClick={handleDownloadPayslip}

                  disabled={
                    !latestSalary || processing
                  }

                >

                  <Download size={28} />

                  Download Payslip

                </button>

                <button

                  onClick={() => setView("expenses")}

                >

                  <Receipt size={28} />

                  Submit Expense

                </button>

                <button

                  onClick={() => setView("attendance")}

                >

                  <Clock size={28} />

                  View Attendance

                </button>

              </div>

            </section>


            {/* RECENT REQUESTS */}

            <section className="ed-card">

              <div className="ed-card-head">

                <h2>

                  <List size={23} />

                  Recent Requests

                </h2>

                <button

                  className="ed-link"

                  onClick={() => setView("leaves")}

                >

                  View All →

                </button>

              </div>

              {[...leaves]

                .sort((a, b) =>

                  String(b.created_at).localeCompare(

                    String(a.created_at)

                  )

                )

                .slice(0, 3)

                .map((leave) => (

                  <div

                    className="ed-request"

                    key={leave.id}

                  >

                    <FileText size={23} />

                    <div>

                      <strong>

                        {formatLabel(leave.leave_type)}

                        {" Leave"}

                      </strong>

                      <small>

                        {leave.start_date}

                        {" — "}

                        {leave.end_date}

                      </small>

                    </div>

                    <span

                      className={String(

                        leave.status || ""

                      ).toLowerCase()}

                    >

                      {formatLabel(leave.status)}

                    </span>

                  </div>

                ))}

              {!leaves.length && (

                <p className="ed-muted">

                  No recent requests.

                </p>

              )}

            </section>

          </div>

        )}


        {/* =================================
            MY PROFILE PAGE
        ================================= */}

        {view === "profile" && (

          loading && !profile ? (

            <section className="ed-card">

              <p className="ed-muted">

                Loading employee profile...

              </p>

            </section>

          ) : (

            <EmployeeProfile

              profile={profile}

              photo={photo}

              photoBusy={photoBusy}

              photoLoading={photoLoading}

              birthdayBusy={birthdayBusy}

              photoInput={photoInput}

              handlePhotoUpload={handlePhotoUpload}

              handleRemovePhoto={handleRemovePhoto}

              onProfileUpdated={handleProfileUpdated}

              setMessage={setMessage}

            />

          )

        )}


        {/* =================================
            NEW: PEOPLE DIRECTORY PAGE
        ================================= */}

        {view === "directory" && (

          <EmployeeDirectory />

        )}


        {/* =================================
            ATTENDANCE HISTORY PAGE
        ================================= */}

        {view === "attendance" && (

          <section className="ed-card">

            <div className="ed-card-head">

              <h2>

                <Clock size={23} />

                Attendance History

              </h2>

              <span className="ed-muted">

                {records.length} Records

              </span>

            </div>


            {/* ATTENDANCE HISTORY TABLE */}

            <div

              className="ed-history"

              onScroll={(event) => {

                const element = event.currentTarget;

                const remaining =

                  element.scrollHeight -

                  element.scrollTop -

                  element.clientHeight;

                if (remaining < 60) {

                  setHistoryCount((previous) =>

                    Math.min(

                      records.length,

                      previous + 20

                    )

                  );

                }

              }}

            >

              <table>

                <thead>

                  <tr>

                    <th>Date</th>

                    <th>Check In</th>

                    <th>Check Out</th>

                    <th>Working Hours</th>

                    <th>Status</th>

                    <th>Late Arrival</th>

                  </tr>

                </thead>

                <tbody>

                  {records

                    .slice(0, historyCount)

                    .map((record) => (

                      <tr key={record.id}>

                        <td>

                          <button

                            className="ed-link"

                            onClick={() => {

                              setError("");

                              setSelectedDate(

                                record.attendance_date

                              );

                            }}

                          >

                            {record.attendance_date}

                          </button>

                        </td>

                        <td>

                          {formatTime(
                            record.check_in
                          )}

                        </td>

                        <td>

                          {formatTime(
                            record.check_out
                          )}

                        </td>

                        <td>

                          {record.working_hours != null

                            ? `${Number(

                                record.working_hours

                              ).toFixed(2)} hrs`

                            : "-"}

                        </td>

                        <td>

                          <span

                            className={`ed-status ${String(

                              record.status || ""

                            ).toLowerCase()}`}

                          >

                            {formatLabel(record.status)}

                          </span>

                        </td>

                        <td>

                          {record.late_arrival

                            ? "Yes"

                            : "No"}

                        </td>

                      </tr>

                    ))}


                  {/* EMPTY ATTENDANCE RECORDS */}

                  {!records.length && (

                    <tr>

                      <td colSpan={6}>

                        {loading

                          ? "Loading attendance..."

                          : "No attendance records found."}

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

            <p className="ed-muted">

              Showing{" "}

              {Math.min(

                historyCount,

                records.length

              )}

              {" of "}

              {records.length} records

            </p>

          </section>

        )}


        {/* =================================
            MY LEAVES PAGE
        ================================= */}

        {view === "leaves" && (

          <section className="ed-card">

            <div className="ed-card-head">

              <h2>

                <CalendarDays size={23} />

                My Leave Balances

              </h2>

              <button

                className="ed-primary"

                onClick={() =>

                  setMessage(

                    "Leave application form is coming soon."

                  )

                }

              >

                <CalendarPlus size={18} />

                Apply Leave

              </button>

            </div>


            {/* LEAVE BALANCES */}

            <div className="ed-balances">

              {currentBalances.map((balance) => (

                <div key={balance.id}>

                  <span>

                    {formatLabel(balance.leave_type)}

                  </span>

                  <strong>

                    {balance.remaining_balance}

                    {" / "}

                    {balance.annual_allowance}

                    {" Days"}

                  </strong>

                  <progress

                    value={Math.max(

                      0,

                      Number(

                        balance.remaining_balance

                      ) || 0

                    )}

                    max={Math.max(

                      1,

                      Number(

                        balance.annual_allowance

                      ) || 1

                    )}

                  />

                </div>

              ))}

            </div>

            {!currentBalances.length && (

              <p className="ed-muted">

                No leave balances available.

              </p>

            )}


            {/* LEAVE REQUESTS */}

            <h2 style={{ marginTop: 30 }}>

              Leave Requests

            </h2>

            {leaves.map((leave) => (

              <div

                className="ed-request"

                key={leave.id}

              >

                <FileText size={22} />

                <div>

                  <strong>

                    {formatLabel(leave.leave_type)}

                  </strong>

                  <small>

                    {leave.start_date}

                    {" — "}

                    {leave.end_date}

                  </small>

                </div>

                <span

                  className={String(

                    leave.status || ""

                  ).toLowerCase()}

                >

                  {formatLabel(leave.status)}

                </span>

              </div>

            ))}

            {!leaves.length && (

              <p className="ed-muted">

                No leave requests available.

              </p>

            )}

          </section>

        )}


        {/* =================================
            EXPENSES PAGE
        ================================= */}

        {view === "expenses" && (

          <section className="ed-card">

            <h2>

              <Receipt size={24} />

              Expense Reimbursement

            </h2>

            <div className="ed-coming-soon">

              <Receipt size={48} />

              <h3>

                Expense Management

              </h3>

              <p>

                Submit expenses, upload bills and

                track reimbursement requests.

              </p>

              <span>

                Coming Soon

              </span>

            </div>

          </section>

        )}


        {/* =================================
            HOLIDAYS PAGE
        ================================= */}

        {view === "holidays" && (

          <section className="ed-card">

            <h2>

              <CalendarRange size={24} />

              Company Holidays

            </h2>

            <div className="ed-coming-soon">

              <CalendarDays size={48} />

              <h3>

                Holiday Calendar

              </h3>

              <p>

                View company holidays and upcoming

                non-working days.

              </p>

              <span>

                Coming Soon

              </span>

            </div>

          </section>

        )}


        {/* =================================
            SETTINGS PAGE
        ================================= */}

        {view === "settings" && (

          <section className="ed-card">

            <h2>

              <Settings size={24} />

              Account Settings

            </h2>


            {/* BIRTHDAY PRIVACY */}

            <div className="ed-info-item">

              <strong>

                Birthday Privacy

              </strong>

              <label

                style={{

                  display: "flex",

                  alignItems: "center",

                  gap: 10,

                }}

              >

                <input

                  type="checkbox"

                  checked={Boolean(

                    profile?.show_birthday

                  )}

                  disabled={

                    !profile ||

                    birthdayBusy ||

                    photoBusy ||

                    (

                      !profile?.date_of_birth &&

                      !profile?.show_birthday

                    )

                  }

                  onChange={handleBirthdaySettings}

                />

                Show my birthday to colleagues

              </label>

              <p className="ed-muted">

                Only the day and month will be shared

                in the People Directory and planned

                birthday dashboard.

              </p>

              {profile && !profile.date_of_birth && (

                <p className="ed-muted">

                  Please add your date of birth in My Profile

                  to enable birthday visibility.

                </p>

              )}

              {birthdayBusy && (

                <p role="status">

                  Saving settings...

                </p>

              )}

            </div>


            {/* MANAGE PROFILE */}

            <button

              className="ed-primary"

              style={{ marginTop: 16 }}

              onClick={() => setView("profile")}

            >

              Manage Profile

            </button>

          </section>

        )}


        {/* =================================
            ATTENDANCE POPUP
        ================================= */}

        <dialog

          ref={dialog}

          className="ed-dialog"

          aria-label="Attendance details"

          onCancel={(event) => {

            event.preventDefault();

            closePopup();

          }}

          onClick={(event) => {

            if (event.target === event.currentTarget) {

              closePopup();

            }

          }}

        >

          <div className="ed-modal">


            {/* POPUP HEADER */}

            <div className="ed-card-head">

              <h2>

                <CalendarDays size={24} />

                Attendance Details

              </h2>

              <button

                className="ed-close"

                onClick={closePopup}

                disabled={processing}

                aria-label="Close popup"

              >

                <X size={22} />

              </button>

            </div>


            {selectedDate && (

              <>


                {/* SELECTED DATE */}

                <h3>

                  {new Date(

                    `${selectedDate}T00:00:00`

                  ).toLocaleDateString(

                    "en-IN",

                    {

                      day: "numeric",

                      month: "long",

                      year: "numeric",

                    }

                  )}

                </h3>


                {/* ATTENDANCE STATUS */}

                <div className="ed-popup-status">

                  <span

                    className={`ed-status ${

                      getAttendanceStatus(

                        new Date(

                          `${selectedDate}T00:00:00`

                        )

                      )

                    }`}

                  >

                    {

                      statusInfo[

                        getAttendanceStatus(

                          new Date(

                            `${selectedDate}T00:00:00`

                          )

                        )

                      ][1]

                    }

                  </span>

                </div>


                {/* CHECK IN TIME */}

                <div className="ed-detail">

                  <span>

                    <LogIn size={18} />

                    Check In

                  </span>

                  <strong>

                    {formatTime(

                      selectedRecord?.check_in

                    )}

                  </strong>

                </div>


                {/* CHECK OUT TIME */}

                <div className="ed-detail">

                  <span>

                    <LogOut size={18} />

                    Check Out

                  </span>

                  <strong>

                    {formatTime(

                      selectedRecord?.check_out

                    )}

                  </strong>

                </div>


                {/* WORKING HOURS */}

                <div className="ed-detail">

                  <span>

                    <Clock size={18} />

                    Working Hours

                  </span>

                  <strong>

                    {selectedRecord?.check_in &&

                    !selectedRecord?.check_out &&

                    selectedDate === today

                      ? "In Progress"

                      : selectedRecord?.working_hours != null

                      ? `${Number(

                          selectedRecord.working_hours

                        ).toFixed(2)} hrs`

                      : "--"}

                  </strong>

                </div>


                {/* =================================
                    TODAY CHECK IN AND CHECK OUT
                ================================= */}

                {selectedDate === today && (

                  <div className="ed-modal-actions">


                    {/* CHECK IN BUTTON */}

                    <button

                      className="ed-primary"

                      disabled={

                        loading ||

                        failed.includes(0) ||

                        processing ||

                        !!selectedRecord?.check_in

                      }

                      onClick={() =>

                        handleAttendance("in")

                      }

                    >

                      <LogIn size={18} />

                      Check In

                    </button>


                    {/* CHECK OUT BUTTON */}

                    <button

                      className="ed-primary"

                      disabled={

                        loading ||

                        failed.includes(0) ||

                        processing ||

                        !selectedRecord?.check_in ||

                        !!selectedRecord?.check_out

                      }

                      onClick={() =>

                        handleAttendance("out")

                      }

                    >

                      <LogOut size={18} />

                      Check Out

                    </button>

                  </div>

                )}


                {/* =================================
                    ATTENDANCE REGULARIZATION
                ================================= */}

                {selectedDate < today && (

                  <button

                    className="ed-outline"

                    style={{ marginTop: 16 }}

                    onClick={() => {

                      closePopup();

                      setMessage(

                        "Attendance regularization is coming soon. Please contact HR."

                      );

                    }}

                  >

                    <FileText size={18} />

                    Regularize Attendance

                  </button>

                )}


                {/* FUTURE DATE MESSAGE */}

                {selectedDate > today && (

                  <p className="ed-muted">

                    Attendance actions are not

                    available for future dates.

                  </p>

                )}


                {/* ATTENDANCE ERROR */}

                {error && (

                  <div

                    className="ed-warning"

                    style={{ marginTop: 16 }}

                  >

                    {error}

                  </div>

                )}

              </>

            )}

          </div>

        </dialog>

      </main>

    </div>

  );

}