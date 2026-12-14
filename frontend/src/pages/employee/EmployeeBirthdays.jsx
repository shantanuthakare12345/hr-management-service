import { useEffect, useState } from "react";

import {
    Cake,
    Gift,
    UserRound,
    CalendarDays,
    RefreshCw,
    ChevronRight,
} from "lucide-react";

import {
    getEmployeeBirthdays,
    getDirectoryEmployeePhoto,
} from "../../api/peopleDirectory";
 
import "./EmployeeBirthdays.css";


// =====================================
// FORMAT BIRTHDAY DATE
// =====================================

const formatBirthday = (day, month) => {

    return new Date(
        2000,
        month - 1,
        day
    ).toLocaleDateString("en-IN", {

        day: "numeric",

        month: "short",

    });

};


// =====================================
// EMPLOYEE BIRTHDAY AVATAR
// =====================================

function BirthdayAvatar({ employee }) {

    const [photo, setPhoto] = useState(null);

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

        if (!employee.profile_photo) return;

        getDirectoryEmployeePhoto(employee.id)

            .then((blob) => {

                if (!active) return;

                if (
                    !(blob instanceof Blob) ||
                    blob.size === 0 ||
                    !blob.type.startsWith("image/")
                ) {

                    return;

                }

                objectUrl = URL.createObjectURL(blob);

                setPhoto(objectUrl);

            })

            .catch(() => {

                if (active) {

                    setPhoto(null);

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

        <div className="eb-avatar">

            {photo ? (

                <img
                    src={photo}
                    alt={employee.name}
                />

            ) : (

                initials || <UserRound size={22} />

            )}

        </div>

    );

}


// =====================================
// INDIVIDUAL BIRTHDAY EMPLOYEE
// =====================================

function BirthdayEmployee({ employee }) {

    return (

        <div
            className={`eb-person ${
                employee.is_today
                    ? "eb-person-today"
                    : ""
            }`}
        >

            {/* EMPLOYEE PHOTO */}

            <BirthdayAvatar employee={employee} />


            {/* EMPLOYEE INFORMATION */}

            <div className="eb-person-info">

                <strong>

                    {employee.name}

                </strong>

                <small>

                    {employee.designation || "Employee"}

                </small>

                {employee.department_name && (

                    <small>

                        {employee.department_name}

                    </small>

                )}

            </div>


            {/* BIRTHDAY DATE */}

            <div className="eb-person-date">

                {employee.is_today ? (

                    <span className="eb-today-label">

                        <Cake size={16} />

                        Today

                    </span>

                ) : (

                    <>

                        <strong>

                            {formatBirthday(
                                employee.birthday_day,
                                employee.birthday_month
                            )}

                        </strong>

                        <small>

                            {employee.days_remaining === 1

                                ? "Tomorrow"

                                : `In ${employee.days_remaining} days`}

                        </small>

                    </>

                )}

            </div>

        </div>

    );

}


// =====================================
// EMPLOYEE BIRTHDAYS COMPONENT
// =====================================

export default function EmployeeBirthdays() {

    // =====================================
    // STATE MANAGEMENT
    // =====================================

    const [todayBirthdays, setTodayBirthdays] =
        useState([]);

    const [upcomingBirthdays, setUpcomingBirthdays] =
        useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [showAll, setShowAll] = useState(false);

    const [refreshVersion, setRefreshVersion] =
        useState(0);


    // =====================================
    // LOAD BIRTHDAYS FROM BACKEND
    // =====================================

    useEffect(() => {

        let active = true;

        const loadBirthdays = async () => {

            setLoading(true);

            setError("");

            try {

                const result =
                    await getEmployeeBirthdays(7);

                if (!active) return;

                setTodayBirthdays(

                    result.today_birthdays || []

                );

                setUpcomingBirthdays(

                    result.upcoming_birthdays || []

                );

            } catch (err) {

                console.error(
                    "Birthday API error:",
                    err
                );

                if (active) {

                    const detail =
                        err.response?.data?.detail;

                    setError(

                        typeof detail === "string"

                            ? detail

                            : "Unable to load employee birthdays."

                    );

                }

            } finally {

                if (active) {

                    setLoading(false);

                }

            }

        };

        loadBirthdays();

        return () => {

            active = false;

        };

    }, [refreshVersion]);


    // =====================================
    // REFRESH BIRTHDAYS
    // =====================================

    const handleRefresh = () => {

        setRefreshVersion(
            (previous) => previous + 1
        );

    };


    // =====================================
    // VISIBLE BIRTHDAYS
    // =====================================

    const visibleToday = showAll

        ? todayBirthdays

        : todayBirthdays.slice(0, 3);


    const visibleUpcoming = showAll

        ? upcomingBirthdays

        : upcomingBirthdays.slice(0, 3);


    const hasMoreBirthdays =

        todayBirthdays.length > 3 ||

        upcomingBirthdays.length > 3;


    // =====================================
    // BIRTHDAY DASHBOARD UI
    // =====================================

    return (

        <section className="ed-card eb-card">


            {/* =================================
                BIRTHDAY CARD HEADER
            ================================= */}

            <div className="eb-header">

                <h2>

                    <Cake size={24} />

                    Birthdays

                </h2>

                <button

                    type="button"

                    className="eb-refresh"

                    onClick={handleRefresh}

                    disabled={loading}

                    title="Refresh birthdays"

                    aria-label="Refresh birthdays"

                >

                    <RefreshCw

                        size={17}

                        className={
                            loading ? "eb-spin" : ""
                        }

                    />

                </button>

            </div>


            {/* =================================
                LOADING STATE
            ================================= */}

            {loading ? (

                <div
                    className="eb-loading"
                    role="status"
                >

                    <RefreshCw

                        size={25}

                        className="eb-spin"

                    />

                    <p>

                        Loading birthdays...

                    </p>

                </div>

            ) : error ? (


                // =================================
                // ERROR STATE
                // =================================

                <div
                    className="eb-error"
                    role="alert"
                >

                    <p>{error}</p>

                    <button

                        type="button"

                        onClick={handleRefresh}

                    >

                        Try Again

                    </button>

                </div>

            ) : (

                <>


                    {/* =================================
                        TODAY'S BIRTHDAYS
                    ================================= */}

                    <div className="eb-section">

                        <div className="eb-section-title">

                            <Gift size={18} />

                            <h3>

                                Today's Birthdays

                            </h3>

                            <span className="eb-count">

                                {todayBirthdays.length}

                            </span>

                        </div>


                        {visibleToday.length > 0 ? (

                            <div className="eb-list">

                                {visibleToday.map(
                                    (employee) => (

                                        <BirthdayEmployee

                                            key={employee.id}

                                            employee={employee}

                                        />

                                    )
                                )}

                            </div>

                        ) : (

                            <p className="eb-empty">

                                No birthdays today.

                            </p>

                        )}

                    </div>


                    <div className="eb-divider" />


                    {/* =================================
                        UPCOMING BIRTHDAYS
                    ================================= */}

                    <div className="eb-section">

                        <div className="eb-section-title">

                            <CalendarDays size={18} />

                            <h3>

                                Upcoming Birthdays

                            </h3>

                            <span className="eb-count">

                                {upcomingBirthdays.length}

                            </span>

                        </div>


                        <p className="eb-subtitle">

                            Next 7 days

                        </p>


                        {visibleUpcoming.length > 0 ? (

                            <div className="eb-list">

                                {visibleUpcoming.map(
                                    (employee) => (

                                        <BirthdayEmployee

                                            key={employee.id}

                                            employee={employee}

                                        />

                                    )
                                )}

                            </div>

                        ) : (

                            <p className="eb-empty">

                                No upcoming birthdays.

                            </p>

                        )}

                    </div>


                    {/* =================================
                        VIEW ALL BIRTHDAYS
                    ================================= */}

                    {hasMoreBirthdays && (

                        <button

                            type="button"

                            className="eb-view-all"

                            onClick={() =>
                                setShowAll(
                                    (previous) => !previous
                                )
                            }

                        >

                            {showAll

                                ? "Show Less"

                                : "View All Birthdays"}

                            <ChevronRight size={16} />

                        </button>

                    )}

                </>

            )}

        </section>

    );

}