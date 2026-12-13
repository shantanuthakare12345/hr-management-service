import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Users,
    UserRound,
    Building2,
    Search,
    Mail,
    Phone,
    Cake,
    Copy,
    RefreshCw,
    BriefcaseBusiness,
    X,
    ContactRound,
} from "lucide-react";

import {
    getPeopleDirectory,
    getDirectoryFilters,
    getDirectoryEmployeePhoto,
} from "../../api/peopleDirectory";

import "./EmployeeDirectory.css";


// =====================================
// FORMAT BIRTHDAY
// =====================================

const formatBirthday = (day, month) => {

    if (!day || !month) return "";

    const birthday = new Date(
        2000,
        month - 1,
        day
    );

    return birthday.toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "long",
        }
    );

};


// =====================================
// EMPLOYEE PROFILE PHOTO COMPONENT
// =====================================

function DirectoryAvatar({ employee }) {

    const [photo, setPhoto] = useState(null);

    const [loading, setLoading] = useState(false);

    const initials = String(employee.name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();


    useEffect(() => {

        let active = true;

        let objectUrl = null;

        setPhoto(null);

        setLoading(false);

        if (!employee.profile_photo) return;

        setLoading(true);

        getDirectoryEmployeePhoto(employee.id)

            .then((blob) => {

                if (!active) return;

                if (
                    !(blob instanceof Blob) ||
                    blob.size === 0 ||
                    !blob.type.startsWith("image/")
                ) {

                    throw new Error(
                        "Invalid profile photo."
                    );

                }

                objectUrl = URL.createObjectURL(blob);

                setPhoto(objectUrl);

            })

            .catch(() => {

                if (active) {

                    setPhoto(null);

                }

            })

            .finally(() => {

                if (active) {

                    setLoading(false);

                }

            });

        return () => {

            active = false;

            if (objectUrl) {

                URL.revokeObjectURL(objectUrl);

            }

        };

    }, [
        employee.id,
        employee.profile_photo,
    ]);


    return (

        <div className="pd-avatar">

            {photo ? (

                <img
                    src={photo}
                    alt={employee.name}
                    loading="lazy"
                />

            ) : loading ? (

                <UserRound size={32} />

            ) : (

                initials || <UserRound size={32} />

            )}

        </div>

    );

}


// =====================================
// INDIVIDUAL EMPLOYEE CARD
// =====================================

function EmployeeCard({
    employee,
    onCopy,
}) {

    return (

        <article className="pd-employee-card">


            {/* HR LABEL */}

            {employee.is_hr && (

                <span className="pd-hr-badge">

                    <ContactRound size={14} />

                    HR Team

                </span>

            )}


            {/* PROFILE PHOTO */}

            <DirectoryAvatar employee={employee} />


            {/* EMPLOYEE NAME */}

            <h3>

                {employee.name}

            </h3>


            {/* DESIGNATION */}

            <p className="pd-designation">

                {employee.designation || "Employee"}

            </p>


            {/* EMPLOYEE CODE */}

            <span className="pd-employee-code">

                {employee.employee_code}

            </span>


            {/* DEPARTMENT */}

            <div className="pd-department">

                <Building2 size={16} />

                {employee.department_name ||
                    "No Department"}

            </div>


            <div className="pd-card-divider" />


            {/* OFFICIAL EMAIL */}

            <div className="pd-contact-row">

                <Mail size={17} />

                <a href={`mailto:${employee.email}`}>

                    {employee.email}

                </a>

            </div>


            {/* AUTHORIZED WORK PHONE */}

            {employee.work_phone && (

                <div className="pd-contact-row">

                    <Phone size={17} />

                    <a href={`tel:${employee.work_phone}`}>

                        {employee.work_phone}

                    </a>

                </div>

            )}


            {/* BIRTHDAY WITH EMPLOYEE CONSENT */}

            {employee.birthday_day &&
                employee.birthday_month && (

                    <div
                        className={
                            `pd-birthday ${
                                employee.is_birthday_today
                                    ? "pd-birthday-today"
                                    : ""
                            }`
                        }
                    >

                        <Cake size={17} />

                        <span>

                            {employee.is_birthday_today

                                ? "Birthday Today!"

                                : formatBirthday(
                                    employee.birthday_day,
                                    employee.birthday_month
                                )}

                        </span>

                    </div>

                )}


            {/* COPY EMAIL BUTTON */}

            <button
                type="button"
                className="pd-copy-button"
                onClick={() => onCopy(employee.email)}
            >

                <Copy size={16} />

                Copy Email

            </button>

        </article>

    );

}


// =====================================
// PEOPLE DIRECTORY COMPONENT
// =====================================

export default function EmployeeDirectory() {


    // =====================================
    // EMPLOYEE DATA
    // =====================================

    const [employees, setEmployees] = useState([]);

    const [summary, setSummary] = useState({

        total_employees: 0,

        total_hr: 0,

        total_departments: 0,

    });


    // =====================================
    // SEARCH AND FILTERS
    // =====================================

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [departmentId, setDepartmentId] =
        useState("");

    const [designation, setDesignation] =
        useState("");

    const [hrOnly, setHrOnly] = useState(false);


    // =====================================
    // FILTER OPTIONS
    // =====================================

    const [departments, setDepartments] = useState([]);

    const [designations, setDesignations] = useState([]);

    const [filtersError, setFiltersError] = useState("");


    // =====================================
    // PAGINATION
    // =====================================

    const [page, setPage] = useState(1);

    const [hasMore, setHasMore] = useState(false);

    const [totalRecords, setTotalRecords] = useState(0);

    const PAGE_SIZE = 20;


    // =====================================
    // LOADING AND MESSAGES
    // =====================================

    const [loading, setLoading] = useState(true);

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");

    const [refreshVersion, setRefreshVersion] =
        useState(0);


    // =====================================
    // REFERENCES
    // =====================================

    const scrollContainer = useRef(null);

    const loadMoreLock = useRef(false);

    const requestVersion = useRef(0);

    const mounted = useRef(false);


    // =====================================
    // COMPONENT MOUNT STATUS
    // =====================================

    useEffect(() => {

        mounted.current = true;

        return () => {

            mounted.current = false;

            requestVersion.current += 1;

        };

    }, []);


    // =====================================
    // SEARCH DEBOUNCE
    // =====================================

    useEffect(() => {

        const timeout = setTimeout(() => {

            setDebouncedSearch(search.trim());

        }, 350);

        return () => clearTimeout(timeout);

    }, [search]);


    // =====================================
    // LOAD DEPARTMENT AND DESIGNATION FILTERS
    // =====================================

    useEffect(() => {

        let active = true;

        setFiltersError("");

        getDirectoryFilters()

            .then((result) => {

                if (!active) return;

                setDepartments(
                    result.departments || []
                );

                setDesignations(
                    result.designations || []
                );

            })

            .catch((err) => {

                console.error(
                    "Directory filters error:",
                    err
                );

                if (active) {

                    setFiltersError(
                        "Unable to load filter options."
                    );

                }

            });

        return () => {

            active = false;

        };

    }, [refreshVersion]);


    // =====================================
    // LOAD FIRST 20 EMPLOYEES
    // =====================================

    useEffect(() => {

        let active = true;

        const version = ++requestVersion.current;

        loadMoreLock.current = false;

        setLoading(true);

        setLoadingMore(false);

        setError("");

        setEmployees([]);

        setPage(1);

        setHasMore(false);

        setTotalRecords(0);


        if (scrollContainer.current) {

            scrollContainer.current.scrollTop = 0;

        }


        const loadDirectory = async () => {

            try {

                const result = await getPeopleDirectory({

                    search: debouncedSearch,

                    department_id:
                        departmentId || null,

                    designation: designation,

                    hr_only: hrOnly,

                    page: 1,

                    page_size: PAGE_SIZE,

                });

                if (
                    !active ||
                    version !== requestVersion.current
                ) return;


                setEmployees(
                    result.employees || []
                );

                setSummary(
                    result.summary || {

                        total_employees: 0,

                        total_hr: 0,

                        total_departments: 0,

                    }
                );

                setPage(
                    result.current_page || 1
                );

                setHasMore(
                    Boolean(result.has_more)
                );

                setTotalRecords(
                    result.total_records || 0
                );

            } catch (err) {

                if (
                    !active ||
                    version !== requestVersion.current
                ) return;

                console.error(
                    "People directory error:",
                    err
                );

                const detail =
                    err.response?.data?.detail;

                setError(

                    typeof detail === "string"

                        ? detail

                        : "Unable to load people directory."

                );

            } finally {

                if (
                    active &&
                    version === requestVersion.current
                ) {

                    setLoading(false);

                }

            }

        };

        loadDirectory();

        return () => {

            active = false;

            requestVersion.current += 1;

        };

    }, [

        debouncedSearch,

        departmentId,

        designation,

        hrOnly,

        refreshVersion,

    ]);


    // =====================================
    // LOAD NEXT 20 EMPLOYEES
    // =====================================

    const loadMoreEmployees = async () => {

        if (

            loading ||

            loadingMore ||

            loadMoreLock.current ||

            !hasMore

        ) return;


        loadMoreLock.current = true;

        setLoadingMore(true);

        setError("");

        const version = requestVersion.current;

        const nextPage = page + 1;


        try {

            const result = await getPeopleDirectory({

                search: debouncedSearch,

                department_id:
                    departmentId || null,

                designation: designation,

                hr_only: hrOnly,

                page: nextPage,

                page_size: PAGE_SIZE,

            });


            if (
                !mounted.current ||
                version !== requestVersion.current
            ) return;


            // Append new records without duplicates

            setEmployees((previous) => {

                const existingIds = new Set(

                    previous.map(
                        (employee) => employee.id
                    )

                );

                const newEmployees = (

                    result.employees || []

                ).filter(

                    (employee) =>
                        !existingIds.has(employee.id)

                );

                return [

                    ...previous,

                    ...newEmployees,

                ];

            });


            setPage(
                result.current_page || nextPage
            );

            setHasMore(
                Boolean(result.has_more)
            );

            setTotalRecords(
                result.total_records || 0
            );

            if (result.summary) {

                setSummary(result.summary);

            }

        } catch (err) {

            if (
                mounted.current &&
                version === requestVersion.current
            ) {

                setError(
                    "Unable to load more employees. Please try again."
                );

            }

            console.error(
                "Load more employees error:",
                err
            );

        } finally {

            if (
                mounted.current &&
                version === requestVersion.current
            ) {

                loadMoreLock.current = false;

                setLoadingMore(false);

            }

        }

    };


    // =====================================
    // INFINITE SCROLLING
    // =====================================

    const handleScroll = (event) => {

        const element = event.currentTarget;

        const remaining =

            element.scrollHeight -

            element.scrollTop -

            element.clientHeight;


        if (remaining < 150) {

            loadMoreEmployees();

        }

    };


    // =====================================
    // COPY OFFICIAL EMAIL
    // =====================================

    const handleCopyEmail = async (email) => {

        try {

            await navigator.clipboard.writeText(
                email
            );

            setMessage(
                "Email copied successfully."
            );

        } catch {

            setMessage(
                "Unable to copy email. Please copy it manually."
            );

        }

    };


    // =====================================
    // AUTO HIDE MESSAGE
    // =====================================

    useEffect(() => {

        if (!message) return;

        const timeout = setTimeout(() => {

            setMessage("");

        }, 3000);

        return () => clearTimeout(timeout);

    }, [message]);


    // =====================================
    // CLEAR ALL FILTERS
    // =====================================

    const clearFilters = () => {

        setSearch("");

        setDebouncedSearch("");

        setDepartmentId("");

        setDesignation("");

        setHrOnly(false);

    };


    // =====================================
    // REFRESH DIRECTORY
    // =====================================

    const handleRefresh = () => {

        setDebouncedSearch(search.trim());

        setRefreshVersion(
            (previous) => previous + 1
        );

    };


    const filtersApplied = Boolean(

        search ||

        departmentId ||

        designation ||

        hrOnly

    );


    // =====================================
    // PEOPLE DIRECTORY UI
    // =====================================

    return (

        <div className="pd-container">


            {/* =================================
                DIRECTORY HEADER
            ================================= */}

            <div className="pd-header">

                <div>


                    <p>

                        Find and connect with your colleagues.

                    </p>

                </div>


                <button
                    type="button"
                    className="pd-refresh-button"
                    onClick={handleRefresh}
                    disabled={loading || loadingMore}
                >

                    <RefreshCw
                        size={18}
                        className={
                            loading ? "pd-spin" : ""
                        }
                    />

                    Refresh

                </button>

            </div>


            {/* =================================
                DIRECTORY SUMMARY
            ================================= */}

            <div className="pd-summary-grid">


                {/* TOTAL EMPLOYEES */}

                <button

                    type="button"

                    className="pd-summary-card"

                    onClick={clearFilters}

                >

                    <div className="pd-summary-icon pd-blue">

                        <Users size={26} />

                    </div>

                    <div>

                        <span>

                            Active Employees

                        </span>

                        <strong>

                            {summary.total_employees}

                        </strong>

                    </div>

                </button>


                {/* TOTAL HR MEMBERS */}

                <button

                    type="button"

                    className="pd-summary-card"

                    onClick={() => {

                        setSearch("");

                        setDebouncedSearch("");

                        setDepartmentId("");

                        setDesignation("");

                        setHrOnly(true);

                    }}

                >

                    <div className="pd-summary-icon pd-purple">

                        <ContactRound size={26} />

                    </div>

                    <div>

                        <span>

                            HR Members

                        </span>

                        <strong>

                            {summary.total_hr}

                        </strong>

                    </div>

                </button>


                {/* TOTAL DEPARTMENTS */}

                <div className="pd-summary-card">

                    <div className="pd-summary-icon pd-green">

                        <Building2 size={26} />

                    </div>

                    <div>

                        <span>

                            Departments

                        </span>

                        <strong>

                            {summary.total_departments}

                        </strong>

                    </div>

                </div>

            </div>


            {/* =================================
                SEARCH AND FILTER SECTION
            ================================= */}

            <section className="pd-filter-section">


                {/* SEARCH INPUT */}

                <div className="pd-search">

                    <Search size={20} />

                    <input

                        type="search"

                        maxLength={150}

                        value={search}

                        onChange={(event) =>
                            setSearch(event.target.value)
                        }

                        placeholder="Search name, employee code, email..."

                        aria-label="Search employees"

                    />

                    {search && (

                        <button

                            type="button"

                            className="pd-clear-search"

                            aria-label="Clear search"

                            onClick={() => {

                                setSearch("");

                                setDebouncedSearch("");

                            }}

                        >

                            <X size={18} />

                        </button>

                    )}

                </div>


                {/* DEPARTMENT FILTER */}

                <div className="pd-filter-input">

                    <Building2 size={18} />

                    <select

                        value={departmentId}

                        aria-label="Filter by department"

                        onChange={(event) =>
                            setDepartmentId(event.target.value)
                        }

                    >

                        <option value="">

                            All Departments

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

                </div>


                {/* DESIGNATION FILTER */}

                <div className="pd-filter-input">

                    <BriefcaseBusiness size={18} />

                    <select

                        value={designation}

                        aria-label="Filter by designation"

                        onChange={(event) =>
                            setDesignation(event.target.value)
                        }

                    >

                        <option value="">

                            All Designations

                        </option>

                        {designations.map((item) => (

                            <option

                                key={item}

                                value={item}

                            >

                                {item}

                            </option>

                        ))}

                    </select>

                </div>


                {/* EMPLOYEE TYPE FILTER */}

                <div className="pd-filter-input">

                    <UserRound size={18} />

                    <select

                        value={hrOnly ? "hr" : "all"}

                        aria-label="Filter by employee type"

                        onChange={(event) =>
                            setHrOnly(
                                event.target.value === "hr"
                            )
                        }

                    >

                        <option value="all">

                            All Employees

                        </option>

                        <option value="hr">

                            HR Team

                        </option>

                    </select>

                </div>


                {/* CLEAR ALL FILTERS */}

                {filtersApplied && (

                    <button

                        type="button"

                        className="pd-clear-filters"

                        onClick={clearFilters}

                    >

                        <X size={16} />

                        Clear Filters

                    </button>

                )}

            </section>


            {/* =================================
                FILTER LOADING ERROR
            ================================= */}

            {filtersError && (

                <div
                    className="pd-error"
                    role="alert"
                >

                    {filtersError}

                </div>

            )}


            {/* =================================
                SUCCESS MESSAGE
            ================================= */}

            {message && (

                <div
                    className="pd-message"
                    role="status"
                >

                    {message}

                    <button

                        type="button"

                        aria-label="Dismiss message"

                        onClick={() => setMessage("")}

                    >

                        <X size={18} />

                    </button>

                </div>

            )}


            {/* =================================
                DIRECTORY RESULTS HEADER
            ================================= */}

            <div className="pd-results-header">

                <h3>

                    {hrOnly

                        ? "HR Team"

                        : "Employees"}

                </h3>

                <span>

                    {loading

                        ? "Loading employees..."

                        : `${totalRecords} Employees Found`}

                </span>

            </div>


            {/* =================================
                DIRECTORY ERROR
            ================================= */}

            {error && (

                <div
                    className="pd-error"
                    role="alert"
                >

                    <span>

                        {error}

                    </span>

                    <button

                        type="button"

                        onClick={

                            employees.length > 0 && hasMore

                                ? loadMoreEmployees

                                : handleRefresh

                        }

                        disabled={loading || loadingMore}

                    >

                        Try Again

                    </button>

                </div>

            )}


            {/* =================================
                EMPLOYEE CARDS AND INFINITE SCROLL
            ================================= */}

            <div

                className="pd-scroll-container"

                ref={scrollContainer}

                onScroll={handleScroll}

            >


                {/* FIRST PAGE LOADING */}

                {loading ? (

                    <div
                        className="pd-loading"
                        role="status"
                    >

                        <RefreshCw
                            size={32}
                            className="pd-spin"
                        />

                        <p>

                            Loading people directory...

                        </p>

                    </div>

                ) : employees.length === 0 ? (


                    // EMPTY DIRECTORY

                    !error && (

                        <div className="pd-empty">

                            <Users size={48} />

                            <h3>

                                No Employees Found

                            </h3>

                            <p>

                                Try changing your search or filters.

                            </p>

                            {filtersApplied && (

                                <button

                                    type="button"

                                    className="pd-clear-filters"

                                    onClick={clearFilters}

                                >

                                    Clear Filters

                                </button>

                            )}

                        </div>

                    )

                ) : (


                    // EMPLOYEE CARD GRID

                    <>

                        <div className="pd-employee-grid">

                            {employees.map((employee) => (

                                <EmployeeCard

                                    key={employee.id}

                                    employee={employee}

                                    onCopy={handleCopyEmail}

                                />

                            ))}

                        </div>


                        {/* LOAD MORE INDICATOR */}

                        {loadingMore && (

                            <div
                                className="pd-loading-more"
                                role="status"
                            >

                                <RefreshCw

                                    size={20}

                                    className="pd-spin"

                                />

                                Loading more employees...

                            </div>

                        )}


                        {/* FALLBACK LOAD MORE BUTTON */}

                        {hasMore &&
                            !loadingMore && (

                                <div className="pd-load-more">

                                    <button

                                        type="button"

                                        onClick={loadMoreEmployees}

                                    >

                                        Load More Employees

                                    </button>

                                </div>

                            )}


                        {/* END OF RECORDS */}

                        {!hasMore && (

                            <div className="pd-end-message">

                                You have viewed all matching employees.

                            </div>

                        )}

                    </>

                )}

            </div>


            {/* =================================
                RECORD COUNT FOOTER
            ================================= */}

            {!loading && !error && (

                <div className="pd-footer">

                    Showing {employees.length} of{" "}

                    {totalRecords} employees

                </div>

            )}

        </div>

    );

}