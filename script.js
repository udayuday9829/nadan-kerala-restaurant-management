
const STORAGE_KEY = "worksphere_employees";

let employees = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

const table = document.getElementById("employeeTable");
const modal = document.getElementById("modal");
const form = document.getElementById("employeeForm");

const fields = {
    name: document.getElementById("name"),
    email: document.getElementById("email"),
    department: document.getElementById("department"),
    position: document.getElementById("position"),
    salary: document.getElementById("salary"),
    status: document.getElementById("status")
};

// Prevent user-entered text from becoming HTML
function safe(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => toast.classList.remove("show"), 2500);
}

function renderEmployees() {
    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const department = document.getElementById("departmentFilter").value;

    const filtered = employees.filter(emp => {
        const matchesSearch =
            emp.name.toLowerCase().includes(search) ||
            emp.id.toLowerCase().includes(search) ||
            emp.email.toLowerCase().includes(search);

        const matchesDepartment =
            !department || emp.department === department;

        return matchesSearch && matchesDepartment;
    });

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:35px">
                    No employees found.
                </td>
            </tr>`;
    } else {
        table.innerHTML = filtered.map(emp => `
            <tr>
                <td>
                    <div class="employee-info">
                        <div class="employee-avatar">
                            ${safe(emp.name.charAt(0).toUpperCase())}
                        </div>
                        <div>
                            <strong>${safe(emp.name)}</strong>
                            <small>${safe(emp.email)}</small>
                        </div>
                    </div>
                </td>
                <td>${safe(emp.id)}</td>
                <td>${safe(emp.department)}</td>
                <td>${safe(emp.position)}</td>
                <td>
                    <span class="status ${
                        emp.status === "Active"
                        ? "active-status"
                        : "inactive-status"
                    }">${safe(emp.status)}</span>
                </td>
                <td>
                    <button class="action-btn"
                        data-action="edit" data-id="${safe(emp.id)}">
                        Edit
                    </button>
                    <button class="action-btn delete-btn"
                        data-action="delete" data-id="${safe(emp.id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");
    }

    document.getElementById("resultCount").textContent =
        `Showing ${filtered.length} of ${employees.length} employees`;

    updateStatistics();
    updateDepartments();
}

function updateStatistics() {
    document.getElementById("totalCount").textContent =
        employees.length;

    document.getElementById("activeCount").textContent =
        employees.filter(e => e.status === "Active").length;

    document.getElementById("inactiveCount").textContent =
        employees.filter(e => e.status === "Inactive").length;

    document.getElementById("departmentCount").textContent =
        new Set(employees.map(e => e.department)).size;
}

function updateDepartments() {
    const filter = document.getElementById("departmentFilter");
    const selected = filter.value;

    const departments = [...new Set(
        employees.map(e => e.department)
    )].sort();

    filter.innerHTML = '<option value="">All Departments</option>';

    departments.forEach(dept => {
        const option = document.createElement("option");
        option.value = dept;
        option.textContent = dept;
        filter.appendChild(option);
    });

    filter.value = departments.includes(selected) ? selected : "";
}

function openModal(employee = null) {
    form.reset();
    document.getElementById("editId").value = "";

    if (employee) {
        document.getElementById("modalTitle").textContent =
            "Update Employee";

        document.getElementById("editId").value = employee.id;

        Object.keys(fields).forEach(key => {
            fields[key].value = employee[key];
        });
    } else {
        document.getElementById("modalTitle").textContent =
            "Add New Employee";
        fields.status.value = "Active";
    }

    modal.classList.add("show");
}

function closeModal() {
    modal.classList.remove("show");
}

document.getElementById("addBtn").addEventListener("click", () => {
    openModal();
});

document.getElementById("closeBtn").addEventListener("click", closeModal);
document.getElementById("cancelBtn").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
});

form.addEventListener("submit", event => {
    event.preventDefault();

    const editId = document.getElementById("editId").value;

    const employeeData = {
        name: fields.name.value.trim(),
        email: fields.email.value.trim(),
        department: fields.department.value,
        position: fields.position.value.trim(),
        salary: Number(fields.salary.value),
        status: fields.status.value
    };

    if (
        !employeeData.name ||
        !employeeData.email ||
        !employeeData.department ||
        !employeeData.position ||
        !Number.isFinite(employeeData.salary) ||
        employeeData.salary < 0
    ) {
        showToast("Please enter valid employee details.");
        return;
    }

    const duplicateEmail = employees.some(emp =>
        emp.email.toLowerCase() === employeeData.email.toLowerCase() &&
        emp.id !== editId
    );

    if (duplicateEmail) {
        showToast("This email is already registered.");
        return;
    }

    if (editId) {
        const index = employees.findIndex(emp => emp.id === editId);

        if (index !== -1) {
            employees[index] = {
                ...employees[index],
                ...employeeData
            };
            showToast("Employee updated successfully!");
        }
    } else {
        const nextNumber = employees.reduce((max, emp) => {
            const number = Number(emp.id.replace("EMP-", ""));
            return Math.max(max, Number.isFinite(number) ? number : 0);
        }, 0) + 1;

        employees.push({
            id: "EMP-" + String(nextNumber).padStart(3, "0"),
            ...employeeData
        });

        showToast("Employee added successfully!");
    }

    saveData();
    renderEmployees();
    closeModal();
});

table.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const employee = employees.find(emp => emp.id === id);

    if (!employee) return;

    if (button.dataset.action === "edit") {
        openModal(employee);
    }

    if (button.dataset.action === "delete") {
        if (confirm(`Are you sure you want to delete ${employee.name}?`)) {
            employees = employees.filter(emp => emp.id !== id);
            saveData();
            renderEmployees();
            showToast("Employee deleted successfully!");
        }
    }
});

document.getElementById("searchInput").addEventListener(
    "input", renderEmployees
);

document.getElementById("departmentFilter").addEventListener(
    "change", renderEmployees
);

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

// Initial dashboard loading
renderEmployees();
