async function getJSON(url, options) {
    const r = await fetch(url, options);

    if (!r.ok) {
        throw new Error("Request failed");
    }

    return r.json();
}


function showSection(id) {
    document.querySelectorAll(".section").forEach(s =>
        s.classList.toggle("active", s.id === id)
    );

    document.querySelectorAll(".nav-btn").forEach(b =>
        b.classList.toggle("active", b.dataset.target === id)
    );

    history.replaceState(null, "", "#" + id);
}


document.querySelectorAll(".nav-btn").forEach(
    b => b.onclick = () => showSection(b.dataset.target)
);


async function loadCars() {
    try {
        const cars = await getJSON("/api/evs");

        console.log("EV DATA:", cars);

        const dropdowns = ["car1", "car2", "car3"];

        dropdowns.forEach(id => {
            const select = document.getElementById(id);

            if (!select) {
                console.error("Cannot find:", id);
                return;
            }

            select.innerHTML = "";

            const defaultOption = document.createElement("option");
            defaultOption.value = "";
            defaultOption.textContent = "Select EV";
            select.appendChild(defaultOption);

            cars.forEach(car => {
                const option = document.createElement("option");

                option.value = car.car;
                option.textContent = car.car;

                select.appendChild(option);
            });
        });

    } catch (error) {
        console.error("Error loading EVs:", error);
    }
}


function escapeHtml(x) {
    return String(x ?? "").replace(
        /[&<>"']/g,
        m => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[m])
    );
}


/* =========================
   COMPARE EVs
========================= */

document.getElementById("compareBtn").onclick = async () => {

    const cars = ["car1", "car2", "car3"]
        .map(id => document.getElementById(id).value)
        .filter(Boolean);

    if (!cars.length) {
        document.getElementById("compareResult").innerHTML =
            "<p>Please select at least one EV.</p>";
        return;
    }

    try {

        const rows = await getJSON("/api/compare", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ cars })
        });

        document.getElementById("compareResult").innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>EV</th>
                        <th>Price (₹ lakh)</th>
                        <th>Range</th>
                        <th>Style</th>
                        <th>Transmission</th>
                        <th>Capacity</th>
                    </tr>
                </thead>

                <tbody>
                    ${rows.map(r => `
                        <tr>
                            <td>${escapeHtml(r.car)}</td>
                            <td>${r.price_lakh ?? "-"}</td>
                            <td>${r.range_km ?? "-"} km</td>
                            <td>${escapeHtml(r.style ?? "-")}</td>
                            <td>${escapeHtml(r.transmission ?? "-")}</td>
                            <td>${escapeHtml(r.capacity_text ?? "-")}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;

    } catch (error) {

        console.error("Compare error:", error);

        document.getElementById("compareResult").innerHTML =
            "<p>Unable to compare EVs. Please try again.</p>";
    }
};


/* =========================
   CHARGING & RANGE
========================= */

document.getElementById("costBtn").onclick = async () => {

    const payload = {
        battery_kwh: document.getElementById("battery").value,
        start_percent: document.getElementById("start").value,
        end_percent: document.getElementById("end").value,
        rate: document.getElementById("rate").value
    };

    try {

        const r = await getJSON("/api/charging-cost", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        document.getElementById("costResult").textContent =
            `Energy required: ${r.energy_kwh} kWh | Estimated cost: ₹${r.cost}`;

    } catch (error) {

        console.error("Charging cost error:", error);

        document.getElementById("costResult").textContent =
            "Unable to calculate charging cost.";
    }
};


/* =========================
   EV RECOMMENDATION
========================= */

document.getElementById("recommendBtn").onclick = async () => {

    const payload = {
        budget: document.getElementById("budget").value,
        range: document.getElementById("minRange").value
    };

    try {

        const rows = await getJSON("/api/recommend", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        document.getElementById("recommendResult").innerHTML =
            rows.length
            ? `
                <table>
                    <thead>
                        <tr>
                            <th>EV</th>
                            <th>Price</th>
                            <th>Range</th>
                            <th>Style</th>
                            <th>Capacity</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${rows.map(r => `
                            <tr>
                                <td>${escapeHtml(r.car)}</td>
                                <td>₹${r.price_lakh} lakh</td>
                                <td>${r.range_km} km</td>
                                <td>${escapeHtml(r.style ?? "-")}</td>
                                <td>${escapeHtml(r.capacity_text ?? "-")}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            `
            : "<p>No EV in the supplied India dataset matches both conditions.</p>";

    } catch (error) {

        console.error("Recommendation error:", error);

        document.getElementById("recommendResult").innerHTML =
            "<p>Unable to generate recommendations.</p>";
    }
};


/* =========================
   SHARE DASHBOARD
========================= */

document.getElementById("shareBtn").onclick = async () => {

    const state = {
        section: document.querySelector(".section.active").id,
        budget: document.getElementById("budget").value,
        range: document.getElementById("minRange").value
    };

    const code = btoa(JSON.stringify(state)).replace(/=+$/, "");

    const url =
        `${location.origin}${location.pathname}?share=${encodeURIComponent(code)}`;

    try {

        await navigator.clipboard.writeText(url);

        const toast = document.getElementById("toast");

        toast.textContent = "Share link copied to clipboard.";
        toast.style.display = "block";

        setTimeout(() => {
            toast.style.display = "none";
        }, 2500);

    } catch (error) {

        console.error("Share error:", error);

    }
};


/* =========================
   INITIALIZATION
========================= */

(async () => {

    await loadCars();

    const params = new URLSearchParams(location.search);
    const share = params.get("share");

    if (share) {

        try {

            const state = JSON.parse(atob(share));

            if (state.budget) {
                document.getElementById("budget").value = state.budget;
            }

            if (state.range) {
                document.getElementById("minRange").value = state.range;
            }

            if (state.section) {
                showSection(state.section);
            }

        } catch (e) {

            console.error("Invalid share link:", e);

        }
    }

})();