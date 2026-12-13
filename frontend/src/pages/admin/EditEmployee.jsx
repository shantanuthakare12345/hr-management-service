import { useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
    getEmployeeById,
    updateEmployee,
} from "../../api/employees";

import { getDepartments } from "../../api/departments";

import "./Employees.css";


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
// EDIT EMPLOYEE COMPONENT
// =====================================

export default function EditEmployee() {

    const navigate = useNavigate();

    const { employeeId } = useParams();

    const id = Number(employeeId);

    const submitLock = useRef(false);


    // =====================================
    // FORM STATE
    // =====================================

    const [form, setForm] = useState({

        employee_code: "",

        first_name: "",

        last_name: "",

        email: "",

        personal_email: "",

        phone: "",

        date_of_birth: "",

        joining_date: "",

        designation: "",

        department_id: 0,

        address: "",

        emergency_contact_name: "",

        emergency_contact_phone: "",

    });


    // =====================================
    // STATE MANAGEMENT
    // =====================================

    const [departments, setDepartments] = useState([]);

    const [loading, setLoading] = useState(true);

    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const [loadFailed, setLoadFailed] = useState(false);


    // =====================================
    // LOAD EMPLOYEE AND DEPARTMENTS
    // =====================================

    useEffect(() => {

        let active = true;

        const loadData = async () => {

            try {

                setLoading(true);

                setError("");

                setSuccess("");

                setLoadFailed(false);

                if (!Number.isInteger(id) || id <= 0) {

                    throw new Error(
                        "Invalid employee ID."
                    );

                }

                const [employee, departmentList] =
                    await Promise.all([

                        getEmployeeById(id),

                        getDepartments(),

                    ]);

                if (!active) return;


                // =====================================
                // LOAD EXISTING EMPLOYEE INFORMATION
                // =====================================

                setForm({

                    employee_code:
                        employee.employee_code ?? "",

                    first_name:
                        employee.first_name ?? "",

                    last_name:
                        employee.last_name ?? "",

                    email:
                        employee.email ?? "",

                    personal_email:
                        employee.personal_email ?? "",

                    phone:
                        employee.phone ?? "",

                    date_of_birth:
                        employee.date_of_birth?.slice(0, 10) ?? "",

                    joining_date:
                        employee.joining_date?.slice(0, 10) ?? "",

                    designation:
                        employee.designation ?? "",

                    department_id:
                        Number(employee.department_id ?? 0),

                    address:
                        employee.address ?? "",

                    emergency_contact_name:
                        employee.emergency_contact_name ?? "",

                    emergency_contact_phone:
                        employee.emergency_contact_phone ?? "",

                });


                // =====================================
                // LOAD ACTIVE DEPARTMENTS
                // INCLUDE CURRENT EMPLOYEE DEPARTMENT
                // =====================================

                setDepartments(

                    departmentList.filter(

                        (department) =>

                            department.is_active ||

                            Number(department.id) ===
                            Number(employee.department_id)

                    )

                );

            } catch (err) {

                console.error(
                    "Load employee error:",
                    err
                );

                if (active) {

                    const detail =
                        err.response?.data?.detail;

                    setError(

                        typeof detail === "string"

                            ? detail

                            : err.message ||
                              "Failed to load employee details."

                    );

                    setLoadFailed(true);

                }

            } finally {

                if (active) {

                    setLoading(false);

                }

            }

        };

        loadData();

        return () => {

            active = false;

        };

    }, [id]);


    // =====================================
    // NAVIGATE AFTER SUCCESSFUL UPDATE
    // =====================================

    useEffect(() => {

        if (!success) return;

        const timeout = setTimeout(() => {

            navigate("/admin/employees");

        }, 1000);

        return () => clearTimeout(timeout);

    }, [success, navigate]);


    // =====================================
    // UPDATE FORM FIELD
    // =====================================

    const updateField = (field, value) => {

        setForm((previous) => ({

            ...previous,

            [field]: value,

        }));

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
    // SAVE UPDATED EMPLOYEE
    // =====================================

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (
            loading ||
            saving ||
            loadFailed ||
            submitLock.current ||
            success
        ) return;

        setError("");

        setSuccess("");


        // =====================================
        // VALIDATE FIRST NAME
        // =====================================

        if (!form.first_name.trim()) {

            setError("First name is required.");

            return;

        }


        // =====================================
        // VALIDATE LAST NAME
        // =====================================

        if (!form.last_name.trim()) {

            setError("Last name is required.");

            return;

        }


        // =====================================
        // VALIDATE OFFICIAL EMAIL
        // =====================================

        if (!form.email.trim()) {

            setError("Official email is required.");

            return;

        }


        // =====================================
        // VALIDATE DEPARTMENT
        // =====================================

        if (

            form.department_id <= 0 ||

            !departments.some(

                (department) =>

                    Number(department.id) ===
                    form.department_id

            )

        ) {

            setError("Please select a department.");

            return;

        }


        // =====================================
        // VALIDATE PHONE NUMBER
        // =====================================

        if (!validPhone(form.phone)) {

            setError(
                "Please enter a valid phone number."
            );

            return;

        }


        // =====================================
        // VALIDATE EMERGENCY CONTACT NUMBER
        // =====================================

        if (!validPhone(form.emergency_contact_phone)) {

            setError(
                "Please enter a valid emergency contact number."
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
        // VALIDATE JOINING DATE
        // =====================================

        if (

            form.date_of_birth &&

            form.joining_date &&

            form.joining_date < form.date_of_birth

        ) {

            setError(
                "Joining date cannot be before date of birth."
            );

            return;

        }


        // =====================================
        // PREPARE BACKEND PAYLOAD
        // EMPLOYEE CODE IS NOT UPDATED
        // =====================================

        const employeeData = {

            first_name:
                form.first_name.trim(),

            last_name:
                form.last_name.trim(),

            email:
                form.email.trim(),

            personal_email:
                form.personal_email.trim() || null,

            phone:
                form.phone.trim() || null,

            date_of_birth:
                form.date_of_birth || null,

            joining_date:
                form.joining_date || null,

            designation:
                form.designation.trim() || null,

            department_id:
                Number(form.department_id),

            address:
                form.address.trim() || null,

            emergency_contact_name:
                form.emergency_contact_name.trim() || null,

            emergency_contact_phone:
                form.emergency_contact_phone.trim() || null,

        };


        // =====================================
        // UPDATE EMPLOYEE
        // =====================================

        submitLock.current = true;

        setSaving(true);

        try {

            await updateEmployee(id, employeeData);

            setSuccess(
                "Employee updated successfully."
            );

        } catch (err) {

            console.error(
                "Update employee error:",
                err
            );

            const detail =
                err.response?.data?.detail;

            if (typeof detail === "string") {

                setError(detail);

            } else if (Array.isArray(detail)) {

                setError(

                    detail
                        .map((item) => item.msg)
                        .join(". ")

                );

            } else {

                setError(
                    "Failed to update employee."
                );

            }

        } finally {

            submitLock.current = false;

            setSaving(false);

        }

    };


    // =====================================
    // LOADING SCREEN
    // =====================================

    if (loading) {

        return (

            <div className="employees-page">

                <p>

                    Loading employee details...

                </p>

            </div>

        );

    }


    // =====================================
    // EMPLOYEE LOADING ERROR
    // =====================================

    if (loadFailed) {

        return (

            <div className="employees-page">

                <p className="employees-error">

                    {error}

                </p>

                <button
                    type="button"
                    onClick={() =>
                        navigate("/admin/employees")
                    }
                >

                    Back to Employees

                </button>

            </div>

        );

    }


    const formDisabled =
        saving || Boolean(success);


    // =====================================
    // EDIT EMPLOYEE UI
    // =====================================

    return (

        <div className="employees-page">


            {/* PAGE HEADER */}

            <header className="employees-header">

                <h1>Edit Employee</h1>

                <p>

                    Update existing employee information.

                </p>

            </header>


            <div className="employees-content">

                <form onSubmit={handleSubmit}>


                    {/* =================================
                        EMPLOYMENT INFORMATION
                    ================================= */}

                    <h3 style={{ marginBottom: 20 }}>

                        Employment Information

                    </h3>


                    <div className="employee-form-grid">


                        {/* EMPLOYEE CODE - READ ONLY */}

                        <label>

                            Employee Code

                            <input
                                value={form.employee_code}
                                disabled
                            />

                        </label>


                        {/* FIRST NAME */}

                        <label>

                            First Name *

                            <input
                                required
                                maxLength={100}
                                value={form.first_name}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "first_name",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* LAST NAME */}

                        <label>

                            Last Name *

                            <input
                                required
                                maxLength={100}
                                value={form.last_name}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "last_name",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* OFFICIAL EMAIL */}

                        <label>

                            Official Email *

                            <input
                                type="email"
                                required
                                maxLength={150}
                                value={form.email}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "email",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* JOINING DATE */}

                        <label>

                            Joining Date

                            <input
                                type="date"
                                value={form.joining_date}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "joining_date",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* DESIGNATION */}

                        <label>

                            Designation

                            <input
                                maxLength={100}
                                value={form.designation}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "designation",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* DEPARTMENT DROPDOWN */}

                        <label>

                            Department *

                            <select
                                required
                                value={
                                    form.department_id || ""
                                }
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "department_id",
                                        Number(e.target.value)
                                    )
                                }
                            >

                                <option value="">

                                    Select Department

                                </option>

                                {departments.map(
                                    (department) => (

                                        <option
                                            key={department.id}
                                            value={department.id}
                                        >

                                            {department.department_name}

                                            {!department.is_active
                                                ? " (Inactive)"
                                                : ""}

                                        </option>

                                    )
                                )}

                            </select>

                        </label>

                    </div>


                    {/* =================================
                        PERSONAL INFORMATION
                    ================================= */}

                    <h3
                        style={{
                            marginTop: 30,
                            marginBottom: 20,
                        }}
                    >

                        Personal Information

                    </h3>


                    <div className="employee-form-grid">


                        {/* PERSONAL EMAIL */}

                        <label>

                            Personal Email

                            <input
                                type="email"
                                maxLength={150}
                                value={form.personal_email}
                                disabled={formDisabled}
                                placeholder="employee@gmail.com"
                                onChange={(e) =>
                                    updateField(
                                        "personal_email",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* PHONE NUMBER */}

                        <label>

                            Phone Number

                            <input
                                type="tel"
                                maxLength={20}
                                value={form.phone}
                                disabled={formDisabled}
                                placeholder="Enter phone number"
                                onChange={(e) =>
                                    updateField(
                                        "phone",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* DATE OF BIRTH */}

                        <label>

                            Date of Birth

                            <input
                                type="date"
                                max={getTodayDate()}
                                value={form.date_of_birth}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "date_of_birth",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* PERSONAL ADDRESS */}

                        <label
                            style={{
                                gridColumn: "1 / -1",
                            }}
                        >

                            Personal Address

                            <textarea
                                rows={3}
                                maxLength={2000}
                                value={form.address}
                                disabled={formDisabled}
                                placeholder="Enter complete residential address"
                                onChange={(e) =>
                                    updateField(
                                        "address",
                                        e.target.value
                                    )
                                }
                                style={{
                                    width: "100%",
                                    boxSizing: "border-box",
                                    padding: "12px",
                                    border: "1px solid #d1d5db",
                                    borderRadius: "8px",
                                    font: "inherit",
                                    resize: "vertical",
                                }}
                            />

                        </label>

                    </div>


                    {/* =================================
                        EMERGENCY CONTACT INFORMATION
                    ================================= */}

                    <h3
                        style={{
                            marginTop: 30,
                            marginBottom: 20,
                        }}
                    >

                        Emergency Contact Information

                    </h3>


                    <div className="employee-form-grid">


                        {/* EMERGENCY CONTACT NAME */}

                        <label>

                            Emergency Contact Name

                            <input
                                maxLength={100}
                                value={
                                    form.emergency_contact_name
                                }
                                disabled={formDisabled}
                                placeholder="Enter contact person name"
                                onChange={(e) =>
                                    updateField(
                                        "emergency_contact_name",
                                        e.target.value
                                    )
                                }
                            />

                        </label>


                        {/* EMERGENCY CONTACT NUMBER */}

                        <label>

                            Emergency Contact Number

                            <input
                                type="tel"
                                maxLength={20}
                                value={
                                    form.emergency_contact_phone
                                }
                                disabled={formDisabled}
                                placeholder="Enter emergency phone number"
                                onChange={(e) =>
                                    updateField(
                                        "emergency_contact_phone",
                                        e.target.value
                                    )
                                }
                            />

                        </label>

                    </div>


                    {/* =================================
                        DEPARTMENT WARNING
                    ================================= */}

                    {departments.length === 0 && (

                        <p className="employees-error">

                            No departments available.

                        </p>

                    )}


                    {/* =================================
                        ERROR MESSAGE
                    ================================= */}

                    {error && (

                        <p
                            className="employees-error"
                            role="alert"
                        >

                            {error}

                        </p>

                    )}


                    {/* =================================
                        SUCCESS MESSAGE
                    ================================= */}

                    {success && (

                        <p
                            role="status"
                            style={{
                                color: "#16a34a",
                                marginTop: 20,
                                fontWeight: 500,
                            }}
                        >

                            {success}

                        </p>

                    )}


                    {/* =================================
                        FORM ACTIONS
                    ================================= */}

                    <div className="employee-form-actions">


                        {/* CANCEL BUTTON */}

                        <button
                            type="button"
                            disabled={formDisabled}
                            onClick={() =>
                                navigate("/admin/employees")
                            }
                        >

                            Cancel

                        </button>


                        {/* UPDATE EMPLOYEE BUTTON */}

                        <button
                            type="submit"
                            disabled={
                                formDisabled ||
                                departments.length === 0
                            }
                        >

                            {saving

                                ? "Updating..."

                                : success

                                ? "Employee Updated"

                                : "Update Employee"}

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}