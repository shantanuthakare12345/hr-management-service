import { useEffect, useRef, useState } from "react";

import { useNavigate } from "react-router-dom";

import { createEmployee } from "../../api/employees";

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
// ADD EMPLOYEE COMPONENT
// =====================================

export default function AddEmployee() {

    const navigate = useNavigate();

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
    // DEPARTMENT STATE
    // =====================================

    const [departments, setDepartments] = useState([]);

    const [departmentsLoading, setDepartmentsLoading] =
        useState(true);

    const [departmentsError, setDepartmentsError] =
        useState("");


    // =====================================
    // FORM STATUS
    // =====================================

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");


    // =====================================
    // LOAD DEPARTMENTS FROM FASTAPI
    // =====================================

    useEffect(() => {

        let active = true;

        const loadDepartments = async () => {

            try {

                const result = await getDepartments();

                if (active) {

                    setDepartments(
                        result.filter(
                            (department) => department.is_active
                        )
                    );

                }

            } catch (err) {

                console.error(
                    "Departments API error:",
                    err
                );

                if (active) {

                    setDepartmentsError(
                        "Failed to load departments."
                    );

                }

            } finally {

                if (active) {

                    setDepartmentsLoading(false);

                }

            }

        };

        loadDepartments();

        return () => {

            active = false;

        };

    }, []);


    // =====================================
    // NAVIGATE AFTER SUCCESSFUL CREATION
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
    // SUBMIT EMPLOYEE FORM
    // =====================================

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (
            loading ||
            submitLock.current ||
            success
        ) return;

        setError("");

        setSuccess("");


        // =====================================
        // VALIDATE EMPLOYEE CODE
        // =====================================

        if (!form.employee_code.trim()) {

            setError("Employee code is required.");

            return;

        }


        // =====================================
        // VALIDATE EMPLOYEE NAME
        // =====================================

        if (!form.first_name.trim()) {

            setError("First name is required.");

            return;

        }

        if (!form.last_name.trim()) {

            setError("Last name is required.");

            return;

        }


        // =====================================
        // VALIDATE DEPARTMENT
        // =====================================

        if (
            departmentsLoading ||
            departmentsError ||
            form.department_id <= 0 ||
            !departments.some(
                (department) =>
                    Number(department.id) === form.department_id
            )
        ) {

            setError("Please select an active department.");

            return;

        }


        // =====================================
        // VALIDATE DESIGNATION
        // =====================================

        if (!form.designation.trim()) {

            setError("Designation is required.");

            return;

        }


        // =====================================
        // VALIDATE PHONE NUMBER
        // =====================================

        if (
            !form.phone.trim() ||
            !validPhone(form.phone)
        ) {

            setError(
                "Please enter a valid phone number."
            );

            return;

        }


        // =====================================
        // VALIDATE EMERGENCY CONTACT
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
        // =====================================

        const payload = {

            employee_code:
                form.employee_code.trim(),

            first_name:
                form.first_name.trim(),

            last_name:
                form.last_name.trim(),

            email:
                form.email.trim(),

            personal_email:
                form.personal_email.trim() || null,

            phone:
                form.phone.trim(),

            date_of_birth:
                form.date_of_birth || null,

            joining_date:
                form.joining_date || null,

            designation:
                form.designation.trim(),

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
        // CREATE EMPLOYEE
        // =====================================

        submitLock.current = true;

        setLoading(true);

        try {

            await createEmployee(payload);

            setSuccess(
                "Employee created successfully."
            );

        } catch (err) {

            console.error(
                "Create employee error:",
                err
            );

            const detail = err.response?.data?.detail;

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
                    "Failed to create employee."
                );

            }

        } finally {

            submitLock.current = false;

            setLoading(false);

        }

    };


    const formDisabled = loading || Boolean(success);


    // =====================================
    // ADD EMPLOYEE UI
    // =====================================

    return (

        <div className="employees-page">

            {/* PAGE HEADER */}

            <header className="employees-header">

                <h1>Add Employee</h1>

                <p>

                    Register a new employee in the
                    HR Management System.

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


                        {/* EMPLOYEE CODE */}

                        <label>

                            Employee Code *

                            <input
                                required
                                maxLength={50}
                                value={form.employee_code}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "employee_code",
                                        e.target.value
                                    )
                                }
                                placeholder="EMP005"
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
                                placeholder="Enter first name"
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
                                placeholder="Enter last name"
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
                                placeholder="employee@company.com"
                            />

                        </label>


                        {/* JOINING DATE */}

                        <label>

                            Joining Date *

                            <input
                                type="date"
                                required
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

                            Designation *

                            <input
                                required
                                maxLength={100}
                                value={form.designation}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "designation",
                                        e.target.value
                                    )
                                }
                                placeholder="Software Developer"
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

                                disabled={
                                    departmentsLoading ||
                                    formDisabled
                                }

                                onChange={(e) =>
                                    updateField(
                                        "department_id",
                                        Number(e.target.value)
                                    )
                                }

                            >

                                <option value="">

                                    {departmentsLoading

                                        ? "Loading departments..."

                                        : "Select Department"}

                                </option>

                                {departments.map((department) => (

                                    <option
                                        key={department.id}
                                        value={department.id}
                                    >

                                        {department.department_name}

                                    </option>

                                ))}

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
                                onChange={(e) =>
                                    updateField(
                                        "personal_email",
                                        e.target.value
                                    )
                                }
                                placeholder="employee@gmail.com"
                            />

                        </label>


                        {/* PHONE NUMBER */}

                        <label>

                            Phone Number *

                            <input
                                type="tel"
                                required
                                maxLength={20}
                                value={form.phone}
                                disabled={formDisabled}
                                onChange={(e) =>
                                    updateField(
                                        "phone",
                                        e.target.value
                                    )
                                }
                                placeholder="Enter phone number"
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
                                onChange={(e) =>
                                    updateField(
                                        "address",
                                        e.target.value
                                    )
                                }
                                placeholder="Enter complete residential address"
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
                                onChange={(e) =>
                                    updateField(
                                        "emergency_contact_name",
                                        e.target.value
                                    )
                                }
                                placeholder="Enter contact person name"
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
                                onChange={(e) =>
                                    updateField(
                                        "emergency_contact_phone",
                                        e.target.value
                                    )
                                }
                                placeholder="Enter emergency phone number"
                            />

                        </label>

                    </div>


                    {/* =================================
                        DEPARTMENT ERROR
                    ================================= */}

                    {departmentsError && (

                        <p
                            className="employees-error"
                            role="alert"
                        >

                            {departmentsError}

                        </p>

                    )}


                    {!departmentsLoading &&
                        !departmentsError &&
                        departments.length === 0 && (

                            <p className="employees-error">

                                No active departments available.

                            </p>

                        )}


                    {/* =================================
                        FORM ERROR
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


                        {/* SAVE BUTTON */}

                        <button

                            type="submit"

                            disabled={
                                formDisabled ||
                                departmentsLoading ||
                                !!departmentsError ||
                                departments.length === 0
                            }

                        >

                            {loading

                                ? "Saving..."

                                : success

                                ? "Employee Created"

                                : "Save Employee"}

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );

}