import api from "./axios";


// =====================================
// GET PEOPLE DIRECTORY
// SEARCH, FILTERS AND PAGINATION
// =====================================

export const getPeopleDirectory = async ({

    search = "",

    department_id = null,

    designation = "",

    hr_only = false,

    page = 1,

    page_size = 20,

} = {}) => {

    const params = {

        page: page,

        page_size: page_size,

    };

    // Search employees

    if (search.trim()) {

        params.search = search.trim();

    }

    // Department filter

    if (department_id) {

        params.department_id = Number(department_id);

    }

    // Designation filter

    if (designation.trim()) {

        params.designation = designation.trim();

    }

    // HR members filter

    if (hr_only) {

        params.hr_only = true;

    }

    const response = await api.get(

        "/employees/directory",

        {
            params: params
        }

    );

    return response.data;

};


// =====================================
// GET DIRECTORY FILTER OPTIONS
// =====================================

export const getDirectoryFilters = async () => {

    const response = await api.get(

        "/employees/directory/filters"

    );

    return response.data;

};


// =====================================
// GET EMPLOYEE PROFILE PHOTO
// =====================================

export const getDirectoryEmployeePhoto = async (
    employeeId
) => {

    const response = await api.get(

        `/employees/directory/${employeeId}/photo`,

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
// GET TODAY AND UPCOMING BIRTHDAYS
// =====================================

export const getEmployeeBirthdays = async (
    days = 7
) => {

    const response = await api.get(

        "/employees/birthdays",

        {

            params: {

                days: days

            }

        }

    );

    return response.data;

};