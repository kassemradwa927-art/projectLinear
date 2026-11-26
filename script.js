
"use strict";

// ========================================
// 1. Get HTML Elements
// ========================================

const rowsInput = document.getElementById("rows");
const columnsInput = document.getElementById("columns");

const createButton = document.getElementById("createButton");
const editButton = document.getElementById("editButton");
const solveButton = document.getElementById("solveButton");

const matrixContainer = document.getElementById("matrix");
const inputMessage = document.getElementById("inputMessage");

const solutionSection = document.getElementById("solutionSection");
const stepsSection = document.getElementById("stepsSection");

const methodSelect = document.getElementById("method");
const solutionMatrix = document.getElementById("solutionMatrix");

const stepDescription = document.getElementById("stepDescription");
const stepCounter = document.getElementById("stepCounter");

const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
const showSolutionButton =
    document.getElementById("showSolutionButton");

const resetButton = document.getElementById("resetButton");

const pdfInput = document.getElementById("pdfInput");
const pdfMessage = document.getElementById("pdfMessage");

// ========================================
// 2. Variables
// ========================================

let matrixRows = 0;
let matrixColumns = 0;

let originalMatrix = [];
let solutionSteps = [];
let currentStep = 0;

// ========================================
// 3. Hide Sections Initially
// ========================================

matrixContainer.replaceChildren();
solutionSection.hidden = true;
stepsSection.hidden = true;

// ========================================
// 4. Create Matrix
// ========================================

createButton.addEventListener("click", function () {

    const n = Number(rowsInput.value);
    const m = Number(columnsInput.value);

    if (
        rowsInput.value.trim() === "" ||
        columnsInput.value.trim() === ""
    ) {
        showInputMessage(
            "Please enter both rows and columns.",
            "error"
        );
        return;
    }

    if (
        !Number.isInteger(n) ||
        !Number.isInteger(m) ||
        n < 1 || m < 1 ||
        n > 20 || m > 20
    ) {
        showInputMessage(
            "Enter positive integers between 1 and 20.",
            "error"
        );
        return;
    }

    // Save dimensions
    matrixRows = n;
    matrixColumns = m;

    // Build the new matrix
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < n; i++) {

        const row = document.createElement("div");
        row.className = "matrix-row";

        for (let j = 0; j < m; j++) {

            const input = document.createElement("input");

            input.type = "number";
            input.step = "any";
            input.id = `cell-${i}-${j}`;
            input.placeholder = "0";

            input.setAttribute(
                "aria-label",
                `Row ${i + 1}, column ${j + 1}`
            );

            row.appendChild(input);
        }

        fragment.appendChild(row);
    }

    matrixContainer.replaceChildren(fragment);

    // Reset old solution data
    originalMatrix = [];
    solutionSteps = [];
    currentStep = 0;

    solutionSection.hidden = true;
    stepsSection.hidden = true;

    showInputMessage(
        `Matrix created successfully (${n} × ${m}).`,
        "success"
    );
});

// ========================================
// 5. Edit Values Button
// ========================================

editButton.addEventListener("click", function () {

    if (matrixRows === 0 || matrixColumns === 0) {
        showInputMessage(
            "Create a matrix first.",
            "error"
        );
        return;
    }

    // Enable all matrix inputs
    for (let i = 0; i < matrixRows; i++) {
        for (let j = 0; j < matrixColumns; j++) {

            const cell = document.getElementById(
                `cell-${i}-${j}`
            );

            if (cell) {
                cell.disabled = false;
                cell.readOnly = false;
            }
        }
    }

    // Clear the old solution
    solutionSteps = [];
    currentStep = 0;

    solutionSection.hidden = true;
    stepsSection.hidden = true;

    showInputMessage(
        "You can now edit the matrix values.",
        "success"
    );
});

// ========================================
// 6. Solve Matrix Button
// ========================================

solveButton.addEventListener("click", function () {

    if (matrixRows === 0 || matrixColumns === 0) {
        showInputMessage(
            "Create a matrix first.",
            "error"
        );
        return;
    }

    const matrix = [];

    // Read and validate all values
    for (let i = 0; i < matrixRows; i++) {

        const row = [];

        for (let j = 0; j < matrixColumns; j++) {

            const cell = document.getElementById(
                `cell-${i}-${j}`
            );

            if (
                !cell ||
                cell.value.trim() === "" ||
                !Number.isFinite(Number(cell.value))
            ) {
                showInputMessage(
                    `Please enter a valid number in row ${i + 1}, column ${j + 1}.`,
                    "error"
                );

                if (cell) {
                    cell.focus();
                }

                return;
            }

            row.push(Number(cell.value));
        }

        matrix.push(row);
    }

    // Save a copy of the original matrix
    originalMatrix = matrix.map(row => [...row]);

    // Select REF or RREF
    const method = methodSelect.value;

    // Calculate all solution steps
    solutionSteps = gaussianElimination(
        matrix,
        method
    );

    currentStep = 0;

    solutionSection.hidden = false;
    stepsSection.hidden = false;

    showInputMessage(
        "Matrix solved successfully. Use Next Step to continue.",
        "success"
    );

    // Display the first step
    displayStep(currentStep);

    // Bring the solution into view
    solutionSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// ========================================
// 7. Gaussian Elimination Algorithm
// ========================================

function gaussianElimination(matrix, method) {

    const A = matrix.map(row => [...row]);

    const rows = A.length;
    const cols = A[0].length;

    const steps = [];

    steps.push({
        matrix: A.map(row => [...row]),
        description: "Step 0: Original matrix.",
        pivotRow: -1,
        pivotCol: -1
    });

    let pivotRow = 0;

    for (
        let col = 0;
        col < cols && pivotRow < rows;
        col++
    ) {

        // Find the row with the largest pivot magnitude
        let bestRow = pivotRow;

        for (let r = pivotRow + 1; r < rows; r++) {
            if (
                Math.abs(A[r][col]) >
                Math.abs(A[bestRow][col])
            ) {
                bestRow = r;
            }
        }

        // Skip this column if no nonzero pivot exists
        if (Math.abs(A[bestRow][col]) < 1e-10) {
            continue;
        }

        // Swap rows if necessary
        if (bestRow !== pivotRow) {

            [A[pivotRow], A[bestRow]] =
                [A[bestRow], A[pivotRow]];

            steps.push({
                matrix: A.map(row => [...row]),
                description:
                    `Swap R${pivotRow + 1} and R${bestRow + 1}.`,
                pivotRow,
                pivotCol: col
            });
        }

        // Normalize the pivot row for RREF
        if (method === "RREF") {

            const pivot = A[pivotRow][col];

            for (let j = 0; j < cols; j++) {
                A[pivotRow][j] /= pivot;
            }

            cleanMatrix(A);

            steps.push({
                matrix: A.map(row => [...row]),
                description:
                    `Divide R${pivotRow + 1} by ${formatNumber(pivot)} to make the pivot equal to 1.`,
                pivotRow,
                pivotCol: col
            });
        }

        // Eliminate entries below the pivot
        for (let r = pivotRow + 1; r < rows; r++) {

            const factor =
                A[r][col] / A[pivotRow][col];

            if (Math.abs(factor) < 1e-10) {
                A[r][col] = 0;
                continue;
            }

            for (let j = 0; j < cols; j++) {
                A[r][j] -= factor * A[pivotRow][j];
            }

            cleanMatrix(A);

            steps.push({
                matrix: A.map(row => [...row]),
                description:
                    `R${r + 1} → R${r + 1} − (${formatNumber(factor)})R${pivotRow + 1}.`,
                pivotRow,
                pivotCol: col
            });
        }

        pivotRow++;
    }

    // RREF also eliminates entries above each pivot
    if (method === "RREF") {

        for (let r = pivotRow - 1; r >= 0; r--) {

            let pivotCol = -1;

            for (let j = 0; j < cols; j++) {
                if (Math.abs(A[r][j]) > 1e-10) {
                    pivotCol = j;
                    break;
                }
            }

            if (pivotCol === -1) {
                continue;
            }

            // Ensure pivot is 1
            const pivot = A[r][pivotCol];

            if (Math.abs(pivot - 1) > 1e-10) {

                for (let j = 0; j < cols; j++) {
                    A[r][j] /= pivot;
                }

                cleanMatrix(A);

                steps.push({
                    matrix: A.map(row => [...row]),
                    description:
                        `Normalize R${r + 1} so its pivot equals 1.`,
                    pivotRow: r,
                    pivotCol
                });
            }

            // Eliminate above the pivot
            for (let upper = r - 1; upper >= 0; upper--) {

                const factor = A[upper][pivotCol];

                if (Math.abs(factor) < 1e-10) {
                    A[upper][pivotCol] = 0;
                    continue;
                }

                for (let j = 0; j < cols; j++) {
                    A[upper][j] -= factor * A[r][j];
                }

                cleanMatrix(A);

                steps.push({
                    matrix: A.map(row => [...row]),
                    description:
                        `R${upper + 1} → R${upper + 1} − (${formatNumber(factor)})R${r + 1}.`,
                    pivotRow: r,
                    pivotCol
                });
            }
        }
    }

    steps.push({
        matrix: A.map(row => [...row]),
        description:
            method === "RREF"
                ? "Final Reduced Row Echelon Form (RREF)."
                : "Final Row Echelon Form (REF).",
        pivotRow: -1,
        pivotCol: -1
    });

    return steps;
}

// ========================================
// 8. Matrix Helpers
// ========================================

function cleanMatrix(matrix) {

    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {

            if (Math.abs(matrix[i][j]) < 1e-10) {
                matrix[i][j] = 0;
            }
        }
    }
}

function formatNumber(number) {

    if (Math.abs(number) < 1e-10) {
        return "0";
    }

    return Number(number.toFixed(4)).toString();
}

function showInputMessage(message, type) {
    inputMessage.textContent = message;
    inputMessage.className = type;
}

// ========================================
// 9. Display a Solution Step
// ========================================

function displayStep(index) {

    if (
        solutionSteps.length === 0 ||
        index < 0 ||
        index >= solutionSteps.length
    ) {
        return;
    }

    currentStep = index;

    const step = solutionSteps[index];

    stepDescription.textContent = step.description;

    stepCounter.textContent =
        `Step ${index + 1} of ${solutionSteps.length}`;

    const table = document.createElement("table");
    table.className = "solution-table";

    step.matrix.forEach((row, i) => {

        const tr = document.createElement("tr");

        row.forEach((value, j) => {

            const td = document.createElement("td");

            td.textContent = formatNumber(value);

            if (
                i === step.pivotRow &&
                j === step.pivotCol
            ) {
                td.classList.add("pivot");
            }

            if (i === step.pivotRow) {
                td.classList.add("highlight-row");
            }

            tr.appendChild(td);
        });

        table.appendChild(tr);
    });

    solutionMatrix.replaceChildren(table);

    previousButton.disabled = index === 0;
    nextButton.disabled =
        index === solutionSteps.length - 1;
}

// ========================================
// 10. Previous and Next Step
// ========================================

previousButton.addEventListener("click", function () {
    if (currentStep > 0) {
        displayStep(currentStep - 1);
    }
});

nextButton.addEventListener("click", function () {
    if (currentStep < solutionSteps.length - 1) {
        displayStep(currentStep + 1);
    }
});

// ========================================
// 11. Show Final Solution
// ========================================

showSolutionButton.addEventListener("click", function () {

    if (solutionSteps.length > 0) {
        displayStep(solutionSteps.length - 1);
    }
});

// ========================================
// 12. Reset Project
// ========================================

resetButton.addEventListener("click", function () {

    rowsInput.value = "";
    columnsInput.value = "";

    matrixContainer.replaceChildren();

    matrixRows = 0;
    matrixColumns = 0;

    originalMatrix = [];
    solutionSteps = [];
    currentStep = 0;

    solutionMatrix.replaceChildren();

    stepDescription.textContent =
        "The solution steps will appear here.";

    stepCounter.textContent = "Step 0";

    solutionSection.hidden = true;
    stepsSection.hidden = true;

    inputMessage.textContent = "";
    inputMessage.className = "";

    pdfInput.value = "";
    pdfMessage.textContent = "";
    pdfMessage.className = "";

    previousButton.disabled = false;
    nextButton.disabled = false;
});

// ========================================
// 13. PDF Input Notice
// ========================================

pdfInput.addEventListener("change", function () {

    if (!pdfInput.files.length) {
        pdfMessage.textContent = "";
        return;
    }

    const file = pdfInput.files[0];

    if (file.type !== "application/pdf") {
        pdfMessage.textContent = "Please select a PDF file.";
        pdfMessage.className = "error";
        pdfInput.value = "";
        return;
    }

    pdfMessage.textContent =
        "PDF selected. Automatic matrix extraction is not implemented yet.";
    pdfMessage.className = "";
});